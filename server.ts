import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  assistantRequestSchema,
  changePasswordSchema,
  cropAnalysisUploadSchema,
  cropSchema,
  forgotPasswordSchema,
  irrigationInputSchema,
  loginSchema,
  profileUpdateSchema,
  registerSchema,
  resetPasswordSchema,
} from './src/lib/validations/schemas.js';
import { evaluateIrrigation } from './src/lib/irrigation/engine.js';
import { generateUnifiedActionPlan } from './src/lib/decision-engine/engine.js';
import { fetchOpenMeteoForecast, searchLocations } from './src/lib/weather/service.js';
import { classifyCropLeaf } from './src/lib/ai/crop-classifier.js';
import { getGeminiClient, isGeminiConfigured } from './src/lib/ai/gemini.js';
import { buildRuleBasedFallbackReply } from './src/lib/ai/fallback-assistant.js';
import type {
  ActionPlan,
  ChatMessage,
  CropAnalysisResult,
  CropRecord,
  IrrigationAssessment,
  NotificationItem,
  SystemConfigStatus,
  UserProfile,
} from './src/types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load optional .env.local / .env variables for local development (never overrides shell env)
for (const envFile of ['.env.local', '.env']) {
  const fullPath = path.resolve(__dirname, envFile);
  if (fs.existsSync(fullPath)) {
    const content = fs.readFileSync(fullPath, 'utf-8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
}

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral fallback signing key held ONLY in memory (never written to disk)
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

// ---------------------------------------------------------------------------
// Local JSON Store for Zero-Config Full-Stack Auth & Persistence in Preview
// (Supabase SQL migration & adapter are ready for external PostgreSQL deploy)
// ---------------------------------------------------------------------------
interface StoredUser {
  id: string;
  email: string;
  passwordHash: string; // `${salt}:${scryptHex}`
  profile: UserProfile;
  crops: CropRecord[];
  analyses: CropAnalysisResult[];
  irrigations: IrrigationAssessment[];
  actionPlans: ActionPlan[];
  messages: ChatMessage[];
  notifications: NotificationItem[];
  resetTokenHash?: string | null;
  resetTokenExpiresAt?: number | null;
}

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'agriwise-store.json');

function loadUsers(): Map<string, StoredUser> {
  try {
    if (!fs.existsSync(STORE_PATH)) return new Map();
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as StoredUser[];
    return new Map(parsed.map((u) => [u.id, u]));
  } catch {
    return new Map();
  }
}

const users = loadUsers();

function persistUsers(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const serialized = JSON.stringify(Array.from(users.values()), null, 2);
    fs.writeFileSync(STORE_PATH, serialized, { mode: 0o600 });
  } catch (err) {
    console.warn('Unable to persist local data store:', err instanceof Error ? err.message : err);
  }
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (candidate.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(candidate, storedBuf);
}

function createSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): string | null {
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid: string;
      exp: number;
    };
    if (!parsed.uid || Date.now() > parsed.exp) return null;
    return parsed.uid;
  } catch {
    return null;
  }
}

function extractUser(req: Request): StoredUser | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const uid = verifySessionToken(token);
  if (!uid) return null;
  return users.get(uid) ?? null;
}

interface AuthedRequest extends Request {
  user?: StoredUser;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = extractUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to access your private farm records.' });
    return;
  }
  req.user = user;
  next();
}

// Simple per-IP rate limiter for sensitive endpoints
const rateMap = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const current = rateMap.get(key);
    if (!current || now > current.resetAt) {
      rateMap.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (current.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    current.count += 1;
    next();
  };
}

function findUserByEmail(email: string): StoredUser | undefined {
  const target = email.trim().toLowerCase();
  for (const user of users.values()) {
    if (user.email === target) return user;
  }
  return undefined;
}

