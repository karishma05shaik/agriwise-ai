import type { CropAnalysisResult } from '../../types/index.js';
import { CROP_DISEASE_DISCLAIMER, findDiseaseEntry } from './dataset.js';

export interface LocalLeafMetrics {
  totalSampled: number;
  vegetationRatio: number; // 0..1 fraction of pixels resembling plant foliage
  healthyGreenPct: number; // % of leaf pixels that look healthy green
  yellowingPct: number; // % of leaf pixels showing chlorosis / yellowing
  brownLesionPct: number; // % of leaf pixels showing brown/necrotic tissue
  darkSpotPct: number; // % of leaf pixels that are very dark blotches
  palePatchPct: number; // % of leaf pixels that are pale/ashy/powdery
  sharpnessScore: number; // normalized edge variance 0..100
  brightnessMean: number; // 0..255
  lesionClusters: number; // estimated connected brown/dark lesion patches
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta) % 6;
    else if (max === gn) h = (bn - rn) / delta + 2;
    else h = (rn - gn) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : delta / max;
  return [h, s, max];
}

function countClusters(mask: Uint8Array, w: number, h: number): number {
  const visited = new Uint8Array(w * h);
  let clusters = 0;
  const queue: number[] = [];

  for (let i = 0; i < w * h; i++) {
    if (mask[i] !== 1 || visited[i] === 1) continue;
    let size = 0;
    visited[i] = 1;
    queue.push(i);
    let head = 0;
    while (head < queue.length) {
      const curr = queue[head++];
      size++;
      const x = curr % w;
      const y = (curr - x) / w;
      const neighbors = [
        x > 0 ? curr - 1 : -1,
        x + 1 < w ? curr + 1 : -1,
        y > 0 ? curr - w : -1,
        y + 1 < h ? curr + w : -1,
      ];
      for (const n of neighbors) {
        if (n >= 0 && mask[n] === 1 && visited[n] === 0) {
          visited[n] = 1;
          queue.push(n);
        }
      }
    }
    queue.length = 0;
    if (size >= 6) clusters++;
  }
  return clusters;
}

/**
 * Genuine deterministic on-device computer-vision analyzer (Canvas pixel analysis).
 * Measures foliage coverage, healthy green %, yellowing (chlorosis) %, brown/necrotic
 * lesion %, dark blotches, pale patches, lesion clusters, and photo sharpness.
 * Used transparently when no cloud AI vision key is configured on the server.
 */
