import { evaluateIrrigation } from '../irrigation/engine.js';

export interface AssistantFarmContext {
  cropType?: string;
  growthStage?: string;
  locationName?: string;
  soilMoisture?: number | null;
  temperatureC?: number | null;
  humidityPct?: number | null;
  rainfall24hMm?: number | null;
  rainProbabilityPct?: number | null;
  latestDisease?: string | null;
  latestDiseaseConfidence?: number | null;
  latestIrrigationDecision?: string | null;
  isSampleDemo?: boolean;
}

/**
 * Transparent rule-based fallback assistant used ONLY when no live AI provider
 * key is configured on the server. Responses are explicitly labeled as Fallback Mode.
 */
export function buildRuleBasedFallbackReply(
  question: string,
  ctx?: AssistantFarmContext
): string {
  const q = question.toLowerCase();
  const crop = ctx?.cropType ?? 'your crop';
  const stage = (ctx?.growthStage as 'seedling' | 'vegetative' | 'flowering' | 'fruiting' | 'maturity') ?? 'vegetative';
  const prefix = ctx?.isSampleDemo ? '[Demo Mode context] ' : '';

  if (q.includes('water') || q.includes('irrigat') || q.includes('moisture') || q.includes('rain')) {
    if (ctx?.soilMoisture !== null && ctx?.soilMoisture !== undefined) {
      const assessment = evaluateIrrigation({
        cropType: ctx.cropType ?? 'Tomato',
        locationName: ctx.locationName ?? 'Your farm',
        soilMoisture: ctx.soilMoisture,
        growthStage: stage,
        soilType: 'loamy',
        temperatureC: ctx.temperatureC ?? null,
        humidityPct: ctx.humidityPct ?? null,
        rainfall24hMm: ctx.rainfall24hMm ?? null,
        rainProbabilityPct: ctx.rainProbabilityPct ?? null,
      });
      return `${prefix}Based on the rule-based irrigation engine for ${crop} (${stage} stage) at ${ctx.soilMoisture}% soil moisture:\n\n• Recommendation: ${assessment.recommended ? 'Irrigation recommended' : 'Do not irrigate right now'} (${assessment.soilStatus})\n• Why: ${assessment.reason}\n• Rain check: ${assessment.rainfallConsideration}\n• Next step: ${assessment.suggestedAction}\n\n(Note: This reply uses the transparent rule-based fallback engine because no live AI API key is configured.)`;
    }
    return `${prefix}To recommend whether to water ${crop} today, please record a current soil moisture percentage in Smart Irrigation and fetch your location's weather forecast. As a general rule, check topsoil at 10–15 cm depth and postpone irrigation if meaningful rain is forecast within 24 hours.`;
  }

  if (q.includes('yellow') || q.includes('spot') || q.includes('disease') || q.includes('leaf') || q.includes('blight') || q.includes('analysis')) {
    const diseaseNote = ctx?.latestDisease
      ? `Your latest crop analysis noted **${ctx.latestDisease}**${ctx.latestDiseaseConfidence !== null && ctx.latestDiseaseConfidence !== undefined ? ` (${Math.round(ctx.latestDiseaseConfidence * 100)}% confidence)` : ''}.`
      : `No recent leaf analysis is saved yet for ${crop}.`;
    return `${prefix}${diseaseNote}\n\nYellowing or spotted leaves can come from fungal/bacterial stress (such as early blight), uneven watering, high humidity, or nutrient imbalance.\n\nSafe next steps:\n• Remove severely affected lower leaves away from the field\n• Avoid overhead watering so leaves stay dry overnight\n• Upload a sharp daylight close-up in AI Crop Detector if you haven't yet\n• Confirm with a local agricultural extension officer (KVK) before applying any treatment.\n\n(Note: Rule-based fallback guidance — no pesticide dosage is ever recommended without expert confirmation.)`;
  }

  if (q.includes('reduce') || q.includes('save') || q.includes('unnecessary')) {
    return `${prefix}Practical ways to reduce unnecessary irrigation for ${crop}:\n\n• Always check soil moisture alongside the next 24–48 hour rain forecast before turning on pumps\n• Water during cool morning hours to lower evaporation loss\n• Use drip or base-level watering rather than overhead sprinklers\n• Apply organic mulch around the plant base to hold soil moisture longer.`;
  }

  return `${prefix}I am currently running in **Fallback Mode (Rule-Based Guidance)** because no live AI API key is configured on this server.\n\nHere is what I see for ${crop}:\n• Location: ${ctx?.locationName ?? 'Not set'}\n• Soil moisture: ${ctx?.soilMoisture !== null && ctx?.soilMoisture !== undefined ? `${ctx.soilMoisture}%` : 'Not recorded yet'}\n• 24h Rain forecast: ${ctx?.rainfall24hMm !== null && ctx?.rainfall24hMm !== undefined ? `${ctx.rainfall24hMm.toFixed(1)} mm` : 'Not loaded'}\n• Latest screening: ${ctx?.latestDisease ?? 'None recorded'}\n\nTry asking: "Should I water my crops today?", "What does my latest crop analysis mean?", or "How can I reduce unnecessary irrigation?"`;
}