function safeWorkspaceResponse(user: StoredUser) {
  return {
    profile: user.profile,
    crops: user.crops,
    analyses: user.analyses,
    irrigations: user.irrigations,
    actionPlans: user.actionPlans,
    messages: user.messages,
    notifications: user.notifications,
  };
}

function getSystemStatus(): SystemConfigStatus {
  const gemini = isGeminiConfigured();
  const hf = Boolean(process.env.HF_PLANTVILLAGE_MODEL_URL && process.env.HF_API_TOKEN);
  const supabase = Boolean(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY);
  return {
    geminiConfigured: gemini,
    huggingFaceConfigured: hf,
    supabaseConfigured: supabase,
    weatherApiAvailable: true,
    diseaseModelLabel: hf
      ? 'Hugging Face PlantVillage Model'
      : gemini
      ? 'Gemini Vision (PlantVillage-aligned)'
      : 'On-Device Visual Leaf Analyzer (HSV/ExG)',
    assistantProviderLabel: gemini
      ? 'Gemini AI Assistant (server-side)'
      : 'Rule-based fallback mode',
  };
}

// ---------------------------------------------------------------------------
// Express App Setup
// ---------------------------------------------------------------------------
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '10mb' }));

// Security headers (no X-Frame-Options so AI Studio preview iframe works)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Status endpoint
app.get('/api/status', (_req, res) => {
  res.json(getSystemStatus());
});

// ---------------------------------------------------------------------------
// Authentication Routes
// ---------------------------------------------------------------------------
app.post('/api/auth/register', rateLimit(15, 60_000), (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid registration details.' });
    return;
  }

  const { fullName, email, password, farmLocation, preferredCrop, preferredLanguage } = parsed.data;
  if (findUserByEmail(email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const newUser: StoredUser = {
    id,
    email,
    passwordHash: hashPassword(password),
    profile: {
      id,
      fullName,
      email,
      preferredLanguage: preferredLanguage ?? 'en',
      farmLocation: farmLocation || 'Hyderabad, Telangana',
      latitude: 17.385,
      longitude: 78.4867,
      preferredCrop: preferredCrop || 'Tomato',
      notificationWeather: true,
      notificationIrrigation: true,
      notificationDisease: true,
      createdAt: now,
    },
    crops: [],
    analyses: [],
    irrigations: [],
    actionPlans: [],
    messages: [
      {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: `Welcome to AGRIWISE AI, ${fullName}! Start by adding a crop plot or checking your live weather forecast, and I will tailor my advice to your farm.`,
        providerMode: isGeminiConfigured() ? 'live_ai' : 'fallback_rules',
        modelName: isGeminiConfigured() ? 'gemini-helium' : 'AgriWise Guide',
        createdAt: now,
      },
    ],
    notifications: [
      {
        id: `notif-${Date.now()}`,
        category: 'action_plan',
        severity: 'info',
        title: 'Account created',
        message: 'Add your first crop plot and record soil moisture to generate your daily unified action plan.',
        isRead: false,
        createdAt: now,
      },
    ],
  };

  users.set(id, newUser);
  persistUsers();

  const token = createSessionToken(id);
  res.status(201).json({ token, workspace: safeWorkspaceResponse(newUser) });
});

app.post('/api/auth/login', rateLimit(20, 60_000), (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid login credentials.' });
    return;
  }

  const user = findUserByEmail(parsed.data.email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'Incorrect email or password.' });
    return;
  }

  const token = createSessionToken(user.id);
  res.json({ token, workspace: safeWorkspaceResponse(user) });
});

app.post('/api/auth/forgot-password', rateLimit(10, 60_000), (req, res) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Enter a valid email.' });
    return;
  }

  const user = findUserByEmail(parsed.data.email);
  if (!user) {
    res.json({
      message: 'If an account matches that email, a password reset instruction has been prepared.',
    });
    return;
  }

  const code = String(crypto.randomInt(100000, 999999));
  user.resetTokenHash = crypto.createHash('sha256').update(code).digest('hex');
  user.resetTokenExpiresAt = Date.now() + 15 * 60 * 1000;
  persistUsers();

  // In production with Supabase Auth, Supabase sends this link via email.
  res.json({
    message:
      'Password reset initiated. When Supabase email delivery is configured, a verification link is emailed automatically.',
    previewResetAvailable: !process.env.VITE_SUPABASE_URL,
  });
});