export async function analyzeLeafLocally(
  imageSrc: string,
  cropType: string,
  cropId?: string | null
): Promise<CropAnalysisResult & { localMetrics: LocalLeafMetrics }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode the uploaded image.'));
    el.src = imageSrc;
  });

  const maxSide = 140;
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || maxSide, img.naturalHeight || maxSide));
  const w = Math.max(24, Math.round((img.naturalWidth || 140) * scale));
  const h = Math.max(24, Math.round((img.naturalHeight || 140) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas image processing is unavailable in this browser.');

  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const total = w * h;

  const lesionMask = new Uint8Array(total);
  const gray = new Float32Array(total);

  let leafPixels = 0;
  let healthyGreen = 0;
  let yellowing = 0;
  let brownLesion = 0;
  let darkSpot = 0;
  let palePatch = 0;
  let brightnessSum = 0;

  // First pass: grayscale + foliage classification
  for (let i = 0; i < total; i++) {
    const idx = i * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = lum;
    brightnessSum += lum;

    const [hue, sat, val] = rgbToHsv(r, g, b);
    const exg = 2 * g - r - b; // Excess Green vegetation index

    const isGreen = hue >= 65 && hue <= 170 && sat >= 0.15 && val >= 0.15 && exg > 8;
    const isYellow = hue >= 36 && hue < 68 && sat >= 0.22 && val >= 0.28;
    const isBrown = hue >= 10 && hue < 42 && sat >= 0.2 && val >= 0.1 && val < 0.65;
    const isDark = val < 0.24 && sat >= 0.08;
    const isPale = sat < 0.16 && val > 0.68 && lum > 175;

    if (isGreen || isYellow || isBrown) {
      leafPixels++;
      if (isGreen) healthyGreen++;
      else if (isYellow) yellowing++;
      else if (isBrown) {
        brownLesion++;
        lesionMask[i] = 1;
      }
    } else if (isDark && r + 15 >= b) {
      // Track very dark spots only inside candidate areas (we check proportion below)
      darkSpot++;
      lesionMask[i] = 1;
    } else if (isPale) {
      palePatch++;
    }
  }

  // Edge variance (sharpness proxy)
  let edgeSum = 0;
  let edgeCount = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const lap = Math.abs(gray[i - 1] + gray[i + 1] + gray[i - w] + gray[i + w] - 4 * gray[i]);
      edgeSum += lap;
      edgeCount++;
    }
  }
  const avgLap = edgeCount > 0 ? edgeSum / edgeCount : 0;
  const sharpnessScore = Math.max(0, Math.min(100, Math.round((avgLap / 26) * 100)));
  const brightnessMean = Math.round(brightnessSum / Math.max(1, total));

  // Ignore dark background if the image has sufficient vegetation
  const vegRatio = leafPixels / Math.max(1, total);
  const effectiveLeafDenom = Math.max(1, leafPixels);
  const healthyGreenPct = Math.round((healthyGreen / effectiveLeafDenom) * 1000) / 10;
  const yellowingPct = Math.round((yellowing / effectiveLeafDenom) * 1000) / 10;
  const brownLesionPct = Math.round((brownLesion / effectiveLeafDenom) * 1000) / 10;
  const darkSpotPct = Math.round((Math.min(darkSpot, leafPixels * 0.45) / effectiveLeafDenom) * 1000) / 10;
  const palePatchPct = Math.round((Math.min(palePatch, leafPixels * 0.35) / effectiveLeafDenom) * 1000) / 10;
  const lesionClusters = vegRatio >= 0.14 ? countClusters(lesionMask, w, h) : 0;

  const metrics: LocalLeafMetrics = {
    totalSampled: total,
    vegetationRatio: Math.round(vegRatio * 1000) / 1000,
    healthyGreenPct,
    yellowingPct,
    brownLesionPct,
    darkSpotPct,
    palePatchPct,
    sharpnessScore,
    brightnessMean,
    lesionClusters,
  };

  // Quality & leaf-presence checks
  const qualityNotes: string[] = [];
  if (brightnessMean < 55) qualityNotes.push('Image is quite dark — brighter daylight helps improve screening.');
  if (brightnessMean > 220) qualityNotes.push('Image appears overexposed — avoid direct glare on the leaf.');
  if (sharpnessScore < 18) qualityNotes.push('Image focus looks soft — hold the camera steady closer to the leaf.');

  let status: CropAnalysisResult['status'] = 'completed';
  let predictedClass = `${cropType}___healthy`;
  let diseaseName = 'Healthy Foliage';
  let isHealthy = true;
  let confidence = 0.72;
  let symptoms: string[] = [];
  let recommendedActions: string[] = [];

  if (vegRatio < 0.14) {
    status = 'unsupported';
    isHealthy = false;
    predictedClass = 'Unsupported___Non_leaf_or_low_foliage';
    diseaseName = 'No Clear Crop Leaf Detected';
    confidence = 0.25;
    symptoms = [
      `Only ${Math.round(vegRatio * 100)}% of sampled pixels matched green/yellow/brown foliage tones.`,
    ];
    recommendedActions = [
      'Retake the photo filling the frame with a single crop leaf in natural daylight.',
      'Place the leaf against a plain neutral background to avoid clutter.',
    ];
  } else if (brownLesionPct >= 7 || (brownLesionPct >= 4 && yellowingPct >= 5) || lesionClusters >= 3) {
    status = brightnessMean < 50 || sharpnessScore < 16 ? 'uncertain' : 'completed';
    isHealthy = false;
    const blightKey =
      cropType === 'Potato'
        ? 'Potato___Early_blight'
        : cropType === 'Rice'
        ? 'Rice___Leaf_Blast'
        : cropType === 'Maize'
        ? 'Corn_(maize)___Northern_Leaf_Blight'
        : cropType === 'Grape'
        ? 'Grape___Black_rot'
        : 'Tomato___Early_blight';
    const match = findDiseaseEntry(blightKey, cropType);
    predictedClass = match?.plantVillageClass ?? `${cropType}___Leaf_Spot_Risk`;
    diseaseName =
      cropType === 'Tomato'
        ? 'Early Blight–like Lesion Pattern'
        : `${match?.diseaseName ?? 'Leaf Spot'}–like Pattern`;
    confidence = Math.min(0.84, Math.max(0.48, 0.52 + Math.min(brownLesionPct, 25) * 0.01 + Math.min(lesionClusters, 5) * 0.02));
    symptoms = [
      `Detected ${brownLesionPct}% brownish/necrotic tissue and ${yellowingPct}% yellowing within foliage pixels (${lesionClusters} spot cluster${lesionClusters === 1 ? '' : 's'}).`,
      ...(match?.symptoms.slice(0, 2) ?? []),
    ];
    recommendedActions = match?.recommendedActions ?? [
      'Remove heavily spotted lower leaves away from the field.',
      'Avoid overhead watering so leaves stay dry overnight.',
      'Confirm with a local agricultural extension officer or KVK before applying any treatment.',
    ];
  } else if (yellowingPct >= 14) {
    status = yellowingPct >= 22 ? 'completed' : 'uncertain';
    isHealthy = false;
    predictedClass = `${cropType}___Chlorosis_Yellowing_Stress`;
    diseaseName = 'Leaf Yellowing / Chlorosis Pattern';
    confidence = Math.min(0.79, Math.max(0.46, 0.48 + yellowingPct * 0.008));
    symptoms = [
      `Measured ${yellowingPct}% yellow/chlorotic leaf area vs ${healthyGreenPct}% healthy green foliage.`,
      'Yellowing can be linked to moisture stress, viral pressure (e.g., leaf curl), nutrient imbalance, or early blight.',
    ];
    recommendedActions = [
      'Inspect leaf undersides for whiteflies, aphids, or subtle dark lesions.',
      'Check root-zone soil moisture to rule out over-watering or drought stress.',
      'Consult your nearest KVK or agronomist if yellowing spreads across multiple rows.',
    ];
  } else if (brownLesionPct >= 2.5 || darkSpotPct >= 12) {
    status = 'uncertain';
    isHealthy = false;
    predictedClass = `${cropType}___Minor_Blemish_Watch`;
    diseaseName = 'Mild Leaf Blemish — Monitor Closely';
    confidence = 0.52;
    symptoms = [
      `Minor necrotic/brown pixels (${brownLesionPct}%) or shadowed blotches (${darkSpotPct}%) detected alongside ${healthyGreenPct}% healthy green area.`,
    ];
    recommendedActions = [
      'Retake a sharp close-up of the affected area in even shade-free light.',
      'Re-check the same plot in 2–3 days to see if spots expand or multiply.',
      'Water at the soil base rather than over the foliage.',
    ];
  } else {
    status = sharpnessScore < 16 ? 'uncertain' : 'completed';
    isHealthy = true;
    predictedClass = `${cropType}___healthy`;
    diseaseName = 'Healthy Foliage';
    confidence = Math.min(0.91, Math.max(0.62, 0.65 + (healthyGreenPct / 100) * 0.22));
    symptoms = [
      `Uniform healthy green coverage measured (${healthyGreenPct}% green foliage, minimal yellowing ${yellowingPct}%, brown spots ${brownLesionPct}%).`,
    ];
    recommendedActions = [
      'Continue routine scouting of lower leaves twice a week.',
      'Maintain base-level irrigation adjusted to soil moisture and rainfall forecasts.',
    ];
  }

  const baseEntry = findDiseaseEntry(predictedClass, cropType);
  const noteParts = [
    `Analyzed on-device (${w}×${h} px sample · clarity ${sharpnessScore}/100 · foliage ${Math.round(vegRatio * 100)}%).`,
    ...qualityNotes,
    'Connect a Gemini API key or PlantVillage model endpoint for deep neural classification.',
  ];

  return {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    cropId: cropId ?? null,
    cropType,
    imageUrl: imageSrc,
    predictedClass,
    diseaseName,
    isHealthy,
    confidence: Math.round(confidence * 1000) / 1000,
    status,
    imageQualityNote: noteParts.join(' '),
    symptoms,
    recommendedActions,
    preventionTips: baseEntry?.preventionTips ?? [
      'Rotate crops across seasons and keep clean spacing for airflow.',
      'Water at the soil base during morning hours to keep leaves dry.',
    ],
    providerName: 'On-Device Visual Leaf Analyzer',
    modelName: 'Local HSV/ExG Lesion Screening',
    disclaimer: CROP_DISEASE_DISCLAIMER,
    isSampleDemo: false,
    createdAt: new Date().toISOString(),
    localMetrics: metrics,
  };
}
