import React, { useState } from 'react';
import { SlidersHorizontal, CloudRain, Droplets } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import type {
  CropRecord,
  GrowthStage,
  IrrigationAssessment,
  SoilType,
  UserProfile,
  WeatherForecastData,
} from '../../types/index.js';
import type { Translations } from '../../i18n/translations.js';
import { SUPPORTED_CROPS } from '../../lib/crop-disease/dataset.js';
import { CROP_IRRIGATION_RULES, evaluateIrrigation } from '../../lib/irrigation/engine.js';
import { apiRequest } from '../../lib/api.js';
import {
  Button,
  Card,
  FieldLabel,
  Input,
  Select,
  decisionLabel,
  formatShortDate,
} from '../ui/Primitives.js';

interface IrrigationPageProps {
  t: Translations;
  token: string | null;
  isDemo: boolean;
  profile: UserProfile;
  crops: CropRecord[];
  weather: WeatherForecastData | null;
  irrigations: IrrigationAssessment[];
  onAssessmentAdded: (assessment: IrrigationAssessment) => void;
}

export function IrrigationPage({
  t,
  token,
  isDemo,
  profile,
  crops,
  weather,
  irrigations,
  onAssessmentAdded,
}: IrrigationPageProps) {
  const defaultCrop = crops[0];
  const [cropId, setCropId] = useState<string>(defaultCrop?.id ?? '');
  const [cropType, setCropType] = useState<string>(defaultCrop?.cropType ?? profile.preferredCrop ?? 'Tomato');
  const [locationName, setLocationName] = useState<string>(weather?.locationName ?? profile.farmLocation);
  const [soilMoisture, setSoilMoisture] = useState<number>(defaultCrop?.latestSoilMoisture ?? 28);
  const [growthStage, setGrowthStage] = useState<GrowthStage>(defaultCrop?.growthStage ?? 'flowering');
  const [soilType, setSoilType] = useState<SoilType>(defaultCrop?.soilType ?? 'loamy');
  const [hoursSince, setHoursSince] = useState<string>('');
  const [fetchLiveWeather, setFetchLiveWeather] = useState<boolean>(!isDemo);
  const [manualRain24, setManualRain24] = useState<string>(
    weather ? String(weather.summary.rainfallNext24hMm) : '0.2'
  );
  const [manualRainProb, setManualRainProb] = useState<string>(
    weather ? String(weather.summary.maxRainProbability24h) : '12'
  );
  const [showThresholds, setShowThresholds] = useState(false);
  const baseRule = CROP_IRRIGATION_RULES[cropType] ?? CROP_IRRIGATION_RULES.Tomato;
  const [customDry, setCustomDry] = useState<string>('');
  const [customRainSkip, setCustomRainSkip] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeResult, setActiveResult] = useState<IrrigationAssessment | null>(irrigations[0] ?? null);

  function applyScenario(kind: 'dry' | 'rain') {
    setError('');
    setCropType('Tomato');
    setGrowthStage('flowering');
    setSoilType('loamy');
    setSoilMoisture(28);
    setHoursSince('');
    setFetchLiveWeather(false);
    const rain24 = kind === 'rain' ? 18.4 : 0.2;
    const rain48 = kind === 'rain' ? 26.8 : 1.0;
    const prob = kind === 'rain' ? 88 : 12;
    setManualRain24(String(rain24));
    setManualRainProb(String(prob));
    const assessment = evaluateIrrigation(
      {
        cropId: cropId || null,
        cropType: 'Tomato',
        locationName: 'Guntur, Andhra Pradesh (Scenario Test)',
        soilMoisture: 28,
        growthStage: 'flowering',
        soilType: 'loamy',
        temperatureC: kind === 'rain' ? 25.4 : 33.8,
        humidityPct: kind === 'rain' ? 81 : 42,
        rainfall24hMm: rain24,
        rainfall48hMm: rain48,
        rainProbabilityPct: prob,
        dataSourceLabel: 'simulated_demo',
      },
      { isSampleDemo: true }
    );
    setActiveResult(assessment);
  }

  async function handleEvaluate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        cropId: cropId || null,
        cropType,
        locationName: locationName.trim() || profile.farmLocation,
        latitude: weather?.latitude ?? profile.latitude,
        longitude: weather?.longitude ?? profile.longitude,
        soilMoisture: Number(soilMoisture),
        growthStage,
        soilType,
        hoursSinceLastIrrigation: hoursSince.trim() ? Number(hoursSince) : null,
        rainfall24hMm: manualRain24.trim() ? Number(manualRain24) : null,
        rainfall48hMm: weather?.summary.rainfallNext48hMm ?? (manualRain24.trim() ? Number(manualRain24) * 1.3 : null),
        rainProbabilityPct: manualRainProb.trim() ? Number(manualRainProb) : null,
        temperatureC: weather?.current.temperatureC ?? null,
        humidityPct: weather?.current.humidityPct ?? null,
        customDryThreshold: customDry.trim() ? Number(customDry) : null,
        customRainSkipMm: customRainSkip.trim() ? Number(customRainSkip) : null,
        fetchLiveWeather,
        dataSourceLabel: isDemo && !fetchLiveWeather ? 'simulated_demo' : fetchLiveWeather ? 'live_weather' : 'manual_input',
      };

      const res = await apiRequest<{ assessment: IrrigationAssessment }>('/api/irrigation', {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      });
      setActiveResult(res.assessment);
      onAssessmentAdded(res.assessment);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorGeneric);
    } finally {
      setLoading(false);
    }
  }

  const chartData = [...irrigations]
    .slice(0, 8)
    .reverse()
    .map((item) => ({
      date: new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      moisture: item.soilMoisture,
      rain: item.rainfall24hMm ?? 0,
      waterMm: item.estimatedWaterMm ?? 0,
    }));

  const meta = activeResult ? decisionLabel(activeResult.decision) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F3A26]">
            {t.irrigation.title}
          </h1>
          <p className="mt-1 text-sm text-[#506658]">{t.irrigation.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => applyScenario('dry')}>
            <Droplets className="w-3.5 h-3.5 text-[#B45309]" />
            Test Scenario A (Dry)
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => applyScenario('rain')}>
            <CloudRain className="w-3.5 h-3.5 text-[#147A4C]" />
            Test Scenario B (Rain)
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Form column */}
        <Card className="lg:col-span-6 p-6">
          <form onSubmit={handleEvaluate} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="irr-crop">Crop Type</FieldLabel>
                <Select
                  id="irr-crop"
                  value={cropType}
                  onChange={(e) => setCropType(e.target.value)}
                >
                  {SUPPORTED_CROPS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="irr-stage">Growth Stage</FieldLabel>
                <Select
                  id="irr-stage"
                  value={growthStage}
                  onChange={(e) => setGrowthStage(e.target.value as GrowthStage)}
                >
                  <option value="seedling">Seedling</option>
                  <option value="vegetative">Vegetative</option>
                  <option value="flowering">Flowering</option>
                  <option value="fruiting">Fruiting / Grain Fill</option>
                  <option value="maturity">Maturity</option>
                </Select>
              </div>
            </div>

            {crops.length > 0 && (
              <div>
                <FieldLabel htmlFor="irr-plot" hint={t.common.optional}>
                  Linked Plot
                </FieldLabel>
                <Select
                  id="irr-plot"
                  value={cropId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setCropId(id);
                    const found = crops.find((c) => c.id === id);
                    if (found) {
                      setCropType(found.cropType);
                      setGrowthStage(found.growthStage);
                      setSoilType(found.soilType);
                      if (found.latestSoilMoisture !== null) setSoilMoisture(found.latestSoilMoisture);
                    }
                  }}
                >
                  <option value="">Custom entry</option>
                  {crops.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.cropType})
                    </option>
                  ))}
                </Select>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="irr-moisture" className="text-sm font-medium text-[#1D3225]">
                  {t.irrigation.soilMoistureLabel}
                </label>
                <span className="font-mono text-sm font-semibold text-[#0F3A26] tabular-nums">
                  {soilMoisture}%
                </span>
              </div>
              <input
                id="irr-moisture"
                type="range"
                min={0}
                max={100}
                value={soilMoisture}
                onChange={(e) => setSoilMoisture(Number(e.target.value))}
                className="w-full accent-[#147A4C] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-[#64796C] mt-0.5 tabular-nums">
                <span>0% Very dry</span>
                <span>50% Moderate</span>
                <span>100% Saturated</span>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="irr-soil">{t.irrigation.soilTypeLabel}</FieldLabel>
                <Select
                  id="irr-soil"
                  value={soilType}
                  onChange={(e) => setSoilType(e.target.value as SoilType)}
                >
                  <option value="loamy">Loamy</option>
                  <option value="sandy">Sandy</option>
                  <option value="clay">Clay</option>
                  <option value="silt">Silt</option>
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="irr-hours" hint={t.common.optional}>
                  {t.irrigation.hoursSinceLabel}
                </FieldLabel>
                <Input
                  id="irr-hours"
                  type="number"
                  min={0}
                  max={720}
                  value={hoursSince}
                  onChange={(e) => setHoursSince(e.target.value)}
                  placeholder="e.g., 36"
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="irr-location">Farm Location</FieldLabel>
              <Input
                id="irr-location"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="Town or district"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-[#243B2D] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={fetchLiveWeather}
                onChange={(e) => setFetchLiveWeather(e.target.checked)}
                className="rounded accent-[#147A4C] w-4 h-4"
              />
              <span>{t.irrigation.liveWeatherToggle}</span>
            </label>

            {!fetchLiveWeather && (
              <div className="grid sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <FieldLabel htmlFor="irr-rain24">Forecast Rain Next 24h (mm)</FieldLabel>
                  <Input
                    id="irr-rain24"
                    type="number"
                    step="0.1"
                    min={0}
                    max={500}
                    value={manualRain24}
                    onChange={(e) => setManualRain24(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="irr-rainprob">Rain Probability (%)</FieldLabel>
                  <Input
                    id="irr-rainprob"
                    type="number"
                    min={0}
                    max={100}
                    value={manualRainProb}
                    onChange={(e) => setManualRainProb(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-[#E5ECE7]">
              <button
                type="button"
                onClick={() => setShowThresholds((prev) => !prev)}
                className="flex items-center gap-2 text-xs font-medium text-[#147A4C] hover:underline cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {t.irrigation.customRulesHeading} (Defaults: dry {baseRule.dryThreshold}%, rain skip {baseRule.rainPostponeMm} mm)
              </button>
              {showThresholds && (
                <div className="grid sm:grid-cols-2 gap-4 mt-3">
                  <div>
                    <FieldLabel htmlFor="custom-dry">Dry Threshold (%)</FieldLabel>
                    <Input
                      id="custom-dry"
                      type="number"
                      min={15}
                      max={85}
                      placeholder={String(baseRule.dryThreshold)}
                      value={customDry}
                      onChange={(e) => setCustomDry(e.target.value)}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="custom-rain">Rain Postpone Threshold (mm)</FieldLabel>
                    <Input
                      id="custom-rain"
                      type="number"
                      min={1}
                      max={100}
                      placeholder={String(baseRule.rainPostponeMm)}
                      value={customRainSkip}
                      onChange={(e) => setCustomRainSkip(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            {error && (
              <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3.5 py-2.5">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? t.common.loading : t.irrigation.calculateButton}
            </Button>
          </form>
        </Card>

        {/* Explainable Result column */}
        <Card className="lg:col-span-6 p-6 space-y-5">
          <div className="pb-4 border-b border-[#E5ECE7] flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#0F3A26]">
              {t.irrigation.resultHeading}
            </h2>
            {activeResult && (
              <span className="text-xs text-[#546A5C]">
                {activeResult.dataSourceLabel === 'live_weather'
                  ? t.common.liveWeather
                  : activeResult.dataSourceLabel === 'simulated_demo'
                  ? t.common.simulatedData
                  : t.common.manualInput}
              </span>
            )}
          </div>

          {activeResult && meta ? (
            <div className="space-y-4">
              <div>
                <p className={`font-display text-2xl font-bold ${meta.colorClass}`}>{meta.text}</p>
                <p className="mt-1.5 text-sm text-[#243B2D] leading-relaxed">{activeResult.reason}</p>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-[#E5ECE7] text-sm">
                <div>
                  <dt className="text-xs text-[#586E60]">{t.irrigation.soilStatusLabel}</dt>
                  <dd className="mt-0.5 font-semibold text-[#111F16]">{activeResult.soilStatus}</dd>
                  <dd className="text-xs font-mono text-[#5B7063] tabular-nums">{activeResult.soilMoisture}%</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#586E60]">{t.irrigation.nextCheckLabel}</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#111F16] tabular-nums">
                    {activeResult.nextAssessmentHours}h
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#586E60]">{t.irrigation.estWaterLabel}</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#111F16] tabular-nums">
                    {activeResult.estimatedWaterMm !== null ? `${activeResult.estimatedWaterMm} mm` : '—'}
                  </dd>
                </div>
              </dl>

              <div>
                <h3 className="text-xs font-semibold text-[#0F3A26] mb-1">
                  {t.irrigation.rainfallLabel}
                </h3>
                <p className="text-sm text-[#2F4638] leading-relaxed">
                  {activeResult.rainfallConsideration}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#0F3A26] mb-1">Suggested Next Action</h3>
                <p className="text-sm text-[#111F16] leading-relaxed font-medium">
                  {activeResult.suggestedAction}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#0F3A26] mb-1.5">Rules Applied</h3>
                <ul className="space-y-1 text-xs text-[#4D6356] list-disc pl-4">
                  {activeResult.rulesApplied.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>

              <p className="text-xs text-[#5B7063] bg-[#F4F7F4] rounded-lg px-3.5 py-2.5 leading-relaxed">
                {activeResult.estimateNote}
              </p>
            </div>
          ) : (
            <p className="text-sm text-[#546A5C] py-8">
              Submit your soil moisture and crop details on the left, or click Test Scenario A / B above to see how rainfall changes the irrigation decision.
            </p>
          )}
        </Card>
      </div>

      {/* Charts + History */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 p-6">
          <h2 className="font-display text-lg font-bold text-[#0F3A26] mb-4">
            Moisture vs 24h Rain Forecast
          </h2>
          {chartData.length > 0 ? (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4ECE6" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#546A5C' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#546A5C' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DCE5DE',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="moisture" name="Soil Moisture (%)" fill="#147A4C" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="rain" name="24h Rain (mm)" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-[#546A5C] py-8">{t.common.noDataYet}</p>
          )}
        </Card>

        <Card className="lg:col-span-7 p-6">
          <h2 className="font-display text-lg font-bold text-[#0F3A26] mb-4">
            {t.irrigation.historyHeading}
          </h2>
          {irrigations.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#DCE5DE] text-left text-xs font-medium text-[#5A7062]">
                    <th className="pb-2.5 pr-3">Date</th>
                    <th className="pb-2.5 pr-3">Crop</th>
                    <th className="pb-2.5 pr-3 text-right">Moisture</th>
                    <th className="pb-2.5 pr-3 text-right">24h Rain</th>
                    <th className="pb-2.5">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2EE]">
                  {irrigations.slice(0, 10).map((row) => {
                    const rm = decisionLabel(row.decision);
                    return (
                      <tr
                        key={row.id}
                        onClick={() => setActiveResult(row)}
                        className="hover:bg-[#F7FAF7] cursor-pointer"
                      >
                        <td className="py-2.5 pr-3 text-[#4B6153] whitespace-nowrap">{formatShortDate(row.createdAt)}</td>
                        <td className="py-2.5 pr-3 font-medium text-[#111F16]">{row.cropType}</td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{row.soilMoisture}%</td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                          {row.rainfall24hMm !== null ? `${row.rainfall24hMm} mm` : '—'}
                        </td>
                        <td className={`py-2.5 text-xs font-semibold whitespace-nowrap ${rm.colorClass}`}>
                          {rm.text}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-[#546A5C] py-8">{t.common.noDataYet}</p>
          )}
        </Card>
      </div>
    </div>
  );
}
