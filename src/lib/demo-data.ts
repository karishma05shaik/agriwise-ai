import type {
  CropAnalysisResult,
  CropRecord,
  NotificationItem,
  UserProfile,
  WeatherForecastData,
  WorkspaceState,
} from '../types/index.js';
import { APP_ASSETS } from './assets.js';
import { CROP_DISEASE_DISCLAIMER } from './crop-disease/dataset.js';
import { evaluateIrrigation } from './irrigation/engine.js';
import { generateUnifiedActionPlan } from './decision-engine/engine.js';

export type DemoScenarioId = 'scenario_a_dry' | 'scenario_b_rain';

const today = new Date();
function daysAgoIso(days: number): string {
  const d = new Date(today.getTime() - days * 86400000);
  return d.toISOString();
}
function datePlus(offset: number): string {
  const d = new Date(today.getTime() + offset * 86400000);
  return d.toISOString().slice(0, 10);
}

export function buildDemoWeather(scenario: DemoScenarioId): WeatherForecastData {
  const isRain = scenario === 'scenario_b_rain';
  const hourlyNext24h = Array.from({ length: 24 }, (_, idx) => {
    const hour = new Date(today.getTime() + idx * 3600000).toISOString();
    const peak = isRain && idx >= 4 && idx <= 12;
    return {
      time: hour,
      tempC: isRain ? (peak ? 24 : 26 + (idx % 3)) : 31 + Math.round(Math.sin(idx / 4) * 3),
      rainProbabilityPct: isRain ? (peak ? 88 : 55) : idx > 16 ? 12 : 5,
      precipitationMm: isRain ? (peak ? 2.1 : 0.3) : 0,
      humidityPct: isRain ? (peak ? 86 : 74) : 44 + (idx % 8),
    };
  });

  const rain24 = isRain ? 18.4 : 0.2;
  const rain48 = isRain ? 26.8 : 1.0;

  return {
    locationName: 'Guntur, Andhra Pradesh (Demo)',
    latitude: 16.3067,
    longitude: 80.4365,
    fetchedAt: new Date().toISOString(),
    source: 'simulated_demo',
    current: {
      temperatureC: isRain ? 25.4 : 33.8,
      apparentTemperatureC: isRain ? 27.1 : 35.9,
      humidityPct: isRain ? 81 : 42,
      precipitationMm: isRain ? 1.4 : 0,
      windSpeedKmh: isRain ? 18 : 11,
      weatherCode: isRain ? 63 : 1,
      condition: isRain ? 'Rain Expected' : 'Mainly Clear & Warm',
    },
    summary: {
      rainfallNext24hMm: rain24,
      rainfallNext48hMm: rain48,
      maxRainProbability24h: isRain ? 88 : 12,
      avgHumidityNext24h: isRain ? 79 : 46,
    },
    daily: Array.from({ length: 7 }, (_, i) => ({
      date: datePlus(i),
      weatherCode: isRain && i <= 1 ? 63 : i === 4 ? 2 : 1,
      condition: isRain && i <= 1 ? 'Rain Showers' : i === 4 ? 'Partly Cloudy' : 'Mainly Clear',
      tempMaxC: isRain && i <= 1 ? 28 : 34 + (i % 2),
      tempMinC: isRain && i <= 1 ? 22 : 24,
      precipitationMm: isRain ? (i === 0 ? 18.4 : i === 1 ? 8.4 : 0.5) : i === 4 ? 1.2 : 0,
      rainProbabilityPct: isRain ? (i === 0 ? 88 : i === 1 ? 64 : 15) : i === 4 ? 22 : 8,
      windMaxKmh: isRain && i === 0 ? 22 : 14,
    })),
    hourlyNext24h,
    alerts: isRain
      ? [
          {
            severity: 'urgent',
            title: 'Simulated Scenario B — Significant Rainfall Forecast',
            detail:
              '18.4 mm of rain is forecast within 24 hours (88% chance). The decision engine postpones irrigation despite low soil moisture.',
          },
          {
            severity: 'warning',
            title: 'High Humidity Watch',
            detail: 'Elevated humidity (~79%) can accelerate foliar blight; inspect lower tomato leaves closely.',
          },
        ]
      : [
          {
            severity: 'warning',
            title: 'Simulated Scenario A — Warm & Dry Forecast',
            detail:
              'Only 0.2 mm rain forecast in 24 hours with 33.8°C daytime heat. Low soil moisture triggers a base-level irrigation recommendation.',
          },
        ],
    cropGuidance: isRain
      ? [
          'Simulated Tomato Guidance: Delay scheduled drip cycle until rainfall settles and re-check soil depth.',
          'Avoid overhead leaf wetting while humidity remains high.',
        ]
      : [
          'Simulated Tomato Guidance: Irrigate early morning at root base to minimize daytime evaporation loss.',
          'Inspect lower leaves for early spots while scouting dry soil rows.',
        ],
  };
}

