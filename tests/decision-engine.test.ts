import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateIrrigation } from '../src/lib/irrigation/engine.js';
import { generateUnifiedActionPlan } from '../src/lib/decision-engine/engine.js';
import { cropSchema, irrigationInputSchema, registerSchema } from '../src/lib/validations/schemas.js';
import { findDiseaseEntry } from '../src/lib/crop-disease/dataset.js';
import type { WeatherForecastData } from '../src/types/index.js';

const rainWeatherFixture: WeatherForecastData = {
  locationName: 'Guntur, Andhra Pradesh (Test)',
  latitude: 16.3067,
  longitude: 80.4365,
  fetchedAt: new Date().toISOString(),
  source: 'simulated_demo',
  current: {
    temperatureC: 25.4,
    apparentTemperatureC: 27.1,
    humidityPct: 81,
    precipitationMm: 1.4,
    windSpeedKmh: 18,
    weatherCode: 63,
    condition: 'Rain Expected',
  },
  summary: {
    rainfallNext24hMm: 18.4,
    rainfallNext48hMm: 26.8,
    maxRainProbability24h: 88,
    avgHumidityNext24h: 79,
  },
  daily: [],
  hourlyNext24h: [],
  alerts: [
    {
      severity: 'urgent',
      title: 'Significant Rainfall Forecast',
      detail: '18.4 mm forecast in next 24h.',
    },
  ],
  cropGuidance: [],
};

describe('Smart Irrigation Decision Engine', () => {
  it('Scenario A: recommends irrigation when soil moisture is low and forecast rain is minimal', () => {
    const result = evaluateIrrigation({
      cropType: 'Tomato',
      locationName: 'Guntur',
      soilMoisture: 28,
      growthStage: 'flowering',
      soilType: 'loamy',
      rainfall24hMm: 0.2,
      rainfall48hMm: 1.0,
      rainProbabilityPct: 12,
      temperatureC: 34,
      humidityPct: 42,
    });
    assert.equal(result.decision, 'irrigate_now');
    assert.equal(result.recommended, true);
    assert.ok((result.estimatedWaterMm ?? 0) > 0);
  });

  it('Scenario B: postpones irrigation when soil moisture is low BUT significant rainfall is forecast', () => {
    const result = evaluateIrrigation({
      cropType: 'Tomato',
      locationName: 'Guntur',
      soilMoisture: 28,
      growthStage: 'flowering',
      soilType: 'loamy',
      rainfall24hMm: 18.4,
      rainfall48hMm: 26.8,
      rainProbabilityPct: 88,
      temperatureC: 25,
      humidityPct: 81,
    });
    assert.equal(result.decision, 'postpone_rain');
    assert.equal(result.recommended, false);
    assert.equal(result.estimatedWaterMm, 0);
    assert.match(result.rainfallConsideration, /18\.4 mm/);
  });

  it('skips irrigation when soil moisture is already adequate', () => {
    const result = evaluateIrrigation({
      cropType: 'Tomato',
      locationName: 'Hyderabad',
      soilMoisture: 58,
      growthStage: 'vegetative',
      soilType: 'loamy',
      rainfall24hMm: 0,
      rainProbabilityPct: 5,
    });
    assert.equal(result.decision, 'not_needed');
    assert.equal(result.recommended, false);
  });

  it('respects custom configurable dry threshold overrides', () => {
    const result = evaluateIrrigation({
      cropType: 'Tomato',
      locationName: 'Pune',
      soilMoisture: 36,
      growthStage: 'vegetative',
      soilType: 'loamy',
      rainfall24hMm: 0,
      customDryThreshold: 30,
    });
    assert.equal(result.decision, 'not_needed');
    assert.equal(result.thresholdsUsed.dryThreshold, 30);
  });
});

describe('Unified Farming Decision Engine', () => {
  it('combines disease screening, low moisture, and rain forecast without contradicting itself', () => {
    const rainWeather = rainWeatherFixture;
    const plan = generateUnifiedActionPlan({
      crop: {
        id: 'c1',
        name: 'North Plot',
        cropType: 'Tomato',
        variety: 'Arka Rakshak',
        plantingDate: '2026-10-01',
        growthStage: 'flowering',
        areaAcres: 1.5,
        soilType: 'loamy',
        latestSoilMoisture: 28,
        healthStatus: 'attention',
        notes: '',
        isActive: true,
        createdAt: new Date().toISOString(),
      },
      weather: rainWeather,
      latestAnalysis: {
        id: 'a1',
        cropType: 'Tomato',
        predictedClass: 'Tomato___Early_blight',
        diseaseName: 'Early Blight',
        isHealthy: false,
        confidence: 0.87,
        status: 'completed',
        imageQualityNote: 'Clear photo',
        symptoms: ['Dark spots'],
        recommendedActions: ['Remove lower infected leaves'],
        preventionTips: [],
        providerName: 'Test',
        modelName: 'Test',
        disclaimer: 'Disclaimer',
        createdAt: new Date().toISOString(),
      },
      latestIrrigation: null,
      isSampleDemo: true,
    });

    assert.equal(plan.missingInputs.length, 0);
    assert.ok(plan.actions.some((a) => a.category === 'crop_health'));
    assert.ok(plan.actions.some((a) => a.category === 'irrigation' && a.title.toLowerCase().includes('postpone')));
    assert.equal(plan.actions[0].priority, 'urgent');
  });

  it('clearly reports missing inputs when weather and leaf analysis are absent', () => {
    const plan = generateUnifiedActionPlan({
      crop: null,
      cropType: 'Maize',
      growthStage: 'vegetative',
      soilMoisture: null,
      weather: null,
      latestAnalysis: null,
      latestIrrigation: null,
    });
    assert.ok(plan.missingInputs.length >= 2);
  });
});

describe('Input Validation & Disease Dataset', () => {
  it('validates registration passwords and email addresses', () => {
    const weak = registerSchema.safeParse({
      fullName: 'Asha',
      email: 'asha@example.com',
      password: 'short',
    });
    assert.equal(weak.success, false);

    const valid = registerSchema.safeParse({
      fullName: 'Asha Reddy',
      email: 'asha@example.com',
      password: 'Password123',
    });
    assert.equal(valid.success, true);
  });

  it('rejects out-of-range soil moisture values', () => {
    const bad = irrigationInputSchema.safeParse({
      cropType: 'Tomato',
      locationName: 'Guntur',
      soilMoisture: 140,
      growthStage: 'flowering',
      soilType: 'loamy',
    });
    assert.equal(bad.success, false);
  });

  it('validates crop plot date format', () => {
    const ok = cropSchema.safeParse({
      name: 'Plot 1',
      cropType: 'Rice',
      plantingDate: '2026-11-15',
      growthStage: 'vegetative',
      areaAcres: 2,
      soilType: 'clay',
    });
    assert.equal(ok.success, true);
  });

  it('matches PlantVillage disease labels to curated symptom guidance', () => {
    const match = findDiseaseEntry('Tomato___Early_blight', 'Tomato');
    assert.ok(match);
    assert.equal(match?.diseaseName, 'Early Blight');
    assert.equal(match?.isHealthy, false);
  });
});
