import type {
  GrowthStage,
  IrrigationAssessment,
  IrrigationDecisionType,
  IrrigationInput,
  SoilType,
} from '../../types/index.js';

export interface CropIrrigationRule {
  dryThreshold: number; // % volumetric soil moisture below which crop experiences stress
  optimalThreshold: number; // % target after irrigation
  wetThreshold: number; // % above which irrigation is avoided
  rainPostponeMm: number; // mm forecast in 24h to postpone irrigation
  baseWaterMm: number; // simplified approximate irrigation depth (mm) for dry loamy soil
}

/**
 * Configurable baseline rules per crop (simplified educational estimates).
 * Real-world irrigation depends on root depth, emitter flow, local soil EC, and ET0.
 */
export const CROP_IRRIGATION_RULES: Record<string, CropIrrigationRule> = {
  Tomato: { dryThreshold: 40, optimalThreshold: 62, wetThreshold: 72, rainPostponeMm: 6, baseWaterMm: 18 },
  Rice: { dryThreshold: 65, optimalThreshold: 82, wetThreshold: 92, rainPostponeMm: 12, baseWaterMm: 28 },
  Wheat: { dryThreshold: 38, optimalThreshold: 58, wetThreshold: 70, rainPostponeMm: 7, baseWaterMm: 20 },
  Cotton: { dryThreshold: 35, optimalThreshold: 55, wetThreshold: 68, rainPostponeMm: 8, baseWaterMm: 22 },
  Maize: { dryThreshold: 42, optimalThreshold: 62, wetThreshold: 74, rainPostponeMm: 8, baseWaterMm: 21 },
  Potato: { dryThreshold: 48, optimalThreshold: 68, wetThreshold: 78, rainPostponeMm: 6, baseWaterMm: 19 },
  Chili: { dryThreshold: 40, optimalThreshold: 60, wetThreshold: 72, rainPostponeMm: 6, baseWaterMm: 17 },
  Groundnut: { dryThreshold: 34, optimalThreshold: 54, wetThreshold: 66, rainPostponeMm: 7, baseWaterMm: 16 },
  Soybean: { dryThreshold: 38, optimalThreshold: 58, wetThreshold: 70, rainPostponeMm: 7, baseWaterMm: 18 },
  Grape: { dryThreshold: 36, optimalThreshold: 56, wetThreshold: 68, rainPostponeMm: 6, baseWaterMm: 17 },
  Sugarcane: { dryThreshold: 45, optimalThreshold: 68, wetThreshold: 78, rainPostponeMm: 10, baseWaterMm: 26 },
  Onion: { dryThreshold: 45, optimalThreshold: 65, wetThreshold: 75, rainPostponeMm: 5, baseWaterMm: 14 },
};

const STAGE_ADJUSTMENTS: Record<GrowthStage, { thresholdShift: number; waterFactor: number; label: string }> = {
  seedling: { thresholdShift: 4, waterFactor: 0.7, label: 'Seedling (shallow roots, lighter frequent watering)' },
  vegetative: { thresholdShift: 0, waterFactor: 0.95, label: 'Vegetative (steady leaf canopy development)' },
  flowering: { thresholdShift: 5, waterFactor: 1.15, label: 'Flowering (moisture-sensitive stage)' },
  fruiting: { thresholdShift: 4, waterFactor: 1.1, label: 'Fruiting / Grain Fill (consistent moisture prevents drop)' },
  maturity: { thresholdShift: -6, waterFactor: 0.65, label: 'Maturity (reduced water need before harvest)' },
};