export function buildDemoWorkspace(scenario: DemoScenarioId = 'scenario_b_rain'): WorkspaceState {
  const weather = buildDemoWeather(scenario);
  const profile: UserProfile = {
    id: 'demo-farmer-001',
    fullName: 'Ramesh Rao (Demo)',
    email: 'demo@agriwise.local',
    preferredLanguage: 'en',
    farmLocation: 'Guntur, Andhra Pradesh',
    latitude: 16.3067,
    longitude: 80.4365,
    preferredCrop: 'Tomato',
    notificationWeather: true,
    notificationIrrigation: true,
    notificationDisease: true,
    createdAt: daysAgoIso(45),
    isDemo: true,
  };

  const crops: CropRecord[] = [
    {
      id: 'demo-crop-tomato',
      name: 'North Plot — Tomato',
      cropType: 'Tomato',
      variety: 'Arka Rakshak (Demo)',
      plantingDate: datePlus(-52),
      growthStage: 'flowering',
      areaAcres: 1.5,
      soilType: 'loamy',
      latestSoilMoisture: 28,
      healthStatus: 'attention',
      notes: 'Simulated Hackathon Demo crop used to showcase Scenario A vs Scenario B.',
      isActive: true,
      createdAt: daysAgoIso(52),
      isSampleDemo: true,
    },
    {
      id: 'demo-crop-rice',
      name: 'Canal Plot — Paddy Rice',
      cropType: 'Rice',
      variety: 'BPT 5204 (Demo)',
      plantingDate: datePlus(-38),
      growthStage: 'vegetative',
      areaAcres: 2.0,
      soilType: 'clay',
      latestSoilMoisture: 71,
      healthStatus: 'healthy',
      notes: 'Simulated sample crop for multi-plot monitoring demonstration.',
      isActive: true,
      createdAt: daysAgoIso(38),
      isSampleDemo: true,
    },
  ];

  const analyses: CropAnalysisResult[] = [
    {
      id: 'demo-analysis-blight',
      cropId: 'demo-crop-tomato',
      cropType: 'Tomato',
      imageUrl: APP_ASSETS.sampleTomatoBlight,
      predictedClass: 'Tomato___Early_blight',
      diseaseName: 'Early Blight',
      isHealthy: false,
      confidence: 0.87,
      status: 'completed',
      imageQualityNote: 'Sample reference image showing clear concentric target-like lesions (Demo Mode).',
      symptoms: [
        'Dark brown spots with concentric target-like rings on older lower leaves',
        'Yellowing halo surrounding individual lesions',
        'Gradual upward progression from bottom foliage toward stems',
      ],
      recommendedActions: [
        'Remove heavily affected lower leaves and dispose of them away from the field',
        'Avoid overhead watering; water at the soil base during morning hours',
        'Improve airflow between plants by spacing and pruning lower shoots',
        'Confirm diagnosis with a local agricultural extension officer before applying any treatment',
      ],
      preventionTips: [
        'Rotate solanaceous crops every 2–3 seasons',
        'Apply clean mulch around the plant base to reduce soil splash onto leaves',
      ],
      providerName: 'Hackathon Demo Sample',
      modelName: 'PlantVillage Reference Example (Simulated)',
      disclaimer: CROP_DISEASE_DISCLAIMER,
      isSampleDemo: true,
      createdAt: daysAgoIso(1),
    },
    {
      id: 'demo-analysis-healthy',
      cropId: 'demo-crop-tomato',
      cropType: 'Tomato',
      imageUrl: APP_ASSETS.sampleTomatoHealthy,
      predictedClass: 'Tomato___healthy',
      diseaseName: 'Healthy Foliage',
      isHealthy: true,
      confidence: 0.94,
      status: 'completed',
      imageQualityNote: 'Sample healthy foliage reference photo (Demo Mode).',
      symptoms: ['Uniform green leaf color with no visible lesions, spots, or curling'],
      recommendedActions: [
        'Continue regular monitoring of lower leaves twice a week',
        'Maintain consistent base-level irrigation matching weather conditions',
      ],
      preventionTips: ['Keep balanced nutrition and adequate spacing for airflow'],
      providerName: 'Hackathon Demo Sample',
      modelName: 'PlantVillage Reference Example (Simulated)',
      disclaimer: CROP_DISEASE_DISCLAIMER,
      isSampleDemo: true,
      createdAt: daysAgoIso(9),
    },
  ];

  // Historical trend records + active scenario evaluation
  const hist1 = evaluateIrrigation(
    {
      cropId: 'demo-crop-tomato',
      cropType: 'Tomato',
      locationName: 'Guntur, Andhra Pradesh (Demo)',
      soilMoisture: 58,
      growthStage: 'vegetative',
      soilType: 'loamy',
      rainfall24hMm: 0.5,
      rainfall48hMm: 2.0,
      rainProbabilityPct: 18,
      temperatureC: 30,
      humidityPct: 55,
      dataSourceLabel: 'simulated_demo',
    },
    { id: 'demo-irr-hist-1', createdAt: daysAgoIso(12), isSampleDemo: true }
  );
  const hist2 = evaluateIrrigation(
    {
      cropId: 'demo-crop-tomato',
      cropType: 'Tomato',
      locationName: 'Guntur, Andhra Pradesh (Demo)',
      soilMoisture: 36,
      growthStage: 'vegetative',
      soilType: 'loamy',
      rainfall24hMm: 0,
      rainfall48hMm: 0,
      rainProbabilityPct: 5,
      temperatureC: 33,
      humidityPct: 48,
      dataSourceLabel: 'simulated_demo',
    },
    { id: 'demo-irr-hist-2', createdAt: daysAgoIso(8), isSampleDemo: true }
  );
  const hist3 = evaluateIrrigation(
    {
      cropId: 'demo-crop-tomato',
      cropType: 'Tomato',
      locationName: 'Guntur, Andhra Pradesh (Demo)',
      soilMoisture: 49,
      growthStage: 'flowering',
      soilType: 'loamy',
      rainfall24hMm: 3.2,
      rainfall48hMm: 4.5,
      rainProbabilityPct: 45,
      temperatureC: 29,
      humidityPct: 62,
      dataSourceLabel: 'simulated_demo',
    },
    { id: 'demo-irr-hist-3', createdAt: daysAgoIso(4), isSampleDemo: true }
  );

  const activeIrr = evaluateIrrigation(
    {
      cropId: 'demo-crop-tomato',
      cropType: 'Tomato',
      locationName: 'Guntur, Andhra Pradesh (Demo)',
      latitude: 16.3067,
      longitude: 80.4365,
      soilMoisture: 28,
      growthStage: 'flowering',
      soilType: 'loamy',
      temperatureC: weather.current.temperatureC,
      humidityPct: weather.current.humidityPct,
      rainfall24hMm: weather.summary.rainfallNext24hMm,
      rainfall48hMm: weather.summary.rainfallNext48hMm,
      rainProbabilityPct: weather.summary.maxRainProbability24h,
      dataSourceLabel: 'simulated_demo',
    },
    { id: `demo-irr-${scenario}`, createdAt: new Date().toISOString(), isSampleDemo: true }
  );

  const activePlan = generateUnifiedActionPlan({
    crop: crops[0],
    weather,
    latestAnalysis: analyses[0],
    latestIrrigation: activeIrr,
    isSampleDemo: true,
  });

  const olderPlan = generateUnifiedActionPlan({
    crop: crops[1],
    weather,
    latestAnalysis: analyses[1],
    latestIrrigation: hist3,
    isSampleDemo: true,
  });
  olderPlan.id = 'demo-plan-older';
  olderPlan.createdAt = daysAgoIso(4);
  olderPlan.planDate = datePlus(-4);

  const notifications: NotificationItem[] = [
    {
      id: 'demo-notif-1',
      category: 'disease',
      severity: 'urgent',
      title: 'Possible Early Blight flagged (Demo)',
      message: 'Sample screening on North Plot — Tomato showed 87% match for Early Blight symptoms. Review recommended actions.',
      isRead: false,
      createdAt: daysAgoIso(1),
    },
    {
      id: 'demo-notif-2',
      category: 'irrigation',
      severity: scenario === 'scenario_b_rain' ? 'info' : 'warning',
      title:
        scenario === 'scenario_b_rain'
          ? 'Irrigation Postponed — Rain Forecast (Demo Scenario B)'
          : 'Irrigation Recommended — Dry Forecast (Demo Scenario A)',
      message: activeIrr.reason,
      isRead: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'demo-notif-3',
      category: 'weather',
      severity: 'warning',
      title: scenario === 'scenario_b_rain' ? 'Heavy rainfall expected (Demo)' : 'High afternoon temperature (Demo)',
      message: weather.alerts[0].detail,
      isRead: true,
      createdAt: daysAgoIso(0),
    },
  ];

  return {
    profile,
    crops,
    analyses,
    irrigations: [activeIrr, hist3, hist2, hist1],
    actionPlans: [activePlan, olderPlan],
    messages: [
      {
        id: 'demo-msg-welcome',
        role: 'assistant',
        content:
          'Welcome to the Hackathon Demo Mode! I can explain your simulated Tomato plot readings, compare Scenario A (dry forecast) vs Scenario B (rain expected), or review your latest sample leaf screening. Ask me anything about your crop, irrigation, or weather.',
        providerMode: 'fallback_rules',
        modelName: 'AgriWise Demo Guide',
        createdAt: new Date().toISOString(),
      },
    ],
    notifications,
  };
}