app.post('/api/auth/reset-password', rateLimit(10, 60_000), (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid reset request.' });
    return;
  }
  const user = findUserByEmail(parsed.data.email);
  const candidateHash = crypto.createHash('sha256').update(parsed.data.resetCode).digest('hex');
  if (
    !user ||
    !user.resetTokenHash ||
    !user.resetTokenExpiresAt ||
    Date.now() > user.resetTokenExpiresAt ||
    user.resetTokenHash !== candidateHash
  ) {
    res.status(400).json({ error: 'Invalid or expired reset code.' });
    return;
  }
  user.passwordHash = hashPassword(parsed.data.newPassword);
  user.resetTokenHash = null;
  user.resetTokenExpiresAt = null;
  persistUsers();
  res.json({ message: 'Password updated. You can now sign in with your new password.' });
});

app.get('/api/workspace', requireAuth, (req: AuthedRequest, res) => {
  res.json(safeWorkspaceResponse(req.user!));
});

app.patch('/api/profile', requireAuth, (req: AuthedRequest, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile update.' });
    return;
  }
  const user = req.user!;
  user.profile = { ...user.profile, ...parsed.data };
  persistUsers();
  res.json({ profile: user.profile });
});

app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid password input.' });
    return;
  }
  const user = req.user!;
  if (!verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  user.passwordHash = hashPassword(parsed.data.newPassword);
  persistUsers();
  res.json({ message: 'Password updated successfully.' });
});

// ---------------------------------------------------------------------------
// Crop Management Routes
// ---------------------------------------------------------------------------
app.post('/api/crops', requireAuth, (req: AuthedRequest, res) => {
  const parsed = cropSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid crop data.' });
    return;
  }
  const user = req.user!;
  const newCrop: CropRecord = {
    id: crypto.randomUUID(),
    ...parsed.data,
    latestSoilMoisture: parsed.data.latestSoilMoisture ?? null,
    healthStatus: 'needs_review',
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  user.crops.unshift(newCrop);
  persistUsers();
  res.status(201).json({ crop: newCrop });
});

app.patch('/api/crops/:id', requireAuth, (req: AuthedRequest, res) => {
  const parsed = cropSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid crop update.' });
    return;
  }
  const user = req.user!;
  const target = user.crops.find((c) => c.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'Crop plot not found.' });
    return;
  }
  Object.assign(target, parsed.data);
  persistUsers();
  res.json({ crop: target });
});

app.delete('/api/crops/:id', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  const idx = user.crops.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Crop plot not found.' });
    return;
  }
  user.crops.splice(idx, 1);
  persistUsers();
  res.json({ deleted: true });
});

// ---------------------------------------------------------------------------
// Notifications Routes
// ---------------------------------------------------------------------------
app.patch('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  const notif = user.notifications.find((n) => n.id === req.params.id);
  if (!notif) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  notif.isRead = true;
  persistUsers();
  res.json({ notification: notif });
});

app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  for (const n of user.notifications) n.isRead = true;
  persistUsers();
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Live Open-Meteo Weather & Geocoding Routes
// ---------------------------------------------------------------------------
app.get('/api/weather/search', rateLimit(30, 60_000), async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  if (q.trim().length < 2) {
    res.json({ results: [] });
    return;
  }
  try {
    const results = await searchLocations(q);
    res.json({ results });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Unable to search locations right now.',
    });
  }
});

