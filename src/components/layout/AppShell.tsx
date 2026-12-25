import React, { useState } from 'react';
import {
  LayoutDashboard,
  ScanLine,
  Droplets,
  CloudSun,
  MessageSquare,
  Sprout,
  History,
  BarChart3,
  Bell,
  Settings,
  HelpCircle,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import type { LanguageCode, PageId, UserProfile } from '../../types/index.js';
import type { Translations } from '../../i18n/translations.js';
import type { DemoScenarioId } from '../../lib/demo-data.js';
import { APP_ASSETS } from '../../lib/assets.js';
import { SafeImage } from '../ui/Primitives.js';

interface AppShellProps {
  t: Translations;
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  profile: UserProfile;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  unreadCount: number;
  isDemo: boolean;
  demoScenario: DemoScenarioId;
  onSwitchScenario: (scenario: DemoScenarioId) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export function AppShell({
  t,
  activePage,
  onNavigate,
  profile,
  language,
  onLanguageChange,
  unreadCount,
  isDemo,
  demoScenario,
  onSwitchScenario,
  onLogout,
  children,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems: Array<{ id: PageId; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'crop-doctor', label: t.nav.cropDoctor, icon: ScanLine },
    { id: 'irrigation', label: t.nav.irrigation, icon: Droplets },
    { id: 'weather', label: t.nav.weather, icon: CloudSun },
    { id: 'assistant', label: t.nav.assistant, icon: MessageSquare },
    { id: 'crops', label: t.nav.crops, icon: Sprout },
    { id: 'history', label: t.nav.history, icon: History },
    { id: 'analytics', label: t.nav.analytics, icon: BarChart3 },
    { id: 'notifications', label: t.nav.notifications, icon: Bell, badge: unreadCount },
    { id: 'settings', label: t.nav.settings, icon: Settings },
    { id: 'help', label: t.nav.help, icon: HelpCircle },
  ];

  const activeLabel = navItems.find((item) => item.id === activePage)?.label ?? t.nav.dashboard;

  function selectPage(page: PageId) {
    onNavigate(page);
    setDrawerOpen(false);
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F3A26] text-white">
      <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
        <button
          type="button"
          onClick={() => selectPage('dashboard')}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap cursor-pointer"
        >
          {t.brandName}
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-white/80 hover:bg-white/10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5" aria-label="Primary navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectPage(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#1A583B] text-white'
                  : 'text-white/80 hover:text-white hover:bg-white/8'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && item.badge > 0 ? (
                <span className="font-mono text-[11px] font-semibold tabular-nums text-[#B7E4C7]">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 mb-3">
          {isDemo ? (
            <SafeImage
              src={APP_ASSETS.farmerAvatar}
              alt={profile.fullName}
              className="w-9 h-9 rounded-full object-cover shrink-0"
              fallbackTitle="R"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[#1F6A47] flex items-center justify-center text-sm font-semibold shrink-0">
              {profile.fullName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{profile.fullName}</p>
            <p className="text-xs text-white/65 truncate">{profile.farmLocation}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white/85 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t.nav.logout}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F7F4] text-[#111F16]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-[252px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (Clean 3-zone contract) */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#DCE5DE] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#1F3527] hover:bg-[#EBF4EE] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#62786B] whitespace-nowrap">{t.brandName}</span>
              <span className="hidden sm:inline text-[#A3B5A9]" aria-hidden="true">/</span>
              <span className="font-semibold text-[#0F3A26] truncate">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-0.5 bg-[#EDF3EE] rounded-lg p-0.5" role="group" aria-label="Language selector">
              {(['en', 'te', 'hi'] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onLanguageChange(code)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    language === code
                      ? 'bg-white text-[#0F3A26] shadow-xs'
                      : 'text-[#4F6558] hover:text-[#111F16]'
                  }`}
                >
                  {code === 'en' ? 'EN' : code === 'te' ? 'తె' : 'हि'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              aria-label="Open alerts"
              className="relative p-2 rounded-lg text-[#2C4435] hover:bg-[#EBF4EE] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 font-mono text-[9px] font-bold text-white bg-[#147A4C] rounded-full w-3.5 h-3.5 flex items-center justify-center leading-none">
                  {unreadCount > 9 ? '9' : unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Demo Mode Bar with live Scenario A / Scenario B toggle */}
        {isDemo && (
          <div className="bg-[#EBF4EE] border-b border-[#CFE0D4] px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-[#14432C]">
              {t.common.demoModeBanner}
            </p>
            <div className="flex items-center gap-1 bg-white rounded-lg p-0.5 border border-[#CFE0D4]">
              <button
                type="button"
                onClick={() => onSwitchScenario('scenario_a_dry')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  demoScenario === 'scenario_a_dry'
                    ? 'bg-[#0F3A26] text-white'
                    : 'text-[#3C5446] hover:bg-[#F4F7F4]'
                }`}
              >
                {t.common.scenarioA}
              </button>
              <button
                type="button"
                onClick={() => onSwitchScenario('scenario_b_rain')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  demoScenario === 'scenario_b_rain'
                    ? 'bg-[#0F3A26] text-white'
                    : 'text-[#3C5446] hover:bg-[#F4F7F4]'
                }`}
              >
                {t.common.scenarioB}
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </main>

        <footer className="border-t border-[#DCE5DE] bg-white/70 px-4 sm:px-6 lg:px-8 py-3.5 text-center text-xs text-[#5B7063]">
          {t.brandName} · NAYASA HackFest ’26 · PS 03 Smart Agriculture
        </footer>
      </div>
    </div>
  );
}
