import React, { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import type {
  ChatMessage,
  CropAnalysisResult,
  CropRecord,
  IrrigationAssessment,
  LanguageCode,
  SystemConfigStatus,
  UserProfile,
  WeatherForecastData,
} from '../../types/index.js';
import type { Translations } from '../../i18n/translations.js';
import { apiRequest } from '../../lib/api.js';
import { Button, Card, Input, formatShortTime } from '../ui/Primitives.js';

interface AssistantPageProps {
  t: Translations;
  token: string | null;
  language: LanguageCode;
  isDemo: boolean;
  configStatus: SystemConfigStatus | null;
  profile: UserProfile;
  activeCrop: CropRecord | null;
  weather: WeatherForecastData | null;
  latestAnalysis: CropAnalysisResult | null;
  latestIrrigation: IrrigationAssessment | null;
  messages: ChatMessage[];
  onMessagesAdded: (userMsg: ChatMessage, botMsg: ChatMessage) => void;
}

const SUGGESTED_QUESTIONS = [
  'Should I water my crops today?',
  'Why are my tomato leaves turning yellow?',
  'What should I do if my soil moisture is low?',
  'How can I reduce unnecessary irrigation?',
  'What does my latest crop analysis mean?',
];

export function AssistantPage({
  t,
  token,
  language,
  isDemo,
  configStatus,
  profile,
  activeCrop,
  weather,
  latestAnalysis,
  latestIrrigation,
  messages,
  onMessagesAdded,
}: AssistantPageProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, loading]);

  const farmContext = {
    cropType: activeCrop?.cropType ?? profile.preferredCrop,
    growthStage: activeCrop?.growthStage ?? 'vegetative',
    locationName: weather?.locationName ?? profile.farmLocation,
    soilMoisture: latestIrrigation?.soilMoisture ?? activeCrop?.latestSoilMoisture ?? null,
    temperatureC: weather?.current.temperatureC ?? null,
    humidityPct: weather?.current.humidityPct ?? null,
    rainfall24hMm: weather?.summary.rainfallNext24hMm ?? null,
    rainProbabilityPct: weather?.summary.maxRainProbability24h ?? null,
    latestDisease: latestAnalysis?.diseaseName ?? null,
    latestDiseaseConfidence: latestAnalysis?.confidence ?? null,
    latestIrrigationDecision: latestIrrigation?.decision ?? null,
    isSampleDemo: isDemo,
  };

  async function sendQuestion(text: string) {
    const clean = text.trim();
    if (!clean || loading) return;
    setError('');
    setInput('');
    setLoading(true);

    const optimisticUser: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: clean,
      providerMode: configStatus?.geminiConfigured ? 'live_ai' : 'fallback_rules',
      createdAt: new Date().toISOString(),
    };

    try {
      const res = await apiRequest<{ message: ChatMessage }>('/api/assistant', {
        method: 'POST',
        token,
        body: JSON.stringify({
          message: clean,
          language,
          history: messages.slice(-10).map((m) => ({ role: m.role, content: m.content })),
          farmContext,
        }),
      });
      onMessagesAdded(optimisticUser, res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorGeneric);
      setInput(clean);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F3A26]">
          {t.assistant.title}
        </h1>
        <p className="mt-1 text-sm text-[#506658]">{t.assistant.subtitle}</p>
        <p className="mt-2 text-xs text-[#3F5949] bg-[#EBF4EE] rounded-lg px-3.5 py-2 inline-block">
          {configStatus?.geminiConfigured ? t.assistant.liveBanner : t.assistant.fallbackBanner}
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-8 flex flex-col h-[560px]">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#0F3A26] text-white'
                      : 'bg-[#F4F7F4] text-[#111F16] border border-[#DCE5DE]'
                  }`}
                >
                  {msg.content}
                </div>
                <p className="mt-1 text-[11px] text-[#64796C] px-1">
                  {msg.role === 'user'
                    ? 'You'
                    : msg.providerMode === 'live_ai'
                    ? `Live AI · ${msg.modelName ?? 'gemini-helium'}`
                    : 'Rule-based fallback'}
                  {' · '}
                  {formatShortTime(msg.createdAt)}
                </p>
              </div>
            ))}
            {loading && (
              <div className="flex items-start">
                <div className="rounded-xl px-4 py-3 text-sm bg-[#F4F7F4] border border-[#DCE5DE] text-[#546A5C]">
                  Thinking with your farm context…
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="p-4 border-t border-[#E5ECE7] bg-white rounded-b-xl">
            {error && <p className="mb-2 text-xs text-[#B91C1C]">{error}</p>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion(input);
              }}
              className="flex items-center gap-2.5"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.assistant.placeholder}
                disabled={loading}
              />
              <Button type="submit" disabled={loading || !input.trim()}>
                <Send className="w-4 h-4" />
                {t.assistant.send}
              </Button>
            </form>
          </div>
        </Card>

        <div className="lg:col-span-4 space-y-5">
          <Card className="p-5">
            <h2 className="font-display text-base font-bold text-[#0F3A26] mb-3">
              {t.assistant.suggestedHeading}
            </h2>
            <div className="space-y-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendQuestion(q)}
                  disabled={loading}
                  className="w-full text-left px-3 py-2.5 text-sm text-[#1F3527] bg-[#F4F7F4] hover:bg-[#E7F0EA] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-base font-bold text-[#0F3A26] mb-3">
              {t.assistant.contextHeading}
            </h2>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B7063]">Crop</dt>
                <dd className="font-medium text-[#111F16]">{farmContext.cropType} ({farmContext.growthStage})</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B7063]">Location</dt>
                <dd className="font-medium text-[#111F16] text-right">{farmContext.locationName}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B7063]">Soil Moisture</dt>
                <dd className="font-mono font-medium text-[#111F16] tabular-nums">
                  {farmContext.soilMoisture !== null ? `${farmContext.soilMoisture}%` : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B7063]">24h Rain</dt>
                <dd className="font-mono font-medium text-[#111F16] tabular-nums">
                  {farmContext.rainfall24hMm !== null ? `${farmContext.rainfall24hMm.toFixed(1)} mm` : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5B7063]">Latest Leaf Check</dt>
                <dd className="font-medium text-[#111F16] text-right">{farmContext.latestDisease ?? 'None'}</dd>
              </div>
            </dl>
            <p className="mt-4 pt-3 border-t border-[#E8EFEA] text-[11px] text-[#5B7063] leading-relaxed">
              The assistant never recommends pesticide dosages or guaranteed yields. Consult your local agricultural officer for serious crop issues.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