app.get('/api/weather', rateLimit(40, 60_000), async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  const name = typeof req.query.name === 'string' ? req.query.name.trim() : 'Selected Location';
  const crop = typeof req.query.crop === 'string' ? req.query.crop.trim() : 'Tomato';

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
    return;
  }

  try {
    const forecast = await fetchOpenMeteoForecast({
      latitude: lat,
      longitude: lon,
      locationName: name || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
      cropType: crop,
    });
    res.json(forecast);
  } catch (err) {
    res.status(502).json({
      error:
        err instanceof Error
          ? `Open-Meteo weather fetch failed: ${err.message}`
          : 'Unable to reach weather service. Please try again.',
    });
  }
});

// ---------------------------------------------------------------------------
// Smart Irrigation Route (persists if signed in; stateless eval allowed in demo)
// ---------------------------------------------------------------------------
app.post('/api/irrigation', rateLimit(40, 60_000), async (req: AuthedRequest, res) => {
  const parsed = irrigationInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid irrigation inputs.' });
    return;
  }

  const input = { ...parsed.data };
  let liveWeatherUsed = false;

  if (
    input.fetchLiveWeather &&
    typeof input.latitude === 'number' &&
    typeof input.longitude === 'number'
  ) {
    try {
      const forecast = await fetchOpenMeteoForecast({
        latitude: input.latitude,
        longitude: input.longitude,
        locationName: input.locationName,
        cropType: input.cropType,
      });
      input.temperatureC = forecast.current.temperatureC;
      input.humidityPct = forecast.current.humidityPct;
      input.rainfall24hMm = forecast.summary.rainfallNext24hMm;
      input.rainfall48hMm = forecast.summary.rainfallNext48hMm;
      input.rainProbabilityPct = forecast.summary.maxRainProbability24h;
      input.dataSourceLabel = 'live_weather';
      liveWeatherUsed = true;
    } catch (err) {
      console.warn('Live weather lookup skipped for irrigation check:', err instanceof Error ? err.message : err);
    }
  }

  const assessment = evaluateIrrigation(input);
  const user = extractUser(req);

  if (user) {
    user.irrigations.unshift(assessment);
    const linkedCrop = input.cropId ? user.crops.find((c) => c.id === input.cropId) : undefined;
    if (linkedCrop) {
      linkedCrop.latestSoilMoisture = input.soilMoisture;
    }
    user.notifications.unshift({
      id: `notif-${Date.now()}`,
      category: 'irrigation',
      severity: assessment.decision === 'irrigate_now' ? 'warning' : 'info',
      title: `Irrigation check: ${assessment.cropType}`,
      message: assessment.reason,
      isRead: false,
      createdAt: assessment.createdAt,
    });
    persistUsers();
  }

  res.status(201).json({ assessment, liveWeatherUsed, saved: Boolean(user) });
});

