import { z } from 'zod';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().regex(emailRegex, 'Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must include at least one letter')
    .regex(/[0-9]/, 'Password must include at least one number'),
  farmLocation: z.string().trim().min(2).max(120).optional(),
  preferredCrop: z.string().trim().min(2).max(50).optional(),
  preferredLanguage: z.enum(['en', 'te', 'hi']).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().regex(emailRegex, 'Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().regex(emailRegex, 'Please enter a valid email address'),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().regex(emailRegex),
  resetCode: z.string().trim().min(4),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must include at least one letter')
    .regex(/[0-9]/, 'Password must include at least one number'),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(80).optional(),
  preferredLanguage: z.enum(['en', 'te', 'hi']).optional(),
  farmLocation: z.string().trim().min(2).max(120).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  preferredCrop: z.string().trim().min(2).max(50).optional(),
  notificationWeather: z.boolean().optional(),
  notificationIrrigation: z.boolean().optional(),
  notificationDisease: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must include at least one letter')
    .regex(/[0-9]/, 'Password must include at least one number'),
});

export const cropSchema = z.object({
  name: z.string().trim().min(2, 'Plot or crop label is required').max(80),
  cropType: z.string().trim().min(2).max(50),
  variety: z.string().trim().max(60).optional().default(''),
  plantingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
  growthStage: z.enum(['seedling', 'vegetative', 'flowering', 'fruiting', 'maturity']),
  areaAcres: z.number().min(0.05).max(5000),
  soilType: z.enum(['sandy', 'loamy', 'clay', 'silt']),
  latestSoilMoisture: z.number().min(0).max(100).nullable().optional(),
  notes: z.string().trim().max(500).optional().default(''),
});

export const irrigationInputSchema = z.object({
  cropId: z.string().nullable().optional(),
  cropType: z.string().trim().min(2).max(50),
  locationName: z.string().trim().min(2).max(120),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  soilMoisture: z.number().min(0).max(100),
  growthStage: z.enum(['seedling', 'vegetative', 'flowering', 'fruiting', 'maturity']),
  soilType: z.enum(['sandy', 'loamy', 'clay', 'silt']),
  hoursSinceLastIrrigation: z.number().min(0).max(720).nullable().optional(),
  temperatureC: z.number().min(-20).max(60).nullable().optional(),
  humidityPct: z.number().min(0).max(100).nullable().optional(),
  rainfall24hMm: z.number().min(0).max(500).nullable().optional(),
  rainfall48hMm: z.number().min(0).max(800).nullable().optional(),
  rainProbabilityPct: z.number().min(0).max(100).nullable().optional(),
  customDryThreshold: z.number().min(15).max(85).nullable().optional(),
  customOptimalThreshold: z.number().min(25).max(95).nullable().optional(),
  customRainSkipMm: z.number().min(1).max(100).nullable().optional(),
  fetchLiveWeather: z.boolean().optional(),
  dataSourceLabel: z.enum(['live_weather', 'manual_input', 'simulated_demo']).optional(),
});

export const cropAnalysisUploadSchema = z.object({
  cropId: z.string().nullable().optional(),
  cropType: z.string().trim().min(2).max(50),
  imageBase64: z.string().min(20, 'Image data is required'),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
});

export const assistantRequestSchema = z.object({
  message: z.string().trim().min(2, 'Please type a question').max(1500),
  language: z.enum(['en', 'te', 'hi']).optional().default('en'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(3000),
      })
    )
    .max(20)
    .optional()
    .default([]),
  farmContext: z
    .object({
      cropType: z.string().optional(),
      growthStage: z.string().optional(),
      locationName: z.string().optional(),
      soilMoisture: z.number().nullable().optional(),
      temperatureC: z.number().nullable().optional(),
      humidityPct: z.number().nullable().optional(),
      rainfall24hMm: z.number().nullable().optional(),
      rainProbabilityPct: z.number().nullable().optional(),
      latestDisease: z.string().nullable().optional(),
      latestDiseaseConfidence: z.number().nullable().optional(),
      latestIrrigationDecision: z.string().nullable().optional(),
      isSampleDemo: z.boolean().optional(),
    })
    .optional(),
});

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
