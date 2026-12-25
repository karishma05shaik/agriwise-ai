import React from 'react';
import {
  ScanLine,
  Droplets,
  CloudSun,
  MessageSquare,
  RefreshCw,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type {
  ActionPlan,
  CropAnalysisResult,
  CropRecord,
  IrrigationAssessment,
  NotificationItem,
  PageId,
  UserProfile,
  WeatherForecastData,
} from '../../types/index.js';
import type { Translations } from '../../i18n/translations.js';
import { APP_ASSETS } from '../../lib/assets.js';
import {
  Button,
  Card,
  EmptyState,
  SafeImage,
  decisionLabel,
  formatShortDate,
  priorityLabel,
} from '../ui/Primitives.js';

interface DashboardPageProps {
  t: Translations;
  profile: UserProfile;
  crops: CropRecord[];
  analyses: CropAnalysisResult[];
  irrigations: IrrigationAssessment[];
  actionPlans: ActionPlan[];
  notifications: NotificationItem[];
  weather: WeatherForecastData | null;
  weatherLoading: boolean;
  onRefreshWeather: () => void;
  onGenerateActionPlan: () => void;
  planLoading: boolean;
  onNavigate: (page: PageId) => void;
}

export function DashboardPage({
  t,
  profile,
  crops,
  analyses,
  irrigations,
  actionPlans,
  notifications,
  weather,
  weatherLoading,
  onRefreshWeather,
  onGenerateActionPlan,
  planLoading,
  onNavigate,
}: DashboardPageProps) {
  const activeCrop = crops[0] ?? null;
  const latestAnalysis = analyses[0] ?? null;
  const latestIrrigation = irrigations[0] ?? null;
  const latestPlan = actionPlans[0] ?? null;
  const unreadAlerts = notifications.filter((n) => !n.isRead).slice(0, 4);

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const moistureChartData = [...irrigations]
    .slice(0, 8)
    .reverse()
    .map((item) => ({
      date: new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      moisture: item.soilMoisture,
      rain: item.rainfall24hMm ?? 0,
    }));

  const irrMeta = latestIrrigation ? decisionLabel(latestIrrigation.decision) : null;

  return (
    <div className="space-y-6">
      {/* Welcome Banner with aerial farm image */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0F3A26] text-white min-h-[168px] flex items-end">
        <SafeImage
          src={APP_ASSETS.farmAerialBanner}
          alt="Aerial view of emerald farm plots bordered by irrigation channels"
          className="absolute inset-0 w-full h-full object-cover"
          fallbackTitle=""
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#092416]/92 via-[#0F3A26]/78 to-[#0F3A26]/35"
          aria-hidden="true"
        />
        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#B7E4C7]">
              {todayFormatted} · {profile.farmLocation} · NAYASA HackFest ’26
              {profile.isDemo ? ` · ${t.common.simulatedData}` : ''}
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {t.dashboard.greeting}, {profile.fullName.split(' ')[0]}
            </h1>
            <p className="mt-1 text-sm text-white/85 max-w-xl">
              {latestPlan
                ? latestPlan.summary
                : 'Combine your crop health check, soil moisture, and live weather forecast into a daily action plan.'}
            </p>
          </div>
          <Button
            onClick={onGenerateActionPlan}
            disabled={planLoading}
            className="bg-white !text-[#0F3A26] hover:!bg-[#EBF4EE] shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${planLoading ? 'animate-spin' : ''}`} />
            {planLoading ? t.common.loading : t.common.generatePlan}
          </Button>
        </div>
      </section>

      {/* Primary KPI Overview Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <p className="text-xs font-medium text-[#546A5C]">{t.dashboard.soilMoisture}</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F3A26] tabular-nums">
            {latestIrrigation
              ? `${latestIrrigation.soilMoisture}%`
              : activeCrop?.latestSoilMoisture !== null && activeCrop?.latestSoilMoisture !== undefined
              ? `${activeCrop.latestSoilMoisture}%`
              : '—'}
          </p>
          <p className="mt-1 text-xs text-[#5B7063]">
            {latestIrrigation ? latestIrrigation.soilStatus : 'No reading yet'}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-[#546A5C]">{t.dashboard.rain24h}</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F3A26] tabular-nums">
            {weather ? `${weather.summary.rainfallNext24hMm.toFixed(1)} mm` : '—'}
          </p>
          <p className="mt-1 text-xs text-[#5B7063]">
            {weather
              ? `${weather.summary.maxRainProbability24h}% chance · ${weather.source === 'simulated_demo' ? 'Demo' : 'Open-Meteo'}`
              : weatherLoading
              ? t.common.loading
              : 'Forecast unavailable'}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-[#546A5C]">{t.dashboard.irrigationStatus}</p>
          <p className={`mt-2 text-lg font-semibold leading-snug ${irrMeta ? irrMeta.colorClass : 'text-[#546A5C]'}`}>
            {irrMeta ? irrMeta.text : 'Assess today'}
          </p>
          <p className="mt-1 text-xs text-[#5B7063]">
            {activeCrop ? `${activeCrop.cropType} · ${activeCrop.growthStage}` : profile.preferredCrop}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-[#546A5C]">{t.dashboard.latestHealth}</p>
          <p className="mt-2 text-lg font-semibold text-[#0F3A26] truncate">
            {latestAnalysis ? latestAnalysis.diseaseName : 'Not screened'}
          </p>
          <p className="mt-1 text-xs text-[#5B7063] tabular-nums">
            {latestAnalysis && latestAnalysis.confidence !== null
              ? `${Math.round(latestAnalysis.confidence * 100)}% confidence${latestAnalysis.isSampleDemo ? ' · Demo' : ''}`
              : 'Upload leaf photo'}
          </p>
        </Card>
      </section>

      {/* Main Split: Unified Action Plan (left 8 cols) + Quick Actions & Weather (right 4 cols) */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-8 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E5ECE7]">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F3A26]">
                {t.dashboard.actionPlanHeading}
              </h2>
              <p className="mt-1 text-xs text-[#586E60]">
                {latestPlan
                  ? `${latestPlan.cropType} · ${latestPlan.growthStage} stage · ${formatShortDate(latestPlan.createdAt)}${latestPlan.isSampleDemo ? ' · Demo Scenario' : ''}`
                  : 'Unified Farming Decision Engine'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-[#147A4C] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              View plan history
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {latestPlan ? (
            <div className="mt-4">
              <ol className="divide-y divide-[#EDF2EE]">
                {latestPlan.actions.map((item, idx) => {
                  const pMeta = priorityLabel(item.priority);
                  return (
                    <li key={item.id} className="py-4 flex gap-4">
                      <span className="font-mono text-sm font-semibold text-[#147A4C] tabular-nums w-6 shrink-0 pt-0.5">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <h3 className="text-sm font-semibold text-[#111F16]">{item.title}</h3>
                          <span className="text-xs text-[#98ABA0]" aria-hidden="true">·</span>
                          <span className={`text-xs font-medium ${pMeta.colorClass}`}>{pMeta.text}</span>
                          <span className="text-xs text-[#98ABA0]" aria-hidden="true">·</span>
                          <span className="text-xs text-[#5B7063] capitalize">{item.basis}</span>
                        </div>
                        <p className="mt-1 text-sm text-[#2E4437] leading-relaxed">{item.action}</p>
                        <p className="mt-1 text-xs text-[#5B7063] leading-relaxed">Why: {item.rationale}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              {/* Transparent provenance summary */}
              <div className="mt-4 pt-4 border-t border-[#E5ECE7] grid sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-semibold text-[#1F3527] mb-1.5">{t.dashboard.inputsUsed}</p>
                  <ul className="space-y-1 text-[#4E6456]">
                    {latestPlan.inputsUsed.map((inp) => (
                      <li key={inp.label}>
                        <span className="font-medium text-[#1D3225]">{inp.label}:</span> {inp.value}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#1F3527] mb-1.5">{t.dashboard.missingInputs}</p>
                  {latestPlan.missingInputs.length > 0 ? (
                    <ul className="space-y-1 text-[#854D0E]">
                      {latestPlan.missingInputs.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[#147A4C]">All primary inputs (crop, soil moisture, weather, leaf analysis) were included.</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <EmptyState
              title="No action plan generated yet"
              description="Add a crop plot or enter soil moisture in Smart Irrigation, then generate your daily unified plan."
              action={
                <Button onClick={onGenerateActionPlan} disabled={planLoading}>
                  {t.common.generatePlan}
                </Button>
              }
            />
          )}
        </Card>

        {/* Right column: Quick Actions + Live Weather */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="p-6">
            <h2 className="font-display text-lg font-bold text-[#0F3A26] mb-4">
              {t.dashboard.quickActions}
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('crop-doctor')}
                className="p-3.5 rounded-lg bg-[#F4F7F4] hover:bg-[#E7F0EA] text-left transition-colors cursor-pointer"
              >
                <ScanLine className="w-4 h-4 text-[#147A4C] mb-2" />
                <span className="block text-sm font-medium text-[#111F16]">{t.dashboard.analyzeCrop}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('irrigation')}
                className="p-3.5 rounded-lg bg-[#F4F7F4] hover:bg-[#E7F0EA] text-left transition-colors cursor-pointer"
              >
                <Droplets className="w-4 h-4 text-[#147A4C] mb-2" />
                <span className="block text-sm font-medium text-[#111F16]">{t.dashboard.checkIrrigation}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('weather')}
                className="p-3.5 rounded-lg bg-[#F4F7F4] hover:bg-[#E7F0EA] text-left transition-colors cursor-pointer"
              >
                <CloudSun className="w-4 h-4 text-[#147A4C] mb-2" />
                <span className="block text-sm font-medium text-[#111F16]">{t.dashboard.viewWeather}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="p-3.5 rounded-lg bg-[#F4F7F4] hover:bg-[#E7F0EA] text-left transition-colors cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-[#147A4C] mb-2" />
                <span className="block text-sm font-medium text-[#111F16]">{t.dashboard.askAssistant}</span>
              </button>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-lg font-bold text-[#0F3A26]">
                {t.dashboard.weatherOverview}
              </h2>
              <button
                type="button"
                onClick={onRefreshWeather}
                className="text-xs font-medium text-[#147A4C] hover:underline cursor-pointer"
              >
                {t.common.refresh}
              </button>
            </div>
            {weather ? (
              <div>
                <div className="flex items-baseline justify-between">
                  <p className="font-mono text-3xl font-semibold text-[#0F3A26] tabular-nums">
                    {Math.round(weather.current.temperatureC)}°C
                  </p>
                  <p className="text-sm font-medium text-[#3C5446]">{weather.current.condition}</p>
                </div>
                <p className="mt-1 text-xs text-[#5B7063]">
                  {weather.locationName} · {weather.source === 'simulated_demo' ? t.common.simulatedData : t.common.liveWeather}
                </p>

                <dl className="mt-4 pt-4 border-t border-[#E8EFEA] grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <dt className="text-[#5E7466]">{t.dashboard.humidity}</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-[#111F16] tabular-nums">
                      {Math.round(weather.current.humidityPct)}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5E7466]">{t.dashboard.windSpeed}</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-[#111F16] tabular-nums">
                      {Math.round(weather.current.windSpeedKmh)} km/h
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5E7466]">48h Rain</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-[#111F16] tabular-nums">
                      {weather.summary.rainfallNext48hMm.toFixed(1)} mm
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="text-sm text-[#546A5C]">
                {weatherLoading ? 'Loading Open-Meteo forecast…' : 'Open Weather Intelligence to load your location forecast.'}
              </p>
            )}
          </Card>
        </div>
      </div>

      {/* Bottom Row: Soil Moisture Trend + Farming Alerts */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#0F3A26]">
              {t.dashboard.analyticsSnapshot}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-[#147A4C] hover:underline cursor-pointer"
            >
              Full analytics
            </button>
          </div>
          {moistureChartData.length > 0 ? (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={moistureChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4ECE6" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#546A5C' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#546A5C' }} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DCE5DE',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="moisture"
                    name="Soil Moisture (%)"
                    stroke="#147A4C"
                    strokeWidth={2}
                    fill="#147A4C"
                    fillOpacity={0.14}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              title="No moisture trend yet"
              description="Run irrigation assessments to build your field soil moisture history chart."
              action={
                <Button variant="secondary" size="sm" onClick={() => onNavigate('irrigation')}>
                  {t.dashboard.checkIrrigation}
                </Button>
              }
            />
          )}
        </Card>

        <Card className="lg:col-span-5 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#0F3A26]">
              {t.dashboard.alertsHeading}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="text-xs font-medium text-[#147A4C] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          {unreadAlerts.length > 0 ? (
            <ul className="divide-y divide-[#EDF2EE]">
              {unreadAlerts.map((alert) => {
                const Icon =
                  alert.severity === 'urgent'
                    ? AlertTriangle
                    : alert.severity === 'warning'
                    ? AlertTriangle
                    : alert.category === 'action_plan'
                    ? CheckCircle2
                    : Info;
                const iconColor =
                  alert.severity === 'urgent'
                    ? 'text-[#B91C1C]'
                    : alert.severity === 'warning'
                    ? 'text-[#B45309]'
                    : 'text-[#147A4C]';
                return (
                  <li key={alert.id} className="py-3 flex items-start gap-3">
                    <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#111F16]">{alert.title}</p>
                      <p className="mt-0.5 text-xs text-[#546A5C] leading-relaxed">{alert.message}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-[#546A5C] py-6">
              All clear — no unread farm alerts right now.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
