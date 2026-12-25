import React, { useCallback, useEffect, useState } from 'react';
import { TRANSLATIONS } from './i18n/translations.js';
import { AuthScreen } from './components/auth/AuthScreen.js';
import { AppShell } from './components/layout/AppShell.js';
import { DashboardPage } from './components/dashboard/DashboardPage.js';
import { CropDoctorPage } from './components/crop-doctor/CropDoctorPage.js';
import { IrrigationPage } from './components/irrigation/IrrigationPage.js';
import { WeatherPage } from './components/weather/WeatherPage.js';
import { AssistantPage } from './components/assistant/AssistantPage.js';
import { CropsPage } from './components/crops/CropsPage.js';
import {
  AnalyticsPage,
  HelpPage,
  HistoryPage,
  NotificationsPage,
  SettingsPage,
} from './components/pages/SecondaryPages.js';
import { buildDemoWeather, buildDemoWorkspace, type DemoScenarioId } from './lib/demo-data.js';
import { apiRequest } from './lib/api.js';
import type {
  ActionPlan,
  ChatMessage,
  CropAnalysisResult,
  CropRecord,
  IrrigationAssessment,
  LanguageCode,
  PageId,
  SystemConfigStatus,
  UserProfile,
  WeatherForecastData,
  WorkspaceState,
} from './types/index.js';