const SOIL_FACTORS: Record<SoilType, { thresholdShift: number; waterFactor: number; note: string }> = {
  sandy: { thresholdShift: 4, waterFactor: 0.85, note: 'Sandy soil drains quickly — smaller, more frequent doses help avoid leaching.' },
  loamy: { thresholdShift: 0, waterFactor: 1.0, note: 'Loamy soil balances drainage and water retention well.' },
  clay: { thresholdShift: -4, waterFactor: 1.15, note: 'Clay soil holds water longer — check topsoil aeration to prevent waterlogging.' },
  silt: { thresholdShift: -1, waterFactor: 1.0, note: 'Silt soil retains moisture moderately; avoid surface crusting.' },
};

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function evaluateIrrigation(
  input: IrrigationInput,
  options?: { id?: string; createdAt?: string; isSampleDemo?: boolean }
): IrrigationAssessment {
  const baseRule = CROP_IRRIGATION_RULES[input.cropType] ?? CROP_IRRIGATION_RULES.Tomato;
  const stage = STAGE_ADJUSTMENTS[input.growthStage];
  const soil = SOIL_FACTORS[input.soilType];

  const dryThreshold = Math.max(
    15,
    Math.min(
      85,
      input.customDryThreshold ?? baseRule.dryThreshold + stage.thresholdShift + soil.thresholdShift
    )
  );
  const optimalThreshold = Math.max(
    dryThreshold + 8,
    Math.min(92, input.customOptimalThreshold ?? baseRule.optimalThreshold + stage.thresholdShift)
  );
  const wetThreshold = Math.max(optimalThreshold + 5, baseRule.wetThreshold);
  const rainPostponeMm = Math.max(1, input.customRainSkipMm ?? baseRule.rainPostponeMm);

  const rain24 = input.rainfall24hMm ?? null;
  const rain48 = input.rainfall48hMm ?? null;
  const rainProb = input.rainProbabilityPct ?? null;
  const temp = input.temperatureC ?? null;
  const humidity = input.humidityPct ?? null;
  const recentHours = input.hoursSinceLastIrrigation ?? null;

  const rulesApplied: string[] = [
    `Base rule for ${input.cropType}: dry threshold ${dryThreshold}%, target ${optimalThreshold}%`,
    `Growth stage factor: ${stage.label}`,
    `Soil profile: ${soil.note}`,
  ];

  // Soil status classification
  let soilStatus = 'Optimal';
  if (input.soilMoisture < dryThreshold - 10) {
    soilStatus = 'Critically Low';
  } else if (input.soilMoisture < dryThreshold) {
    soilStatus = 'Low Moisture';
  } else if (input.soilMoisture <= wetThreshold) {
    soilStatus = 'Adequate';
  } else {
    soilStatus = 'Saturated / High';
  }

  // Determine rainfall significance
  const significantRain24 = rain24 !== null && rain24 >= rainPostponeMm;
  const significantRain48 = rain48 !== null && rain48 >= rainPostponeMm * 1.5;
  const highProbRain = rainProb !== null && rainProb >= 70 && (rain24 ?? 0) >= 3;
  const moderateRainSoon = rain24 !== null && rain24 >= 2.5 && rain24 < rainPostponeMm;
  const weatherAvailable = rain24 !== null || rain48 !== null || rainProb !== null;

  let rainfallConsideration = 'Weather forecast rainfall data was not provided; recommendation relies on soil moisture and crop thresholds.';
  if (significantRain24) {
    rainfallConsideration = `Significant rainfall (${round1(rain24!)} mm) is forecast within the next 24 hours${rainProb !== null ? ` (${Math.round(rainProb)}% probability)` : ''}, exceeding the ${rainPostponeMm} mm postpone threshold.`;
    rulesApplied.push(`Rainfall override triggered: ${round1(rain24!)} mm ≥ ${rainPostponeMm} mm postpone threshold`);
  } else if (highProbRain) {
    rainfallConsideration = `High rain probability (${Math.round(rainProb!)}%) with ~${round1(rain24 ?? 0)} mm expected in 24 hours. Postponing reduces runoff and wasted water.`;
    rulesApplied.push(`High rain probability rule triggered (${Math.round(rainProb!)}%)`);
  } else if (significantRain48) {
    rainfallConsideration = `About ${round1(rain48!)} mm of rainfall is expected over the next 48 hours. Consider lighter irrigation today instead of a full cycle.`;
    rulesApplied.push(`48-hour rainfall moderation applied (${round1(rain48!)} mm)`);
  } else if (moderateRainSoon) {
    rainfallConsideration = `Light rain (${round1(rain24!)} mm) is forecast within 24 hours, which may only partially moisten the root zone.`;
  } else if (weatherAvailable) {
    rainfallConsideration = `Low rainfall forecast (${round1(rain24 ?? 0)} mm in 24h${rainProb !== null ? `, ${Math.round(rainProb)}% probability` : ''}). Rain is unlikely to replenish soil moisture soon.`;
  }

  // Heat adjustment note
  const isHotDry = temp !== null && temp >= 34 && (humidity === null || humidity < 50);
  if (isHotDry) {
    rulesApplied.push(`High temperature (${round1(temp!)}°C) increases surface evaporation — prefer early morning/evening watering.`);
  }

  // Decision logic (transparent, ordered priority, no contradictory outputs)
  let decision: IrrigationDecisionType = 'monitor';
  let recommended = false;
  let reason = '';
  let suggestedAction = '';
  let nextAssessmentHours = 24;
  let estimatedWaterMm: number | null = null;

  const moistureDeficitRatio = Math.max(0, (optimalThreshold - input.soilMoisture) / Math.max(10, optimalThreshold - dryThreshold + 12));
  const rawEstimate = baseRule.baseWaterMm * stage.waterFactor * soil.waterFactor * (isHotDry ? 1.15 : 1) * Math.min(1.3, Math.max(0.45, moistureDeficitRatio));

  if (input.soilMoisture >= wetThreshold) {
    decision = 'not_needed';
    recommended = false;
    reason = `Soil moisture (${input.soilMoisture}%) is above the upper wet threshold (${wetThreshold}%) for ${input.cropType}. Additional watering could reduce root oxygen and invite fungal disease.`;
    suggestedAction = 'Skip irrigation and ensure field drainage channels remain clear.';
    nextAssessmentHours = 36;
    estimatedWaterMm = 0;
  } else if (recentHours !== null && recentHours < 10 && input.soilMoisture >= dryThreshold - 6) {
    decision = 'monitor';
    recommended = false;
    reason = `The crop was irrigated only ${recentHours} hours ago, so soil moisture may still be equilibrating across the root zone.`;
    suggestedAction = 'Wait before irrigating again and re-check soil moisture at root depth after 12–18 hours.';
    nextAssessmentHours = 18;
    estimatedWaterMm = 0;
  } else if (input.soilMoisture < dryThreshold) {
    // Low soil moisture — ALWAYS weigh upcoming rain before recommending irrigation!
    if (significantRain24 || highProbRain) {
      decision = 'postpone_rain';
      recommended = false;
      reason = `Soil moisture is ${soilStatus.toLowerCase()} (${input.soilMoisture}% vs ${dryThreshold}% threshold), but meaningful rainfall is forecast soon (${round1(rain24 ?? 0)} mm in 24h). Irrigating now risks waterlogging and wasted water.`;
      suggestedAction =
        input.soilMoisture < dryThreshold - 15
          ? 'Monitor crop wilting closely. Postpone full irrigation for now; if rain does not arrive within 12–18 hours, apply a targeted light watering.'
          : 'Hold off on irrigation today and verify actual rainfall received before your next check.';
      nextAssessmentHours = 12;
      estimatedWaterMm = 0;
    } else if (significantRain48 || moderateRainSoon) {
      decision = 'light_irrigation';
      recommended = true;
      estimatedWaterMm = round1(Math.max(5, rawEstimate * 0.55));
      reason = `Soil moisture (${input.soilMoisture}%) is below the ${dryThreshold}% threshold, and only partial or delayed rain is forecast. A lighter cycle protects the crop without saturating soil before rain arrives.`;
      suggestedAction = `Apply a light base-level irrigation (~${estimatedWaterMm} mm simplified estimate) early in the morning, then reassess after expected rainfall.`;
      nextAssessmentHours = 18;
    } else {
      decision = 'irrigate_now';
      recommended = true;
      estimatedWaterMm = round1(Math.max(8, rawEstimate));
      reason = `Soil moisture (${input.soilMoisture}%) is below the ${dryThreshold}% threshold for ${input.cropType} (${input.growthStage} stage), and little or no rain is forecast soon.`;
      suggestedAction = isHotDry
        ? `Irrigate during early morning or cool evening hours (~${estimatedWaterMm} mm simplified estimate) to minimize evaporation loss.`
        : `Proceed with irrigation (~${estimatedWaterMm} mm simplified estimate) using drip or base-level watering to keep foliage dry.`;
      nextAssessmentHours = 24;
    }
  } else {
    // Adequate moisture (between dryThreshold and wetThreshold)
    decision = 'not_needed';
    recommended = false;
    reason = `Soil moisture (${input.soilMoisture}%) is within the adequate range (${dryThreshold}%–${wetThreshold}%) for ${input.cropType} at the ${input.growthStage} stage.`;
    suggestedAction = isHotDry
      ? 'No irrigation needed right now. Because daytime heat is high, inspect topsoil again tomorrow morning.'
      : 'No irrigation needed today. Maintain scheduled soil moisture monitoring.';
    nextAssessmentHours = isHotDry ? 18 : 30;
    estimatedWaterMm = 0;
  }

  return {
    id: options?.id ?? `irr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    cropId: input.cropId ?? null,
    cropType: input.cropType,
    locationName: input.locationName,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    soilMoisture: round1(input.soilMoisture),
    growthStage: input.growthStage,
    soilType: input.soilType,
    hoursSinceLastIrrigation: recentHours,
    temperatureC: temp !== null ? round1(temp) : null,
    humidityPct: humidity !== null ? round1(humidity) : null,
    rainfall24hMm: rain24 !== null ? round1(rain24) : null,
    rainfall48hMm: rain48 !== null ? round1(rain48) : null,
    rainProbabilityPct: rainProb !== null ? round1(rainProb) : null,
    decision,
    recommended,
    soilStatus,
    rainfallConsideration,
    reason,
    suggestedAction,
    nextAssessmentHours,
    estimatedWaterMm,
    estimateNote:
      'Water depth figures are simplified planning estimates derived from configurable crop thresholds—not calibrated sensor or agronomist evapotranspiration prescriptions.',
    rulesApplied,
    thresholdsUsed: {
      dryThreshold,
      optimalThreshold,
      wetThreshold,
      rainPostponeMm,
    },
    dataSourceLabel: input.dataSourceLabel ?? (weatherAvailable ? 'live_weather' : 'manual_input'),
    isSampleDemo: options?.isSampleDemo ?? false,
    createdAt: options?.createdAt ?? new Date().toISOString(),
  };
}
