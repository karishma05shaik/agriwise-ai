import type {
  ActionPlan,
  ActionPlanItem,
  CropAnalysisResult,
  CropRecord,
  IrrigationAssessment,
  WeatherForecastData,
} from '../../types/index.js';
import { evaluateIrrigation } from '../irrigation/engine.js';

export interface UnifiedEngineInput {
  crop: CropRecord | null;
  cropType?: string;
  growthStage?: CropRecord['growthStage'];
  soilType?: CropRecord['soilType'];
  soilMoisture?: number | null;
  locationName?: string;
  weather: WeatherForecastData | null;
  latestAnalysis: CropAnalysisResult | null;
  latestIrrigation: IrrigationAssessment | null;
  isSampleDemo?: boolean;
}

const PRIORITY_RANK: Record<ActionPlanItem['priority'], number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

/**
 * UNIFIED FARMING DECISION ENGINE
 * Combines crop leaf health analysis, soil moisture, crop type & growth stage,
 * and Open-Meteo weather forecasts into a single prioritized, non-contradictory
 * daily farming action plan with transparent input provenance.
 */
export function generateUnifiedActionPlan(input: UnifiedEngineInput): ActionPlan {
  const cropType = input.crop?.cropType ?? input.cropType ?? 'Tomato';
  const growthStage = input.crop?.growthStage ?? input.growthStage ?? 'vegetative';
  const soilType = input.crop?.soilType ?? input.soilType ?? 'loamy';
  const soilMoisture = input.soilMoisture ?? input.crop?.latestSoilMoisture ?? input.latestIrrigation?.soilMoisture ?? null;
  const locationName = input.weather?.locationName ?? input.locationName ?? input.latestIrrigation?.locationName ?? 'Not specified';

  const inputsUsed: ActionPlan['inputsUsed'] = [];
  const missingInputs: string[] = [];
  const dataNotes: string[] = [];
  const actions: ActionPlanItem[] = [];

  inputsUsed.push({ label: 'Crop', value: `${cropType} (${growthStage} stage)`, kind: 'observed' });

  if (soilMoisture !== null) {
    inputsUsed.push({
      label: 'Soil moisture',
      value: `${soilMoisture}% (${soilType} soil)`,
      kind: input.isSampleDemo ? 'estimate' : 'observed',
    });
  } else {
    missingInputs.push('Current soil moisture reading (enter a manual reading or log an irrigation check)');
  }

  if (input.weather) {
    inputsUsed.push({
      label: 'Weather forecast',
      value: `${Math.round(input.weather.current.temperatureC)}°C, ${input.weather.summary.rainfallNext24hMm.toFixed(1)} mm rain in 24h (${input.weather.summary.maxRainProbability24h}% max chance)`,
      kind: 'forecast',
    });
    if (input.weather.source === 'simulated_demo') {
      dataNotes.push('Weather figures in this plan come from the Hackathon Demo Mode scenario, not live field sensors.');
    } else {
      dataNotes.push('Weather forecast is sourced from Open-Meteo regional model data and may differ slightly from microclimate conditions on your plot.');
    }
  } else {
    missingInputs.push('Live weather forecast (select or search your farm location in Weather Intelligence)');
  }

  if (input.latestAnalysis) {
    const conf = input.latestAnalysis.confidence !== null ? `${Math.round(input.latestAnalysis.confidence * 100)}% confidence` : 'confidence unavailable';
    inputsUsed.push({
      label: 'Latest crop health screening',
      value: `${input.latestAnalysis.diseaseName} (${conf})`,
      kind: input.latestAnalysis.isSampleDemo ? 'estimate' : 'observed',
    });
    if (input.latestAnalysis.isSampleDemo) {
      dataNotes.push('The referenced leaf screening is an example demonstration record.');
    }
  } else {
    missingInputs.push('Recent crop leaf image analysis (upload a clear leaf photo in AI Crop Detector)');
  }

  // 1. Evaluate or reuse Irrigation Assessment consistently (avoid contradictions!)
  let activeIrrigation: IrrigationAssessment | null = null;
  if (soilMoisture !== null) {
    activeIrrigation = evaluateIrrigation(
      {
        cropId: input.crop?.id ?? null,
        cropType,
        locationName,
        latitude: input.weather?.latitude ?? null,
        longitude: input.weather?.longitude ?? null,
        soilMoisture,
        growthStage,
        soilType,
        temperatureC: input.weather?.current.temperatureC ?? input.latestIrrigation?.temperatureC ?? null,
        humidityPct: input.weather?.current.humidityPct ?? input.latestIrrigation?.humidityPct ?? null,
        rainfall24hMm: input.weather?.summary.rainfallNext24hMm ?? input.latestIrrigation?.rainfall24hMm ?? null,
        rainfall48hMm: input.weather?.summary.rainfallNext48hMm ?? input.latestIrrigation?.rainfall48hMm ?? null,
        rainProbabilityPct: input.weather?.summary.maxRainProbability24h ?? input.latestIrrigation?.rainProbabilityPct ?? null,
        dataSourceLabel: input.isSampleDemo
          ? 'simulated_demo'
          : input.weather
          ? 'live_weather'
          : 'manual_input',
      },
      { isSampleDemo: input.isSampleDemo }
    );
  } else if (input.latestIrrigation) {
    activeIrrigation = input.latestIrrigation;
  }

  // 2. Crop Health Actions (coordinate with irrigation to prevent leaf wetness!)
  const hasActiveDiseaseRisk = Boolean(
    input.latestAnalysis &&
      !input.latestAnalysis.isHealthy &&
      (input.latestAnalysis.status === 'completed' || input.latestAnalysis.status === 'uncertain')
  );

  if (hasActiveDiseaseRisk && input.latestAnalysis) {
    const isUrgent =
      input.latestAnalysis.diseaseName.toLowerCase().includes('late blight') ||
      input.latestAnalysis.diseaseName.toLowerCase().includes('blast');
    const humidityHigh = (input.weather?.summary.avgHumidityNext24h ?? 0) >= 75;

    actions.push({
      id: 'act-health-review',
      priority: isUrgent || humidityHigh ? 'urgent' : 'high',
      category: 'crop_health',
      title: `Review ${input.latestAnalysis.diseaseName} symptoms on ${cropType}`,
      action:
        input.latestAnalysis.recommendedActions[0] ??
        'Inspect affected lower leaves, remove severely damaged tissue away from the plot, and keep foliage dry.',
      rationale: `Latest screening flagged ${input.latestAnalysis.diseaseName}${input.latestAnalysis.confidence !== null ? ` (${Math.round(input.latestAnalysis.confidence * 100)}% model confidence)` : ''}${humidityHigh ? ' while forecast humidity is high, which can accelerate spread' : ''}.`,
      basis: 'observed',
    });

    actions.push({
      id: 'act-expert-advisory',
      priority: isUrgent ? 'high' : 'medium',
      category: 'advisory',
      title: 'Confirm diagnosis with a local agricultural expert',
      action: 'Share the leaf photo and affected row notes with your nearest Krishi Vigyan Kendra (KVK) or agronomy officer before applying any treatment.',
      rationale: 'Visual screening highlights possibilities and uncertainty; local confirmation prevents incorrect spraying and unnecessary costs.',
      basis: 'advisory',
    });
  } else if (input.latestAnalysis?.isHealthy) {
    actions.push({
      id: 'act-health-ok',
      priority: 'low',
      category: 'crop_health',
      title: 'Maintain preventive leaf scouting',
      action: 'Continue checking lower leaves twice weekly for early spots, curling, or pests.',
      rationale: `Most recent screening indicated healthy ${cropType} foliage.`,
      basis: 'observed',
    });
  } else {
    actions.push({
      id: 'act-health-missing',
      priority: 'medium',
      category: 'monitoring',
      title: 'Upload a current leaf photo for screening',
      action: 'Capture a well-lit close-up of a typical leaf (including any spots) in AI Crop Detector.',
      rationale: 'No recent crop health analysis is linked to this plan yet.',
      basis: 'advisory',
    });
  }

  // 3. Irrigation Action (explicitly aware of disease risk & overhead wetness)
  if (activeIrrigation) {
    let irrigationTitle = 'Check irrigation schedule';
    let priority: ActionPlanItem['priority'] = 'medium';
    let actionText = activeIrrigation.suggestedAction;

    if (activeIrrigation.decision === 'irrigate_now') {
      irrigationTitle = 'Irrigate at soil base today';
      priority = activeIrrigation.soilStatus === 'Critically Low' ? 'urgent' : 'high';
      if (hasActiveDiseaseRisk) {
        actionText += ' Use base-level drip or furrow watering only—avoid overhead sprinklers so foliage stays dry.';
      }
    } else if (activeIrrigation.decision === 'light_irrigation') {
      irrigationTitle = 'Apply light irrigation before expected rain';
      priority = 'high';
      if (hasActiveDiseaseRisk) {
        actionText += ' Keep leaves dry while watering near the root zone.';
      }
    } else if (activeIrrigation.decision === 'postpone_rain') {
      irrigationTitle = 'Postpone irrigation — rainfall forecast';
      priority = 'high';
    } else if (activeIrrigation.decision === 'not_needed') {
      irrigationTitle = 'Skip irrigation today';
      priority = 'low';
    } else {
      irrigationTitle = 'Hold irrigation and monitor soil';
      priority = 'medium';
    }

    actions.push({
      id: 'act-irrigation',
      priority,
      category: 'irrigation',
      title: irrigationTitle,
      action: actionText,
      rationale: `${activeIrrigation.reason} ${activeIrrigation.rainfallConsideration}`,
      basis: activeIrrigation.estimatedWaterMm && activeIrrigation.estimatedWaterMm > 0 ? 'estimate' : 'forecast',
    });

    // Follow-up monitoring action
    actions.push({
      id: 'act-moisture-monitor',
      priority: activeIrrigation.decision === 'postpone_rain' ? 'medium' : 'low',
      category: 'monitoring',
      title: `Recheck soil moisture in ${activeIrrigation.nextAssessmentHours} hours`,
      action:
        activeIrrigation.decision === 'postpone_rain'
          ? 'Verify actual rain accumulation and root-zone dampness before revising your irrigation plan.'
          : 'Check topsoil moisture at 10–15 cm depth before the next watering cycle.',
      rationale: 'Re-assessing with updated moisture avoids both drought stress and over-irrigation.',
      basis: 'advisory',
    });
  } else {
    actions.push({
      id: 'act-irrigation-missing',
      priority: 'high',
      category: 'monitoring',
      title: 'Record soil moisture reading',
      action: 'Open Smart Irrigation and enter your current soil moisture estimate so irrigation rules can run.',
      rationale: 'Soil moisture is required to avoid guessing whether irrigation is needed today.',
      basis: 'advisory',
    });
  }

  // 4. Weather Alerts Action (if significant conditions exist)
  if (input.weather) {
    const highAlert = input.weather.alerts.find((a) => a.severity === 'urgent' || a.severity === 'warning');
    if (highAlert) {
      actions.push({
        id: 'act-weather-alert',
        priority: highAlert.severity === 'urgent' ? 'urgent' : 'medium',
        category: 'weather',
        title: highAlert.title,
        action: highAlert.detail,
        rationale: `Derived from Open-Meteo ${input.weather.source === 'simulated_demo' ? 'demo scenario' : 'live forecast'} data.`,
        basis: 'forecast',
      });
    }
  }

  actions.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);

  // Summary headline
  let summary = `Daily plan for ${cropType} (${growthStage}) at ${locationName}. `;
  if (activeIrrigation?.decision === 'postpone_rain') {
    summary += 'Low soil moisture detected, but incoming rainfall justifies postponing irrigation today.';
  } else if (activeIrrigation?.decision === 'irrigate_now') {
    summary += 'Dry soil with little forecast rainfall — base-level irrigation is recommended today.';
  } else if (activeIrrigation?.decision === 'light_irrigation') {
    summary += 'A lighter irrigation cycle is advised to bridge moisture until forecast rain arrives.';
  } else if (activeIrrigation) {
    summary += 'Soil moisture is sufficient right now; focus on monitoring and crop health.';
  } else {
    summary += 'Add a soil moisture reading to unlock tailored irrigation timing.';
  }

  if (hasActiveDiseaseRisk && input.latestAnalysis) {
    summary += ` Prioritize reviewing flagged ${input.latestAnalysis.diseaseName} symptoms.`;
  }

  return {
    id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    cropId: input.crop?.id ?? null,
    planDate: new Date().toISOString().slice(0, 10),
    cropType,
    growthStage,
    locationName,
    summary,
    actions,
    inputsUsed,
    missingInputs,
    dataNotes,
    sourceAnalysisId: input.latestAnalysis?.id ?? null,
    sourceIrrigationId: activeIrrigation?.id ?? null,
    isSampleDemo: input.isSampleDemo ?? false,
    createdAt: new Date().toISOString(),
  };
}
