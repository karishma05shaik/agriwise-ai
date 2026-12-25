import React, { useRef, useState } from 'react';
import { Upload, AlertCircle, CheckCircle2, HelpCircle } from 'lucide-react';
import type { CropAnalysisResult, CropRecord, SystemConfigStatus } from '../../types/index.js';
import type { Translations } from '../../i18n/translations.js';
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE_BYTES } from '../../lib/validations/schemas.js';
import { SUPPORTED_CROPS } from '../../lib/crop-disease/dataset.js';
import { analyzeLeafLocally, type LocalLeafMetrics } from '../../lib/crop-disease/local-vision.js';
import { APP_ASSETS } from '../../lib/assets.js';
import { apiRequest } from '../../lib/api.js';
import { Button, Card, EmptyState, FieldLabel, SafeImage, Select, formatShortDate } from '../ui/Primitives.js';

interface CropDoctorPageProps {
  t: Translations;
  token: string | null;
  isDemo: boolean;
  configStatus: SystemConfigStatus | null;
  crops: CropRecord[];
  analyses: CropAnalysisResult[];
  onAnalysisAdded: (result: CropAnalysisResult) => void;
}

export function CropDoctorPage({
  t,
  token,
  isDemo,
  configStatus,
  crops,
  analyses,
  onAnalysisAdded,
}: CropDoctorPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedCropType, setSelectedCropType] = useState<string>(crops[0]?.cropType ?? 'Tomato');
  const [selectedCropId, setSelectedCropId] = useState<string>(crops[0]?.id ?? '');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [fileMime, setFileMime] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeResult, setActiveResult] = useState<CropAnalysisResult | null>(analyses[0] ?? null);
  const [activeMetrics, setActiveMetrics] = useState<LocalLeafMetrics | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
      setError('Unsupported file format. Please upload a JPEG, PNG, or WebP leaf photograph.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setError('File is too large. Please upload an image smaller than 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setPreviewUrl(dataUrl);
      setFileBase64(dataUrl);
      setFileMime(file.type as 'image/jpeg' | 'image/png' | 'image/webp');
    };
    reader.readAsDataURL(file);
  }

  async function loadSampleImage(kind: 'blight' | 'healthy') {
    setError('');
    const assetUrl = kind === 'blight' ? APP_ASSETS.sampleTomatoBlight : APP_ASSETS.sampleTomatoHealthy;
    setPreviewUrl(assetUrl);
    setSelectedCropType('Tomato');
    try {
      const resp = await fetch(assetUrl);
      const blob = await resp.blob();
      const reader = new FileReader();
      reader.onload = () => {
        setFileBase64(String(reader.result || ''));
        setFileMime(blob.type === 'image/png' || blob.type === 'image/webp' ? blob.type : 'image/jpeg');
      };
      reader.readAsDataURL(blob);
    } catch {
      setFileBase64(null);
    }
  }

  async function handleAnalyze() {
    setError('');
    if (!previewUrl) {
      setError('Please upload a leaf image or select a sample leaf image first.');
      return;
    }

    const hasLiveModel = Boolean(configStatus?.geminiConfigured || configStatus?.huggingFaceConfigured);
    setLoading(true);

    try {
      // Priority 1 & 2: Use configured server-side cloud AI model (Hugging Face or Gemini Vision)
      if (hasLiveModel && fileBase64) {
        const res = await apiRequest<{ analysis: CropAnalysisResult }>('/api/crop-analysis', {
          method: 'POST',
          token,
          body: JSON.stringify({
            cropId: selectedCropId || null,
            cropType: selectedCropType,
            imageBase64: fileBase64,
            mimeType: fileMime,
          }),
        });
        setActiveResult(res.analysis);
        setActiveMetrics(null);
        onAnalysisAdded(res.analysis);
        return;
      }

      // Priority 3: Real on-device computer-vision leaf analyzer (Canvas HSV / Excess-Green)
      const local = await analyzeLeafLocally(fileBase64 || previewUrl, selectedCropType, selectedCropId || null);
      const { localMetrics, ...resultRecord } = local;

      let savedRecord: CropAnalysisResult = resultRecord;
      if (token && !isDemo) {
        try {
          const saved = await apiRequest<{ analysis: CropAnalysisResult }>('/api/crop-analysis/save', {
            method: 'POST',
            token,
            body: JSON.stringify({ analysis: resultRecord }),
          });
          savedRecord = { ...saved.analysis, imageUrl: resultRecord.imageUrl };
        } catch {
          // Keep local result visible even if saving history fails transiently
        }
      }

      setActiveResult(savedRecord);
      setActiveMetrics(localMetrics);
      onAnalysisAdded(savedRecord);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorGeneric);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F3A26]">
            {t.cropDoctor.title}
          </h1>
          <p className="mt-1 text-sm text-[#506658]">{t.cropDoctor.subtitle}</p>
        </div>
        <div className="text-xs text-[#546A5C] sm:text-right">
          <p>
            Engine:{' '}
            <span className="font-medium text-[#111F16]">
              {configStatus?.diseaseModelLabel ?? 'On-Device Visual Leaf Analyzer (HSV/ExG)'}
            </span>
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Upload column */}
        <Card className="lg:col-span-5 p-6 space-y-5">
          <div>
            <FieldLabel htmlFor="crop-type-select">{t.cropDoctor.cropTypeLabel}</FieldLabel>
            <Select
              id="crop-type-select"
              value={selectedCropType}
              onChange={(e) => setSelectedCropType(e.target.value)}
            >
              {SUPPORTED_CROPS.map((crop) => (
                <option key={crop} value={crop}>
                  {crop}
                </option>
              ))}
            </Select>
          </div>

          {crops.length > 0 && (
            <div>
              <FieldLabel htmlFor="plot-link-select" hint={t.common.optional}>
                Link to Farm Plot
              </FieldLabel>
              <Select
                id="plot-link-select"
                value={selectedCropId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedCropId(id);
                  const found = crops.find((c) => c.id === id);
                  if (found) setSelectedCropType(found.cropType);
                }}
              >
                <option value="">None</option>
                {crops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.cropType})
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div>
            <FieldLabel>{t.cropDoctor.uploadTitle}</FieldLabel>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded-xl border border-dashed border-[#B7C9BC] bg-[#F8FAF8] hover:bg-[#EEF4EF] transition-colors p-4 text-center cursor-pointer overflow-hidden"
            >
              {previewUrl ? (
                <SafeImage
                  src={previewUrl}
                  alt="Preview of uploaded crop leaf"
                  className="w-full h-56 object-cover rounded-lg"
                  fallbackTitle="Leaf preview"
                />
              ) : (
                <div className="py-10">
                  <Upload className="w-6 h-6 text-[#147A4C] mx-auto mb-2" />
                  <p className="text-sm font-medium text-[#1A3023]">{t.cropDoctor.uploadTitle}</p>
                  <p className="mt-1 text-xs text-[#5B7063]">{t.cropDoctor.uploadHint}</p>
                </div>
              )}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => loadSampleImage('blight')}
              className="w-full"
            >
              {t.cropDoctor.loadSampleBlight}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => loadSampleImage('healthy')}
              className="w-full"
            >
              {t.cropDoctor.loadSampleHealthy}
            </Button>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3.5 py-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>{error}</p>
            </div>
          )}

          <Button onClick={handleAnalyze} disabled={loading || !previewUrl} size="lg" className="w-full">
            {loading ? t.common.loading : t.cropDoctor.analyzeButton}
          </Button>
        </Card>

        {/* Results column */}
        <Card className="lg:col-span-7 p-6">
          <h2 className="font-display text-xl font-bold text-[#0F3A26] pb-4 border-b border-[#E5ECE7]">
            {t.cropDoctor.resultsHeading}
          </h2>

          {activeResult ? (
            <div className="mt-5 space-y-5">
              <div className="grid sm:grid-cols-12 gap-5 items-start">
                <div className="sm:col-span-5">
                  <SafeImage
                    src={activeResult.imageUrl}
                    alt={`${activeResult.cropType} leaf analysis`}
                    className="w-full h-44 object-cover rounded-lg bg-[#EBF4EE]"
                    fallbackTitle={activeResult.cropType}
                  />
                </div>
                <div className="sm:col-span-7 space-y-2.5">
                  <div className="flex items-center gap-2">
                    {activeResult.status === 'unsupported' || activeResult.status === 'error' ? (
                      <AlertCircle className="w-5 h-5 text-[#B91C1C]" />
                    ) : activeResult.status === 'uncertain' ? (
                      <HelpCircle className="w-5 h-5 text-[#B45309]" />
                    ) : activeResult.isHealthy ? (
                      <CheckCircle2 className="w-5 h-5 text-[#147A4C]" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-[#B45309]" />
                    )}
                    <h3 className="font-display text-xl font-bold text-[#111F16]">
                      {activeResult.diseaseName}
                    </h3>
                  </div>

                  <p className="text-xs text-[#546A5C]">
                    {activeResult.cropType} · <span className="font-mono">{activeResult.predictedClass}</span>
                    {activeResult.isSampleDemo ? ' · Demo Sample' : ''}
                  </p>

                  {activeResult.confidence !== null && (
                    <div className="pt-1">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-[#4D6356]">{t.common.confidence}</span>
                        <span className="font-mono font-semibold text-[#0F3A26] tabular-nums">
                          {Math.round(activeResult.confidence * 100)}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E3ECE6] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            activeResult.isHealthy
                              ? 'bg-[#147A4C]'
                              : activeResult.status === 'unsupported'
                              ? 'bg-[#DC2626]'
                              : activeResult.confidence < 0.55
                              ? 'bg-[#D97706]'
                              : 'bg-[#B45309]'
                          }`}
                          style={{ width: `${Math.round(activeResult.confidence * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-[#4C6255] leading-relaxed">
                    {activeResult.imageQualityNote}
                  </p>
                  <p className="text-[11px] text-[#667B6E]">
                    Provider: {activeResult.providerName} · {activeResult.modelName}
                  </p>
                </div>
              </div>

              {activeMetrics && (
                <dl className="grid grid-cols-2 sm:grid-cols-5 gap-3 py-3.5 border-y border-[#E5ECE7] text-xs">
                  <div>
                    <dt className="text-[#5E7466]">Healthy Green</dt>
                    <dd className="mt-0.5 font-mono text-sm font-semibold text-[#147A4C] tabular-nums">
                      {activeMetrics.healthyGreenPct}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5E7466]">Yellowing</dt>
                    <dd className="mt-0.5 font-mono text-sm font-semibold text-[#B45309] tabular-nums">
                      {activeMetrics.yellowingPct}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5E7466]">Brown / Lesion</dt>
                    <dd className="mt-0.5 font-mono text-sm font-semibold text-[#9A3412] tabular-nums">
                      {activeMetrics.brownLesionPct}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5E7466]">Spot Clusters</dt>
                    <dd className="mt-0.5 font-mono text-sm font-semibold text-[#111F16] tabular-nums">
                      {activeMetrics.lesionClusters}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5E7466]">Clarity</dt>
                    <dd className="mt-0.5 font-mono text-sm font-semibold text-[#111F16] tabular-nums">
                      {activeMetrics.sharpnessScore}/100
                    </dd>
                  </div>
                </dl>
              )}

              <div className="grid sm:grid-cols-2 gap-5 pt-2 border-t border-[#E5ECE7]">
                <div>
                  <h4 className="text-sm font-semibold text-[#0F3A26] mb-2">
                    {t.cropDoctor.symptomsHeading}
                  </h4>
                  <ul className="space-y-1.5 text-sm text-[#2D4235] list-disc pl-4">
                    {activeResult.symptoms.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[#0F3A26] mb-2">
                    {t.cropDoctor.actionsHeading}
                  </h4>
                  <ul className="space-y-1.5 text-sm text-[#2D4235] list-disc pl-4">
                    {activeResult.recommendedActions.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {activeResult.preventionTips.length > 0 && (
                <div className="pt-4 border-t border-[#E5ECE7]">
                  <h4 className="text-sm font-semibold text-[#0F3A26] mb-2">
                    {t.cropDoctor.preventionHeading}
                  </h4>
                  <ul className="space-y-1 text-sm text-[#3F5648] list-disc pl-4">
                    {activeResult.preventionTips.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-xs text-[#5A7062] bg-[#F4F7F4] rounded-lg px-4 py-3 leading-relaxed">
                {activeResult.disclaimer}
              </p>
            </div>
          ) : (
            <EmptyState
              title="No leaf analysis selected"
              description="Upload a clear daylight photograph of a crop leaf on the left to analyze foliage health, yellowing, and lesion patterns."
            />
          )}
        </Card>
      </div>

      {/* Previous Screenings Table */}
      <Card className="p-6">
        <h2 className="font-display text-lg font-bold text-[#0F3A26] mb-4">
          {t.cropDoctor.recentHeading}
        </h2>
        {analyses.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#DCE5DE] text-left text-xs font-medium text-[#5A7062]">
                  <th className="pb-2.5 pr-4">Date</th>
                  <th className="pb-2.5 pr-4">Crop</th>
                  <th className="pb-2.5 pr-4">Result</th>
                  <th className="pb-2.5 pr-4 text-right">Confidence</th>
                  <th className="pb-2.5 pr-4">Source</th>
                  <th className="pb-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EE]">
                {analyses.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F7FAF7]">
                    <td className="py-3 pr-4 text-[#4B6153] whitespace-nowrap">{formatShortDate(row.createdAt)}</td>
                    <td className="py-3 pr-4 font-medium text-[#111F16]">{row.cropType}</td>
                    <td className="py-3 pr-4 text-[#111F16]">{row.diseaseName}</td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#0F3A26]">
                      {row.confidence !== null ? `${Math.round(row.confidence * 100)}%` : '—'}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#5B7063]">
                      {row.isSampleDemo ? 'Demo Sample' : row.providerName}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveResult(row);
                          setActiveMetrics(null);
                        }}
                        className="text-xs font-medium text-[#147A4C] hover:underline cursor-pointer"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-[#546A5C] py-4">{t.common.noDataYet}</p>
        )}
      </Card>
    </div>
  );
}
