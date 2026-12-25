import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Check, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';
import type {
  ActionPlan,
  CropAnalysisResult,
  IrrigationAssessment,
  LanguageCode,
  NotificationItem,
  SystemConfigStatus,
  UserProfile,
} from '../../types/index.js';
import type { Translations } from '../../i18n/translations.js';
import { SUPPORTED_CROPS } from '../../lib/crop-disease/dataset.js';
import { apiRequest } from '../../lib/api.js';
import {
  Button,
  Card,
  EmptyState,
  FieldLabel,
  Input,
  Select,
  decisionLabel,
  formatShortDate,
  priorityLabel,
} from '../ui/Primitives.js';

// ---------------------------------------------------------------------------
// History Page
// ---------------------------------------------------------------------------
export function HistoryPage({
  t,
  analyses,
  irrigations,
  actionPlans,
}: {
  t: Translations;
  analyses: CropAnalysisResult[];
  irrigations: IrrigationAssessment[];
  actionPlans: ActionPlan[];
}) {
  const [tab, setTab] = useState<'plans' | 'analyses' | 'irrigation'>('plans');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F3A26]">
            {t.nav.history}
          </h1>
          <p className="mt-1 text-sm text-[#506658]">
            Review previous unified action plans, leaf screenings, and irrigation assessments.
          </p>
        </div>
        <div className="flex items-center gap-1 bg-[#E5EEE7] rounded-lg p-1">
          {([
            ['plans', 'Action Plans'],
            ['analyses', 'Crop Analyses'],
            ['irrigation', 'Irrigation'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === key ? 'bg-white text-[#0F3A26] shadow-xs' : 'text-[#485E50] hover:text-[#111F16]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'plans' && (
        <div className="space-y-4">
          {actionPlans.length > 0 ? (
            actionPlans.map((plan) => (
              <Card key={plan.id} className="p-6">
                <div className="flex flex-wrap justify-between gap-2 pb-3 border-b border-[#E5ECE7]">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0F3A26]">
                      {plan.cropType} · {plan.growthStage} stage
                    </h2>
                    <p className="text-xs text-[#5B7063]">
                      {formatShortDate(plan.createdAt)} · {plan.locationName}
                      {plan.isSampleDemo ? ' · Demo Scenario' : ''}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-[#243B2D]">{plan.summary}</p>
                <ul className="mt-3 divide-y divide-[#EDF2EE]">
                  {plan.actions.map((act) => {
                    const p = priorityLabel(act.priority);
                    return (
                      <li key={act.id} className="py-2.5 text-sm">
                        <span className={`font-medium text-xs mr-2 ${p.colorClass}`}>{p.text}</span>
                        <span className="font-medium text-[#111F16]">{act.title}:</span>{' '}
                        <span className="text-[#3C5446]">{act.action}</span>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            ))
          ) : (
            <Card>
              <EmptyState title="No action plans yet" description="Generate your first daily action plan from the Dashboard." />
            </Card>
          )}
        </div>
      )}

      {tab === 'analyses' && (
        <Card className="p-6">
          {analyses.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#DCE5DE] text-left text-xs font-medium text-[#5A7062]">
                    <th className="pb-2.5 pr-4">Date</th>
                    <th className="pb-2.5 pr-4">Crop</th>
                    <th className="pb-2.5 pr-4">Disease / Status</th>
                    <th className="pb-2.5 pr-4 text-right">Confidence</th>
                    <th className="pb-2.5">Provider</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2EE]">
                  {analyses.map((a) => (
                    <tr key={a.id}>
                      <td className="py-3 pr-4 text-[#4B6153] whitespace-nowrap">{formatShortDate(a.createdAt)}</td>
                      <td className="py-3 pr-4 font-medium text-[#111F16]">{a.cropType}</td>
                      <td className="py-3 pr-4 text-[#111F16]">{a.diseaseName}</td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums">
                        {a.confidence !== null ? `${Math.round(a.confidence * 100)}%` : '—'}
                      </td>
                      <td className="py-3 text-xs text-[#5B7063]">{a.isSampleDemo ? 'Demo Sample' : a.providerName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No leaf analyses yet" description="Upload a crop leaf photograph in AI Crop Detector." />
          )}
        </Card>
      )}

      {tab === 'irrigation' && (
        <Card className="p-6">
          {irrigations.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#DCE5DE] text-left text-xs font-medium text-[#5A7062]">
                    <th className="pb-2.5 pr-4">Date</th>
                    <th className="pb-2.5 pr-4">Crop</th>
                    <th className="pb-2.5 pr-4 text-right">Moisture</th>
                    <th className="pb-2.5 pr-4 text-right">24h Rain</th>
                    <th className="pb-2.5 pr-4 text-right">Est. Depth</th>
                    <th className="pb-2.5">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2EE]">
                  {irrigations.map((i) => {
                    const rm = decisionLabel(i.decision);
                    return (
                      <tr key={i.id}>
                        <td className="py-3 pr-4 text-[#4B6153] whitespace-nowrap">{formatShortDate(i.createdAt)}</td>
                        <td className="py-3 pr-4 font-medium text-[#111F16]">{i.cropType}</td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums">{i.soilMoisture}%</td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums">
                          {i.rainfall24hMm !== null ? `${i.rainfall24hMm} mm` : '—'}
                        </td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums">
                          {i.estimatedWaterMm !== null ? `${i.estimatedWaterMm} mm` : '—'}
                        </td>
                        <td className={`py-3 text-xs font-semibold ${rm.colorClass}`}>{rm.text}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No irrigation assessments yet" description="Run your first assessment in Smart Irrigation." />
          )}
        </Card>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Analytics Page
// ---------------------------------------------------------------------------
export function AnalyticsPage({
  t,
  analyses,
  irrigations,
  actionPlans,
}: {
  t: Translations;
  analyses: CropAnalysisResult[];
  irrigations: IrrigationAssessment[];
  actionPlans: ActionPlan[];
}) {
  const ordered = [...irrigations].reverse().map((i) => ({
    date: new Date(i.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    moisture: i.soilMoisture,
    waterMm: i.estimatedWaterMm ?? 0,
    rainMm: i.rainfall24hMm ?? 0,
  }));

  const healthyCount = analyses.filter((a) => a.isHealthy).length;
  const flaggedCount = analyses.filter((a) => !a.isHealthy).length;
  const postponeCount = irrigations.filter((i) => i.decision === 'postpone_rain').length;
  const totalEstWater = irrigations.reduce((sum, i) => sum + (i.estimatedWaterMm ?? 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F3A26]">
          {t.nav.analytics}
        </h1>
        <p className="mt-1 text-sm text-[#506658]">
          Trends across soil moisture checks, simplified water-use estimates, and leaf screenings.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <p className="text-xs text-[#546A5C]">Crop Screenings</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#0F3A26] tabular-nums">{analyses.length}</p>
          <p className="mt-1 text-xs text-[#5B7063] tabular-nums">{healthyCount} healthy · {flaggedCount} flagged</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#546A5C]">Irrigation Checks</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#0F3A26] tabular-nums">{irrigations.length}</p>
          <p className="mt-1 text-xs text-[#5B7063] tabular-nums">{postponeCount} postponed for rain</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#546A5C]">Action Plans Created</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#0F3A26] tabular-nums">{actionPlans.length}</p>
          <p className="mt-1 text-xs text-[#5B7063]">Unified daily plans</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#546A5C]">Est. Water Depth Total</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#0F3A26] tabular-nums">
            {totalEstWater.toFixed(1)} mm
          </p>
          <p className="mt-1 text-xs text-[#5B7063]">Simplified planning estimate</p>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-[#0F3A26] mb-4">Soil Moisture Trend (%)</h2>
          {ordered.length > 0 ? (
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={ordered} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4ECE6" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#546A5C' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#546A5C' }} unit="%" />
                  <Tooltip />
                  <Area type="monotone" dataKey="moisture" name="Soil Moisture (%)" stroke="#147A4C" fill="#147A4C" fillOpacity={0.14} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No trend data yet" description="Log irrigation checks to visualize moisture changes over time." />
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-[#0F3A26] mb-4">Estimated Water Depth vs Rain (mm)</h2>
          {ordered.length > 0 ? (
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ordered} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4ECE6" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#546A5C' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#546A5C' }} unit="mm" />
                  <Tooltip />
                  <Bar dataKey="waterMm" name="Est. Irrigation (mm)" fill="#0F3A26" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="rainMm" name="24h Rain (mm)" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No water estimate history yet" description="Estimated depths are recorded automatically with each irrigation evaluation." />
          )}
        </Card>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Notifications Page
// ---------------------------------------------------------------------------
export function NotificationsPage({
  t,
  notifications,
  onMarkRead,
  onMarkAllRead,
}: {
  t: Translations;
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F3A26]">
            {t.nav.notifications}
          </h1>
          <p className="mt-1 text-sm text-[#506658]">
            Crop health warnings, irrigation reminders, weather advisories, and action-plan updates.
          </p>
        </div>
        {notifications.some((n) => !n.isRead) && (
          <Button variant="secondary" size="sm" onClick={onMarkAllRead}>
            <Check className="w-3.5 h-3.5" />
            {t.common.markAllRead}
          </Button>
        )}
      </div>

      <Card className="divide-y divide-[#EDF2EE]">
        {notifications.length > 0 ? (
          notifications.map((n) => {
            const Icon =
              n.severity === 'urgent' || n.severity === 'warning'
                ? AlertTriangle
                : n.category === 'action_plan'
                ? CheckCircle2
                : Info;
            const iconClass =
              n.severity === 'urgent'
                ? 'text-[#B91C1C]'
                : n.severity === 'warning'
                ? 'text-[#B45309]'
                : 'text-[#147A4C]';
            return (
              <div
                key={n.id}
                className={`p-5 flex items-start justify-between gap-4 ${n.isRead ? 'opacity-70' : 'bg-white'}`}
              >
                <div className="flex items-start gap-3">
                  <Icon className={`w-4 h-4 shrink-0 mt-1 ${iconClass}`} />
                  <div>
                    <p className="text-sm font-semibold text-[#111F16]">{n.title}</p>
                    <p className="mt-0.5 text-sm text-[#3F5648] leading-relaxed">{n.message}</p>
                    <p className="mt-1 text-xs text-[#64796C]">
                      {n.category.replace('_', ' ')} · {formatShortDate(n.createdAt)}
                    </p>
                  </div>
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(n.id)}
                    className="text-xs font-medium text-[#147A4C] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Mark read
                  </button>
                )}
              </div>
            );
          })
        ) : (
          <EmptyState title="No alerts yet" description="Notifications will appear here as you run crop checks and weather updates." />
        )}
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Settings Page
// ---------------------------------------------------------------------------
export function SettingsPage({
  t,
  token,
  profile,
  language,
  onProfileUpdated,
  onLanguageChange,
  onLogout,
}: {
  t: Translations;
  token: string | null;
  profile: UserProfile;
  language: LanguageCode;
  onProfileUpdated: (next: UserProfile) => void;
  onLanguageChange: (lang: LanguageCode) => void;
  onLogout: () => void;
}) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [farmLocation, setFarmLocation] = useState(profile.farmLocation);
  const [preferredCrop, setPreferredCrop] = useState(profile.preferredCrop);
  const [notifyWeather, setNotifyWeather] = useState(profile.notificationWeather);
  const [notifyIrrigation, setNotifyIrrigation] = useState(profile.notificationIrrigation);
  const [notifyDisease, setNotifyDisease] = useState(profile.notificationDisease);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMessage, setPwMessage] = useState('');
  const [pwError, setPwError] = useState('');

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    const updates = {
      fullName,
      farmLocation,
      preferredCrop,
      preferredLanguage: language,
      notificationWeather: notifyWeather,
      notificationIrrigation: notifyIrrigation,
      notificationDisease: notifyDisease,
    };

    if (profile.isDemo) {
      onProfileUpdated({ ...profile, ...updates });
      setSavedMsg('Demo preferences updated for this session.');
      return;
    }

    setSaving(true);
    try {
      const res = await apiRequest<{ profile: UserProfile }>('/api/profile', {
        method: 'PATCH',
        token,
        body: JSON.stringify(updates),
      });
      onProfileUpdated(res.profile);
      setSavedMsg('Profile settings saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorGeneric);
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setPwError('');
    setPwMessage('');
    if (profile.isDemo) {
      setPwError('Password changes are disabled in Hackathon Demo Mode.');
      return;
    }
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        token,
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPwMessage(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : t.common.errorGeneric);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F3A26]">
          {t.nav.settings}
        </h1>
        <p className="mt-1 text-sm text-[#506658]">
          Manage your profile, preferred language, farm location, and alert preferences.
        </p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="set-name">Full Name</FieldLabel>
              <Input id="set-name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="set-email">Email</FieldLabel>
              <Input id="set-email" value={profile.email} disabled className="bg-[#F4F7F4]" />
            </div>
            <div>
              <FieldLabel htmlFor="set-location">Default Farm Location</FieldLabel>
              <Input id="set-location" value={farmLocation} onChange={(e) => setFarmLocation(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="set-crop">Preferred Crop</FieldLabel>
              <Select id="set-crop" value={preferredCrop} onChange={(e) => setPreferredCrop(e.target.value)}>
                {SUPPORTED_CROPS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="set-lang">Preferred Language</FieldLabel>
              <Select
                id="set-lang"
                value={language}
                onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              >
                <option value="en">English</option>
                <option value="te">తెలుగు (Telugu)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </Select>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5ECE7] space-y-2.5 text-sm">
            <p className="font-medium text-[#1D3225]">Notification Preferences</p>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={notifyWeather} onChange={(e) => setNotifyWeather(e.target.checked)} className="accent-[#147A4C] w-4 h-4" />
              <span>Weather and rainfall advisories</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={notifyIrrigation} onChange={(e) => setNotifyIrrigation(e.target.checked)} className="accent-[#147A4C] w-4 h-4" />
              <span>Irrigation timing reminders</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={notifyDisease} onChange={(e) => setNotifyDisease(e.target.checked)} className="accent-[#147A4C] w-4 h-4" />
              <span>Crop leaf screening alerts</span>
            </label>
          </div>

          {error && <p className="text-sm text-[#B91C1C]">{error}</p>}
          {savedMsg && <p className="text-sm text-[#147A4C]">{savedMsg}</p>}

          <div className="flex items-center gap-3 pt-1">
            <Button type="submit" disabled={saving}>{saving ? t.common.loading : t.common.save}</Button>
            <Button type="button" variant="secondary" onClick={onLogout}>{t.nav.logout}</Button>
          </div>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-lg font-bold text-[#0F3A26] mb-4">Change Password</h2>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="cur-pw">Current Password</FieldLabel>
              <Input id="cur-pw" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="new-pw">New Password</FieldLabel>
              <Input id="new-pw" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="8+ chars, letter & number" />
            </div>
          </div>
          {pwError && <p className="text-sm text-[#B91C1C]">{pwError}</p>}
          {pwMessage && <p className="text-sm text-[#147A4C]">{pwMessage}</p>}
          <Button type="submit" variant="secondary">Update Password</Button>
        </form>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Help & About Page
// ---------------------------------------------------------------------------
export function HelpPage({
  t,
  configStatus,
}: {
  t: Translations;
  configStatus: SystemConfigStatus | null;
}) {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F3A26]">
          {t.nav.help}
        </h1>
        <p className="mt-1 text-sm text-[#506658]">
          {t.brandName} · NAYASA HackFest ’26 — PS 03 Smart Agriculture
        </p>
      </div>

      <Card className="p-6 space-y-3">
        <h2 className="font-display text-xl font-bold text-[#0F3A26]">How the Unified Farming Decision Engine Works</h2>
        <p className="text-sm text-[#2D4235] leading-relaxed">
          Instead of showing isolated tools, AGRIWISE AI combines four distinct inputs — your crop &amp; growth stage,
          soil moisture reading, live Open-Meteo rainfall and temperature forecast, and the latest leaf screening —
          to produce one prioritized, non-contradictory daily action plan. Every recommendation explicitly explains
          which inputs were used, which inputs are missing, and which figures are estimates versus observations.
        </p>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="p-6 space-y-2.5">
          <h2 className="font-display text-lg font-bold text-[#0F3A26]">Supported Crops</h2>
          <p className="text-sm text-[#3F5648] leading-relaxed">
            {SUPPORTED_CROPS.join(' · ')}
          </p>
          <p className="text-xs text-[#5B7063] pt-2">
            Leaf screening reference classes align with public PlantVillage taxonomy, with safe non-prescriptive management guidance.
          </p>
        </Card>

        <Card className="p-6 space-y-2">
          <h2 className="font-display text-lg font-bold text-[#0F3A26]">Active Integration Status</h2>
          <dl className="text-xs space-y-1.5 pt-1">
            <div className="flex justify-between gap-2">
              <dt className="text-[#586E60]">Open-Meteo Weather API</dt>
              <dd className="font-medium text-[#147A4C]">Connected (No key required)</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#586E60]">Crop Disease Screening</dt>
              <dd className="font-medium text-[#111F16]">{configStatus?.diseaseModelLabel ?? 'Checking…'}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#586E60]">AI Farming Assistant</dt>
              <dd className="font-medium text-[#111F16]">{configStatus?.assistantProviderLabel ?? 'Checking…'}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#586E60]">Supabase PostgreSQL Schema</dt>
              <dd className="font-medium text-[#111F16]">
                {configStatus?.supabaseConfigured ? 'Configured' : 'SQL migrations included'}
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      <Card className="p-6 space-y-2">
        <h2 className="font-display text-lg font-bold text-[#0F3A26]">AI Limitations &amp; Safe Use</h2>
        <ul className="text-sm text-[#2D4235] list-disc pl-5 space-y-1.5 leading-relaxed">
          <li>Leaf image screening is an assistive visual check, not a laboratory pathogen diagnosis.</li>
          <li>Irrigation depth values are simplified planning estimates from configurable crop rules, not calibrated sensor ET0 prescriptions.</li>
          <li>The platform never invents pesticide dosages, chemical treatments, or guaranteed crop yield figures.</li>
          <li>For serious or uncertain crop symptoms, consult your local Krishi Vigyan Kendra (KVK) or agricultural extension officer.</li>
        </ul>
      </Card>

      <Card className="p-6 space-y-2">
        <h2 className="font-display text-lg font-bold text-[#0F3A26]">Future Scope (Architecture Ready)</h2>
        <p className="text-sm text-[#3F5648] leading-relaxed">
          Planned extensions not yet implemented: real IoT soil moisture sensor ingestion, automated valve control,
          drone/satellite imagery overlays, crop yield forecasting, and regional-language voice interaction.
        </p>
      </Card>
    </div>
  );
}