// ---------------------------------------------------------------------------
// AI Crop Detector Route (Real Vision / PlantVillage Classifier — never fabricates)
// ---------------------------------------------------------------------------
app.post('/api/crop-analysis', rateLimit(15, 60_000), async (req: AuthedRequest, res) => {
  const parsed = cropAnalysisUploadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid image upload request.' });
    return;
  }

  const output = await classifyCropLeaf({
    cropType: parsed.data.cropType,
    imageBase64: parsed.data.imageBase64,
    mimeType: parsed.data.mimeType,
  });

  if (!output.ok || !output.result) {
    res.status(output.configured ? 422 : 503).json({
      error: output.error ?? 'Crop image classification is currently unavailable.',
      configured: output.configured,
    });
    return;
  }

  const user = extractUser(req);
  const savedResult: CropAnalysisResult = {
    ...output.result,
    cropId: parsed.data.cropId ?? null,
    imageUrl: `data:${parsed.data.mimeType};base64,${parsed.data.imageBase64.replace(/^data:image\/[a-z+]+;base64,/i, '').slice(0, 600_000)}`,
  };

  if (user) {
    // Store record without exceeding JSON file size (keep full thumbnail only if compact)
    const compactImage =
      parsed.data.imageBase64.length < 220_000
        ? `data:${parsed.data.mimeType};base64,${parsed.data.imageBase64.replace(/^data:image\/[a-z+]+;base64,/i, '')}`
        : null;
    user.analyses.unshift({ ...savedResult, imageUrl: compactImage });
    const linkedCrop = parsed.data.cropId ? user.crops.find((c) => c.id === parsed.data.cropId) : undefined;
    if (linkedCrop) {
      linkedCrop.healthStatus = savedResult.isHealthy ? 'healthy' : 'attention';
    }
    user.notifications.unshift({
      id: `notif-${Date.now()}`,
      category: 'disease',
      severity: savedResult.isHealthy ? 'info' : 'warning',
      title: `Crop analysis: ${savedResult.diseaseName}`,
      message: `${savedResult.cropType} leaf screened (${savedResult.confidence !== null ? Math.round(savedResult.confidence * 100) + '% confidence' : 'review needed'}).`,
      isRead: false,
      createdAt: savedResult.createdAt,
    });
    persistUsers();
  }

  res.status(201).json({ analysis: savedResult, saved: Boolean(user) });
});

app.post('/api/crop-analysis/save', requireAuth, (req: AuthedRequest, res) => {
  const body = req.body as { analysis?: CropAnalysisResult };
  const a = body?.analysis;
  if (!a || typeof a.cropType !== 'string' || typeof a.diseaseName !== 'string') {
    res.status(400).json({ error: 'Valid analysis record is required.' });
    return;
  }
  const user = req.user!;
  const compactImage =
    typeof a.imageUrl === 'string' &&
    a.imageUrl.length < 220_000 &&
    /^data:image\/(jpeg|png|webp);base64,/i.test(a.imageUrl)
      ? a.imageUrl
      : null;
  const record: CropAnalysisResult = {
    id: typeof a.id === 'string' && a.id ? a.id : `ana-${Date.now()}`,
    cropId: a.cropId ?? null,
    cropType: a.cropType.slice(0, 50),
    imageUrl: compactImage,
    predictedClass: String(a.predictedClass ?? 'Unknown').slice(0, 120),
    diseaseName: a.diseaseName.slice(0, 120),
    isHealthy: Boolean(a.isHealthy),
    confidence: typeof a.confidence === 'number' ? Math.max(0, Math.min(1, a.confidence)) : null,
    status:
      a.status === 'completed' || a.status === 'uncertain' || a.status === 'unsupported' || a.status === 'error'
        ? a.status
        : 'uncertain',
    imageQualityNote: String(a.imageQualityNote ?? '').slice(0, 600),
    symptoms: Array.isArray(a.symptoms) ? a.symptoms.slice(0, 8).map(String) : [],
    recommendedActions: Array.isArray(a.recommendedActions) ? a.recommendedActions.slice(0, 8).map(String) : [],
    preventionTips: Array.isArray(a.preventionTips) ? a.preventionTips.slice(0, 6).map(String) : [],
    providerName: String(a.providerName ?? 'On-Device Visual Leaf Analyzer').slice(0, 100),
    modelName: String(a.modelName ?? 'Local HSV/ExG Lesion Screening').slice(0, 120),
    disclaimer: String(a.disclaimer ?? '').slice(0, 600),
    isSampleDemo: Boolean(a.isSampleDemo),
    createdAt: typeof a.createdAt === 'string' ? a.createdAt : new Date().toISOString(),
  };

  user.analyses.unshift(record);
  const linkedCrop = record.cropId ? user.crops.find((c) => c.id === record.cropId) : undefined;
  if (linkedCrop && record.status !== 'unsupported') {
    linkedCrop.healthStatus = record.isHealthy ? 'healthy' : 'attention';
  }
  user.notifications.unshift({
    id: `notif-${Date.now()}`,
    category: 'disease',
    severity: record.isHealthy ? 'info' : record.status === 'unsupported' ? 'info' : 'warning',
    title: `Crop detection: ${record.diseaseName}`,
    message: `${record.cropType} leaf analyzed (${record.confidence !== null ? Math.round(record.confidence * 100) + '% confidence' : 'review needed'}).`,
    isRead: false,
    createdAt: record.createdAt,
  });
  persistUsers();
  res.status(201).json({ analysis: record, saved: true });
});

