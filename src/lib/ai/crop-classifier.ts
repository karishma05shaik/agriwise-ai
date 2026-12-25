import { getGeminiClient, isGeminiConfigured } from './gemini.js';
import {
  CROP_DISEASE_DISCLAIMER,
  DISEASE_DATASET,
  findDiseaseEntry,
} from '../crop-disease/dataset.js';
import type { CropAnalysisResult } from '../../types/index.js';

export interface ClassificationRequest {
  cropType: string;
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}

export interface ClassificationServiceResponse {
  ok: boolean;
  configured: boolean;
  result?: CropAnalysisResult;
  error?: string;
}

const VALID_MAGIC_BYTES: Record<ClassificationRequest['mimeType'], (buf: Buffer) => boolean> = {
  'image/jpeg': (buf) => buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  'image/png': (buf) =>
    buf.length > 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47,
  'image/webp': (buf) =>
    buf.length > 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP',
};

export function validateImageBuffer(
  imageBase64: string,
  mimeType: ClassificationRequest['mimeType']
): { ok: true; buffer: Buffer } | { ok: false; error: string } {
  const cleaned = imageBase64.replace(/^data:image\/[a-z+]+;base64,/i, '');
  let buffer: Buffer;
  try {
    buffer = Buffer.from(cleaned, 'base64');
  } catch {
    return { ok: false, error: 'Invalid base64 image data.' };
  }

  if (buffer.length < 100) {
    return { ok: false, error: 'Image file appears empty or corrupted.' };
  }
  if (buffer.length > 5 * 1024 * 1024) {
    return { ok: false, error: 'Image exceeds the 5 MB upload limit.' };
  }

  const validator = VALID_MAGIC_BYTES[mimeType];
  if (!validator || !validator(buffer)) {
    return { ok: false, error: 'Image content does not match the declared file type (JPEG, PNG, or WebP).' };
  }

  return { ok: true, buffer };
}

/**
 * Modular Crop Disease Classifier Adapter
 * Priority 1: Hugging Face Inference API (PlantVillage-trained CNN/MobileNet model) if configured.
 * Priority 2: Server-side Gemini Vision structured screening (`gemini-helium`) aligned to PlantVillage classes.
 * Never fabricates disease predictions if no inference provider is configured or if an API fails.
 */
