export type LanguageCode = 'en' | 'te' | 'hi';

export type GrowthStage = 'seedling' | 'vegetative' | 'flowering' | 'fruiting' | 'maturity';
export type SoilType = 'sandy' | 'loamy' | 'clay' | 'silt';
export type HealthStatus = 'healthy' | 'watch' | 'attention' | 'needs_review';
export type IrrigationDecisionType =
  | 'irrigate_now'
  | 'light_irrigation'
  | 'postpone_rain'
  | 'not_needed'
  | 'monitor';

export type PageId =
  | 'dashboard'
  | 'crop-doctor'
  | 'irrigation'
  | 'weather'
  | 'assistant'
  | 'crops'
  | 'history'
  | 'analytics'
  | 'notifications'
  | 'settings'
  | 'help';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  preferredLanguage: LanguageCode;
  farmLocation: string;
  latitude: number;
  longitude: number;
  preferredCrop: string;
  notificationWeather: boolean;
  notificationIrrigation: boolean;
  notificationDisease: boolean;
  createdAt: string;
  isDemo?: boolean;
}

export interface CropRecord {
  id: string;
  name: string;
  cropType: string;
  variety: string;
  plantingDate: string;
  growthStage: GrowthStage;
  areaAcres: number;
  soilType: SoilType;
  latestSoilMoisture: number | null;
  healthStatus: HealthStatus;
  notes: string;
  isActive: boolean;
  createdAt: string;
  isSampleDemo?: boolean;
}

export interface CropAnalysisResult {
  id: string;
  cropId?: string | null;
  cropType: string;
  imageUrl?: string | null;
  predictedClass: string;
  diseaseName: string;
  isHealthy: boolean;
  confidence: number | null;
  status: 'completed' | 'uncertain' | 'unsupported' | 'error';
  imageQualityNote: string;
  symptoms: string[];
  recommendedActions: string[];
  preventionTips: string[];
  providerName: string;
  modelName: string;
  disclaimer: string;
  isSampleDemo?: boolean;
  createdAt: string;
}

export interface IrrigationInput {
  cropId?: string | null;
  cropType: string;
  locationName: string;
  latitude?: number | null;
  longitude?: number | null;
  soilMoisture: number;
  growthStage: GrowthStage;
  soilType: SoilType;
  hoursSinceLastIrrigation?: number | null;
  temperatureC?: number | null;
  humidityPct?: number | null;
  rainfall24hMm?: number | null;
  rainfall48hMm?: number | null;
  rainProbabilityPct?: number | null;
  customDryThreshold?: number | null;
  customOptimalThreshold?: number | null;
  customRainSkipMm?: number | null;
  dataSourceLabel?: 'live_weather' | 'manual_input' | 'simulated_demo';
}

export interface IrrigationAssessment {
  id: string;
  cropId?: string | null;
  cropType: string;
  locationName: string;
  latitude?: number | null;
  longitude?: number | null;
  soilMoisture: number;
  growthStage: GrowthStage;
  soilType: SoilType;
  hoursSinceLastIrrigation: number | null;
  temperatureC: number | null;
  humidityPct: number | null;
  rainfall24hMm: number | null;
  rainfall48hMm: number | null;
  rainProbabilityPct: number | null;
  decision: IrrigationDecisionType;
  recommended: boolean;
  soilStatus: string;
  rainfallConsideration: string;
  reason: string;
  suggestedAction: string;
  nextAssessmentHours: number;
  estimatedWaterMm: number | null;
  estimateNote: string;
  rulesApplied: string[];
  thresholdsUsed: {
    dryThreshold: number;
    optimalThreshold: number;
    wetThreshold: number;
    rainPostponeMm: number;
  };
  dataSourceLabel: 'live_weather' | 'manual_input' | 'simulated_demo';
  isSampleDemo?: boolean;
  createdAt: string;
}

export interface ActionPlanItem {
  id: string;
  priority: 'urgent' | 'high' | 'medium' | 'low';
  category: 'crop_health' | 'irrigation' | 'weather' | 'monitoring' | 'advisory';
  title: string;
  action: string;
  rationale: string;
  basis: 'observed' | 'forecast' | 'estimate' | 'advisory';
}

export interface ActionPlan {
  id: string;
  cropId?: string | null;
  planDate: string;
  cropType: string;
  growthStage: GrowthStage;
  locationName: string;
  summary: string;
  actions: ActionPlanItem[];
  inputsUsed: Array<{ label: string; value: string; kind: 'observed' | 'forecast' | 'estimate' }>;
  missingInputs: string[];
  dataNotes: string[];
  sourceAnalysisId?: string | null;
  sourceIrrigationId?: string | null;
  isSampleDemo?: boolean;
  createdAt: string;
}

export interface WeatherForecastData {
  locationName: string;
  latitude: number;
  longitude: number;
  fetchedAt: string;
  source: 'open-meteo' | 'simulated_demo';
  current: {
    temperatureC: number;
    apparentTemperatureC: number;
    humidityPct: number;
    precipitationMm: number;
    windSpeedKmh: number;
    weatherCode: number;
    condition: string;
  };
  summary: {
    rainfallNext24hMm: number;
    rainfallNext48hMm: number;
    maxRainProbability24h: number;
    avgHumidityNext24h: number;
  };
  daily: Array<{
    date: string;
    weatherCode: number;
    condition: string;
    tempMaxC: number;
    tempMinC: number;
    precipitationMm: number;
    rainProbabilityPct: number;
    windMaxKmh: number;
  }>;
  hourlyNext24h: Array<{
    time: string;
    tempC: number;
    rainProbabilityPct: number;
    precipitationMm: number;
    humidityPct: number;
  }>;
  alerts: Array<{
    severity: 'info' | 'warning' | 'urgent';
    title: string;
    detail: string;
  }>;
  cropGuidance: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  providerMode: 'live_ai' | 'fallback_rules';
  modelName?: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  category: 'disease' | 'irrigation' | 'weather' | 'action_plan';
  severity: 'info' | 'warning' | 'urgent';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface LocationSearchResult {
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface SystemConfigStatus {
  geminiConfigured: boolean;
  huggingFaceConfigured: boolean;
  supabaseConfigured: boolean;
  weatherApiAvailable: boolean;
  diseaseModelLabel: string;
  assistantProviderLabel: string;
}

export interface WorkspaceState {
  profile: UserProfile;
  crops: CropRecord[];
  analyses: CropAnalysisResult[];
  irrigations: IrrigationAssessment[];
  actionPlans: ActionPlan[];
  messages: ChatMessage[];
  notifications: NotificationItem[];
}