// ---------------------------------------------------------------------------
// Unified Daily Farming Action Plan Route
// ---------------------------------------------------------------------------
app.post('/api/action-plan', rateLimit(30, 60_000), async (req: AuthedRequest, res) => {
  const body = req.body as {
    cropId?: string | null;
    cropType?: string;
    growthStage?: CropRecord['growthStage'];
    soilType?: CropRecord['soilType'];
    soilMoisture?: number | null;
    locationName?: string;
    weather?: Parameters<typeof generateUnifiedActionPlan>[0]['weather'];
    latestAnalysis?: CropAnalysisResult | null;
    latestIrrigation?: IrrigationAssessment | null;
    isSampleDemo?: boolean;
  };

  const user = extractUser(req);
  const linkedCrop = user && body.cropId ? user.crops.find((c) => c.id === body.cropId) ?? null : null;

  const plan = generateUnifiedActionPlan({
    crop: linkedCrop,
    cropType: body.cropType ?? linkedCrop?.cropType ?? user?.profile.preferredCrop ?? 'Tomato',
    growthStage: body.growthStage ?? linkedCrop?.growthStage ?? 'vegetative',
    soilType: body.soilType ?? linkedCrop?.soilType ?? 'loamy',
    soilMoisture:
      typeof body.soilMoisture === 'number'
        ? body.soilMoisture
        : linkedCrop?.latestSoilMoisture ?? user?.irrigations[0]?.soilMoisture ?? null,
    locationName: body.locationName ?? user?.profile.farmLocation ?? 'Your farm',
    weather: body.weather ?? null,
    latestAnalysis: body.latestAnalysis ?? user?.analyses[0] ?? null,
    latestIrrigation: body.latestIrrigation ?? user?.irrigations[0] ?? null,
    isSampleDemo: Boolean(body.isSampleDemo),
  });

  if (user && !body.isSampleDemo) {
    user.actionPlans.unshift(plan);
    user.notifications.unshift({
      id: `notif-${Date.now()}`,
      category: 'action_plan',
      severity: plan.actions.some((a) => a.priority === 'urgent') ? 'urgent' : 'info',
      title: `Daily action plan updated for ${plan.cropType}`,
      message: plan.summary,
      isRead: false,
      createdAt: plan.createdAt,
    });
    persistUsers();
  }

  res.status(201).json({ plan, saved: Boolean(user && !body.isSampleDemo) });
});