export async function classifyCropLeaf(
  req: ClassificationRequest
): Promise<ClassificationServiceResponse> {
  const hfUrl = process.env.HF_PLANTVILLAGE_MODEL_URL?.trim();
  const hfToken = process.env.HF_API_TOKEN?.trim();

  const checked = validateImageBuffer(req.imageBase64, req.mimeType);
  if (!checked.ok) {
    return { ok: false, configured: true, error: checked.error };
  }

  // Adapter A: Hugging Face PlantVillage Model (if explicitly configured)
  if (hfUrl && hfToken) {
    try {
      const response = await fetch(hfUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hfToken}`,
          'Content-Type': req.mimeType,
        },
        body: new Uint8Array(checked.buffer),
        signal: AbortSignal.timeout(25000),
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(`Hugging Face model returned ${response.status}${text ? `: ${text.slice(0, 120)}` : ''}`);
      }

      const predictions = (await response.json()) as Array<{ label: string; score: number }>;
      if (!Array.isArray(predictions) || predictions.length === 0) {
        throw new Error('Model returned an empty prediction array.');
      }

      const top = predictions.sort((a, b) => b.score - a.score)[0];
      const entry = findDiseaseEntry(top.label, req.cropType);
      const isUncertain = top.score < 0.55;

      return {
        ok: true,
        configured: true,
        result: {
          id: `ana-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          cropType: req.cropType,
          predictedClass: top.label,
          diseaseName: entry?.diseaseName ?? top.label.replace(/___/g, ' — ').replace(/_/g, ' '),
          isHealthy: entry?.isHealthy ?? top.label.toLowerCase().includes('healthy'),
          confidence: Math.round(top.score * 1000) / 1000,
          status: isUncertain ? 'uncertain' : 'completed',
          imageQualityNote: isUncertain
            ? 'Model confidence is below 55%. Consider retaking a sharp daylight photo of a single leaf or consulting a local expert.'
            : 'Processed successfully via the configured PlantVillage-compatible image classification model.',
          symptoms: entry?.symptoms ?? ['Compare visible lesions carefully with extension service guides.'],
          recommendedActions:
            entry?.recommendedActions ?? [
              'Retake a clear close-up if uncertain and confirm with a local agricultural extension officer.',
            ],
          preventionTips: entry?.preventionTips ?? ['Maintain airflow, balanced nutrition, and base-level watering.'],
          providerName: 'Hugging Face Inference API',
          modelName: hfUrl.split('/').slice(-2).join('/') || 'PlantVillage Classifier',
          disclaimer: CROP_DISEASE_DISCLAIMER,
          isSampleDemo: false,
          createdAt: new Date().toISOString(),
        },
      };
    } catch (err) {
      return {
        ok: false,
        configured: true,
        error: err instanceof Error ? err.message : 'Hugging Face inference request failed.',
      };
    }
  }

  // Adapter B: Server-side Gemini Vision structured screening (`gemini-helium`)
  const ai = getGeminiClient();
  if (!ai || !isGeminiConfigured()) {
    return {
      ok: false,
      configured: false,
      error:
        'No live crop disease inference provider is currently configured on this server. Set GEMINI_API_KEY (or HF_PLANTVILLAGE_MODEL_URL and HF_API_TOKEN) in your server environment. You can also explore Hackathon Demo Mode to inspect the sample reference screening workflow.',
    };
  }

  const classList = DISEASE_DATASET.map((d) => `${d.plantVillageClass} (${d.crop}: ${d.diseaseName})`).join('\n');
  const cleanBase64 = checked.buffer.toString('base64');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are an agricultural crop-leaf visual screening assistant aligned with PlantVillage reference classes. ' +
        'Carefully examine the uploaded image first to determine whether it actually shows a clear crop leaf. ' +
        'If the image is NOT a plant/crop leaf, is severely blurry, too dark, or unsupported, set status to "unsupported" or "uncertain", set confidence low, and advise taking a clearer photo. ' +
        'Never invent pesticide dosages, chemical concentrations, or guaranteed cures. Recommend consulting a local agricultural extension officer for confirmation.',
      input: [
        {
          type: 'image',
          mime_type: req.mimeType,
          data: cleanBase64,
        },
        {
          type: 'text',
          text:
            `Farmer selected crop: ${req.cropType}.\n` +
            `Reference PlantVillage-aligned classes (use one if visually consistent, otherwise provide a concise descriptive class):\n${classList}\n\n` +
            'Screen this image and return structured JSON matching the requested schema.',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['completed', 'uncertain', 'unsupported'],
              description: 'Use unsupported if image is not a plant leaf; uncertain if blurry or ambiguous.',
            },
            predictedClass: { type: 'string', description: 'PlantVillage-style class label or Unknown' },
            diseaseName: { type: 'string', description: 'Short plain-language disease or Healthy Foliage name' },
            isHealthy: { type: 'boolean' },
            confidence: { type: 'number', description: 'Estimated confidence between 0.0 and 1.0' },
            imageQualityNote: { type: 'string', description: 'Brief note on lighting, focus, and leaf visibility' },
            symptoms: {
              type: 'array',
              items: { type: 'string' },
              description: 'Visible leaf symptoms observed in this image',
            },
            recommendedActions: {
              type: 'array',
              items: { type: 'string' },
              description: 'Safe practical non-chemical next steps without invented pesticide dosages',
            },
          },
          required: [
            'status',
            'predictedClass',
            'diseaseName',
            'isHealthy',
            'confidence',
            'imageQualityNote',
            'symptoms',
            'recommendedActions',
          ],
        },
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      throw new Error('The image analysis model returned an empty response.');
    }

    const parsed = JSON.parse(rawText) as {
      status: 'completed' | 'uncertain' | 'unsupported';
      predictedClass: string;
      diseaseName: string;
      isHealthy: boolean;
      confidence: number;
      imageQualityNote: string;
      symptoms: string[];
      recommendedActions: string[];
    };

    const datasetMatch = findDiseaseEntry(parsed.predictedClass, req.cropType) ?? findDiseaseEntry(parsed.diseaseName, req.cropType);
    const boundedConfidence = Math.max(0, Math.min(1, Number(parsed.confidence) || 0));

    return {
      ok: true,
      configured: true,
      result: {
        id: `ana-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        cropType: req.cropType,
        predictedClass: parsed.predictedClass,
        diseaseName: parsed.diseaseName,
        isHealthy: Boolean(parsed.isHealthy),
        confidence: Math.round(boundedConfidence * 1000) / 1000,
        status: boundedConfidence < 0.5 && parsed.status === 'completed' ? 'uncertain' : parsed.status,
        imageQualityNote: parsed.imageQualityNote,
        symptoms: parsed.symptoms?.length ? parsed.symptoms : datasetMatch?.symptoms ?? [],
        recommendedActions: parsed.recommendedActions?.length
          ? parsed.recommendedActions
          : datasetMatch?.recommendedActions ?? ['Consult a local agricultural extension officer for confirmation.'],
        preventionTips: datasetMatch?.preventionTips ?? [
          'Water at the soil base to avoid wet foliage overnight.',
          'Rotate crops across seasons and remove severely affected plant residue.',
        ],
        providerName: 'Gemini Vision (Server-Side)',
        modelName: 'gemini-helium (PlantVillage-aligned screening)',
        disclaimer: CROP_DISEASE_DISCLAIMER,
        isSampleDemo: false,
        createdAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      error:
        err instanceof Error
          ? `Image screening failed: ${err.message}`
          : 'Unable to process the crop image right now. Please try again.',
    };
  }
}