export function App() {
  const [token, setToken] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [demoScenario, setDemoScenario] = useState<DemoScenarioId>('scenario_b_rain');
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [language, setLanguage] = useState<LanguageCode>('en');

  const [configStatus, setConfigStatus] = useState<SystemConfigStatus | null>(null);
  const [weather, setWeather] = useState<WeatherForecastData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');
  const [planLoading, setPlanLoading] = useState(false);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    apiRequest<SystemConfigStatus>('/api/status')
      .then((status) => setConfigStatus(status))
      .catch(() => setConfigStatus(null));
  }, []);

  const loadLiveWeather = useCallback(
    async (lat: number, lon: number, name: string, cropType: string) => {
      setWeatherLoading(true);
      setWeatherError('');
      try {
        const data = await apiRequest<WeatherForecastData>(
          `/api/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&name=${encodeURIComponent(name)}&crop=${encodeURIComponent(cropType)}`
        );
        setWeather(data);
      } catch (err) {
        setWeatherError(err instanceof Error ? err.message : 'Failed to fetch live Open-Meteo weather.');
      } finally {
        setWeatherLoading(false);
      }
    },
    []
  );

  function handleAuthSuccess(newToken: string, nextWorkspace: WorkspaceState) {
    setToken(newToken);
    setWorkspace(nextWorkspace);
    setIsDemo(false);
    setLanguage(nextWorkspace.profile.preferredLanguage || 'en');
    setActivePage('dashboard');
    loadLiveWeather(
      nextWorkspace.profile.latitude,
      nextWorkspace.profile.longitude,
      nextWorkspace.profile.farmLocation,
      nextWorkspace.crops[0]?.cropType ?? nextWorkspace.profile.preferredCrop
    );
  }

  function handleEnterDemo(scenario: DemoScenarioId) {
    setToken(null);
    setIsDemo(true);
    setDemoScenario(scenario);
    setWorkspace(buildDemoWorkspace(scenario));
    setWeather(buildDemoWeather(scenario));
    setWeatherError('');
    setActivePage('dashboard');
  }

  function handleSwitchScenario(scenario: DemoScenarioId) {
    setDemoScenario(scenario);
    const nextWs = buildDemoWorkspace(scenario);
    nextWs.profile.preferredLanguage = language;
    setWorkspace(nextWs);
    setWeather(buildDemoWeather(scenario));
    setWeatherError('');
  }

  function handleLogout() {
    setToken(null);
    setWorkspace(null);
    setIsDemo(false);
    setWeather(null);
    setWeatherError('');
    setActivePage('dashboard');
  }

  async function handleLanguageChange(lang: LanguageCode) {
    setLanguage(lang);
    if (workspace) {
      setWorkspace((prev) =>
        prev ? { ...prev, profile: { ...prev.profile, preferredLanguage: lang } } : prev
      );
      if (token && !isDemo) {
        apiRequest('/api/profile', {
          method: 'PATCH',
          token,
          body: JSON.stringify({ preferredLanguage: lang }),
        }).catch(() => undefined);
      }
    }
  }

  async function handleGenerateActionPlan() {
    if (!workspace) return;
    setPlanLoading(true);
    try {
      const activeCrop = workspace.crops[0] ?? null;
      const res = await apiRequest<{ plan: ActionPlan }>('/api/action-plan', {
        method: 'POST',
        token,
        body: JSON.stringify({
          cropId: activeCrop?.id ?? null,
          cropType: activeCrop?.cropType ?? workspace.profile.preferredCrop,
          growthStage: activeCrop?.growthStage ?? 'vegetative',
          soilType: activeCrop?.soilType ?? 'loamy',
          soilMoisture: workspace.irrigations[0]?.soilMoisture ?? activeCrop?.latestSoilMoisture ?? null,
          locationName: weather?.locationName ?? workspace.profile.farmLocation,
          weather,
          latestAnalysis: workspace.analyses[0] ?? null,
          latestIrrigation: workspace.irrigations[0] ?? null,
          isSampleDemo: isDemo,
        }),
      });
      setWorkspace((prev) =>
        prev ? { ...prev, actionPlans: [res.plan, ...prev.actionPlans] } : prev
      );
    } catch {
      // Keep existing plan visible on error
    } finally {
      setPlanLoading(false);
    }
  }

  if (!workspace) {
    return (
      <AuthScreen
        t={t}
        language={language}
        onLanguageChange={handleLanguageChange}
        onAuthSuccess={handleAuthSuccess}
        onEnterDemo={handleEnterDemo}
      />
    );
  }

  const unreadCount = workspace.notifications.filter((n) => !n.isRead).length;
  const activeCrop = workspace.crops[0] ?? null;

  return (
    <AppShell
      t={t}
      activePage={activePage}
      onNavigate={setActivePage}
      profile={workspace.profile}
      language={language}
      onLanguageChange={handleLanguageChange}
      unreadCount={unreadCount}
      isDemo={isDemo}
      demoScenario={demoScenario}
      onSwitchScenario={handleSwitchScenario}
      onLogout={handleLogout}
    >
      {activePage === 'dashboard' && (
        <DashboardPage
          t={t}
          profile={workspace.profile}
          crops={workspace.crops}
          analyses={workspace.analyses}
          irrigations={workspace.irrigations}
          actionPlans={workspace.actionPlans}
          notifications={workspace.notifications}
          weather={weather}
          weatherLoading={weatherLoading}
          onRefreshWeather={() => {
            if (isDemo) {
              setWeather(buildDemoWeather(demoScenario));
            } else {
              loadLiveWeather(
                weather?.latitude ?? workspace.profile.latitude,
                weather?.longitude ?? workspace.profile.longitude,
                weather?.locationName ?? workspace.profile.farmLocation,
                activeCrop?.cropType ?? workspace.profile.preferredCrop
              );
            }
          }}
          onGenerateActionPlan={handleGenerateActionPlan}
          planLoading={planLoading}
          onNavigate={setActivePage}
        />
      )}

      {activePage === 'crop-doctor' && (
        <CropDoctorPage
          t={t}
          token={token}
          isDemo={isDemo}
          configStatus={configStatus}
          crops={workspace.crops}
          analyses={workspace.analyses}
          onAnalysisAdded={(result: CropAnalysisResult) =>
            setWorkspace((prev) =>
              prev
                ? {
                    ...prev,
                    analyses: [result, ...prev.analyses],
                    notifications: [
                      {
                        id: `notif-a-${Date.now()}`,
                        category: 'disease',
                        severity: result.isHealthy ? 'info' : 'warning',
                        title: `Crop check: ${result.diseaseName}`,
                        message: `${result.cropType} leaf screened${result.confidence !== null ? ` (${Math.round(result.confidence * 100)}% confidence)` : ''}.`,
                        isRead: false,
                        createdAt: result.createdAt,
                      },
                      ...prev.notifications,
                    ],
                  }
                : prev
            )
          }
        />
      )}

      {activePage === 'irrigation' && (
        <IrrigationPage
          t={t}
          token={token}
          isDemo={isDemo}
          profile={workspace.profile}
          crops={workspace.crops}
          weather={weather}
          irrigations={workspace.irrigations}
          onAssessmentAdded={(assessment: IrrigationAssessment) =>
            setWorkspace((prev) => {
              if (!prev) return prev;
              const nextCrops = prev.crops.map((c) =>
                c.id === assessment.cropId ? { ...c, latestSoilMoisture: assessment.soilMoisture } : c
              );
              return {
                ...prev,
                crops: nextCrops,
                irrigations: [assessment, ...prev.irrigations],
                notifications: [
                  {
                    id: `notif-i-${Date.now()}`,
                    category: 'irrigation',
                    severity: assessment.decision === 'irrigate_now' ? 'warning' : 'info',
                    title: `Irrigation check: ${assessment.cropType}`,
                    message: assessment.reason,
                    isRead: false,
                    createdAt: assessment.createdAt,
                  },
                  ...prev.notifications,
                ],
              };
            })
          }
        />
      )}

      {activePage === 'weather' && (
        <WeatherPage
          t={t}
          cropType={activeCrop?.cropType ?? workspace.profile.preferredCrop}
          weather={weather}
          loading={weatherLoading}
          error={weatherError}
          onSelectLocation={(lat, lon, name) => {
            setWorkspace((prev) =>
              prev
                ? { ...prev, profile: { ...prev.profile, latitude: lat, longitude: lon, farmLocation: name } }
                : prev
            );
            if (token && !isDemo) {
              apiRequest('/api/profile', {
                method: 'PATCH',
                token,
                body: JSON.stringify({ latitude: lat, longitude: lon, farmLocation: name }),
              }).catch(() => undefined);
            }
            loadLiveWeather(lat, lon, name, activeCrop?.cropType ?? workspace.profile.preferredCrop);
          }}
          onRefresh={() => {
            loadLiveWeather(
              weather?.latitude ?? workspace.profile.latitude,
              weather?.longitude ?? workspace.profile.longitude,
              weather?.locationName ?? workspace.profile.farmLocation,
              activeCrop?.cropType ?? workspace.profile.preferredCrop
            );
          }}
        />
      )}

      {activePage === 'assistant' && (
        <AssistantPage
          t={t}
          token={token}
          language={language}
          isDemo={isDemo}
          configStatus={configStatus}
          profile={workspace.profile}
          activeCrop={activeCrop}
          weather={weather}
          latestAnalysis={workspace.analyses[0] ?? null}
          latestIrrigation={workspace.irrigations[0] ?? null}
          messages={workspace.messages}
          onMessagesAdded={(userMsg: ChatMessage, botMsg: ChatMessage) =>
            setWorkspace((prev) =>
              prev ? { ...prev, messages: [...prev.messages, userMsg, botMsg] } : prev
            )
          }
        />
      )}

      {activePage === 'crops' && (
        <CropsPage
          t={t}
          token={token}
          isDemo={isDemo}
          crops={workspace.crops}
          onCropSaved={(crop: CropRecord, isEdit: boolean) =>
            setWorkspace((prev) => {
              if (!prev) return prev;
              const nextCrops = isEdit
                ? prev.crops.map((c) => (c.id === crop.id ? crop : c))
                : [crop, ...prev.crops];
              return { ...prev, crops: nextCrops };
            })
          }
          onCropDeleted={(id: string) =>
            setWorkspace((prev) =>
              prev ? { ...prev, crops: prev.crops.filter((c) => c.id !== id) } : prev
            )
          }
        />
      )}

      {activePage === 'history' && (
        <HistoryPage
          t={t}
          analyses={workspace.analyses}
          irrigations={workspace.irrigations}
          actionPlans={workspace.actionPlans}
        />
      )}

      {activePage === 'analytics' && (
        <AnalyticsPage
          t={t}
          analyses={workspace.analyses}
          irrigations={workspace.irrigations}
          actionPlans={workspace.actionPlans}
        />
      )}

      {activePage === 'notifications' && (
        <NotificationsPage
          t={t}
          notifications={workspace.notifications}
          onMarkRead={(id) => {
            setWorkspace((prev) =>
              prev
                ? {
                    ...prev,
                    notifications: prev.notifications.map((n) =>
                      n.id === id ? { ...n, isRead: true } : n
                    ),
                  }
                : prev
            );
            if (token && !isDemo) {
              apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH', token }).catch(() => undefined);
            }
          }}
          onMarkAllRead={() => {
            setWorkspace((prev) =>
              prev
                ? { ...prev, notifications: prev.notifications.map((n) => ({ ...n, isRead: true })) }
                : prev
            );
            if (token && !isDemo) {
              apiRequest('/api/notifications/read-all', { method: 'POST', token }).catch(() => undefined);
            }
          }}
        />
      )}

      {activePage === 'settings' && (
        <SettingsPage
          t={t}
          token={token}
          profile={workspace.profile}
          language={language}
          onProfileUpdated={(next: UserProfile) =>
            setWorkspace((prev) => (prev ? { ...prev, profile: next } : prev))
          }
          onLanguageChange={handleLanguageChange}
          onLogout={handleLogout}
        />
      )}

      {activePage === 'help' && <HelpPage t={t} configStatus={configStatus} />}
    </AppShell>
  );
}

export default App;