// ---------------------------------------------------------------------------
// AI Farming Assistant Route (Real Gemini + Transparent Rule-Based Fallback)
// ---------------------------------------------------------------------------
app.post('/api/assistant', rateLimit(25, 60_000), async (req: AuthedRequest, res) => {
  const parsed = assistantRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid chat message.' });
    return;
  }

  const { message, history, farmContext, language } = parsed.data;
  const user = extractUser(req);
  const langLabel = language === 'te' ? 'Telugu' : language === 'hi' ? 'Hindi' : 'English';

  const saveTurn = (reply: string, providerMode: 'live_ai' | 'fallback_rules', modelName: string) => {
    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: message,
      providerMode,
      createdAt: new Date().toISOString(),
    };
    const botMsg: ChatMessage = {
      id: `msg-a-${Date.now() + 1}`,
      role: 'assistant',
      content: reply,
      providerMode,
      modelName,
      createdAt: new Date().toISOString(),
    };
    if (user && !farmContext?.isSampleDemo) {
      user.messages.push(userMsg, botMsg);
      if (user.messages.length > 60) user.messages = user.messages.slice(-60);
      persistUsers();
    }
    return botMsg;
  };

  const ai = getGeminiClient();
  if (!ai || !isGeminiConfigured()) {
    const fallbackReply = buildRuleBasedFallbackReply(message, farmContext);
    const botMsg = saveTurn(fallbackReply, 'fallback_rules', 'AgriWise Rule-Based Fallback');
    res.json({ message: botMsg, providerMode: 'fallback_rules', configured: false });
    return;
  }

  const contextSummary = farmContext
    ? [
        `Crop: ${farmContext.cropType ?? 'Not specified'} (${farmContext.growthStage ?? 'unknown stage'})`,
        `Location: ${farmContext.locationName ?? 'Not specified'}`,
        `Soil moisture: ${farmContext.soilMoisture !== null && farmContext.soilMoisture !== undefined ? `${farmContext.soilMoisture}%` : 'Not recorded'}`,
        `Temperature: ${farmContext.temperatureC !== null && farmContext.temperatureC !== undefined ? `${farmContext.temperatureC}°C` : 'Unknown'}`,
        `Humidity: ${farmContext.humidityPct !== null && farmContext.humidityPct !== undefined ? `${farmContext.humidityPct}%` : 'Unknown'}`,
        `Rain next 24h: ${farmContext.rainfall24hMm !== null && farmContext.rainfall24hMm !== undefined ? `${farmContext.rainfall24hMm} mm (${farmContext.rainProbabilityPct ?? 0}% max chance)` : 'Unknown'}`,
        `Latest leaf screening: ${farmContext.latestDisease ?? 'None recorded'}${farmContext.latestDiseaseConfidence ? ` (${Math.round(farmContext.latestDiseaseConfidence * 100)}% confidence)` : ''}`,
        `Latest irrigation decision: ${farmContext.latestIrrigationDecision ?? 'None recorded'}`,
        farmContext.isSampleDemo ? 'NOTE: These readings are simulated Hackathon Demo values.' : '',
      ]
        .filter(Boolean)
        .join('\n')
    : 'No active farm context provided.';

  try {
    const conversationHistory = history
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Farmer' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        `You are AGRIWISE AI, a practical, friendly agricultural decision-support assistant for Indian farmers. ` +
        `Respond clearly in simple ${langLabel} (keep technical terms easy to understand). ` +
        `Always ground answers in the provided farm context when available and distinguish missing data honestly. ` +
        `Never invent pesticide dosages, chemical concentrations, medical-like treatments, or guaranteed crop yields. ` +
        `Encourage consulting a local agricultural extension officer or Krishi Vigyan Kendra (KVK) for uncertain or severe crop problems. ` +
        `Keep answers concise, structured, and directly actionable (under ~180 words unless asked for detail).`,
      input: `Current Farm Context:\n${contextSummary}\n\n${conversationHistory ? `Recent Conversation:\n${conversationHistory}\n\n` : ''}Farmer Question: ${message}`,
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      throw new Error('Empty response received from the AI assistant.');
    }

    const botMsg = saveTurn(reply, 'live_ai', 'gemini-helium');
    res.json({ message: botMsg, providerMode: 'live_ai', configured: true });
  } catch (err) {
    res.status(502).json({
      error:
        err instanceof Error
          ? `AI assistant error: ${err.message}`
          : 'Unable to reach the AI assistant right now.',
      providerMode: 'live_ai',
    });
  }
});

// Unknown API routes return clean JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// ---------------------------------------------------------------------------
// Vite Dev Middleware (dev) or Static Built Bundle (production)
// ---------------------------------------------------------------------------
async function startServer() {
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AGRIWISE AI running at http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'dev'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AGRIWISE AI server:', err);
  process.exit(1);
});
