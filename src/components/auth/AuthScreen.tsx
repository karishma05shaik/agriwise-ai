import React, { useState } from 'react';
import { Eye, EyeOff, ArrowRight, Sprout, CloudRain, ScanLine } from 'lucide-react';
import { Button, FieldLabel, Input, SafeImage, Select } from '../ui/Primitives.js';
import { APP_ASSETS } from '../../lib/assets.js';
import { SUPPORTED_CROPS } from '../../lib/crop-disease/dataset.js';
import { apiRequest } from '../../lib/api.js';
import type { LanguageCode, WorkspaceState } from '../../types/index.js';
import type { Translations } from '../../i18n/translations.js';
import type { DemoScenarioId } from '../../lib/demo-data.js';

interface AuthScreenProps {
  t: Translations;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onAuthSuccess: (token: string, workspace: WorkspaceState) => void;
  onEnterDemo: (scenario: DemoScenarioId) => void;
}

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthScreen({
  t,
  language,
  onLanguageChange,
  onAuthSuccess,
  onEnterDemo,
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [farmLocation, setFarmLocation] = useState('Guntur, Andhra Pradesh');
  const [preferredCrop, setPreferredCrop] = useState('Tomato');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await apiRequest<{ token: string; workspace: WorkspaceState }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        onAuthSuccess(res.token, res.workspace);
      } else if (mode === 'register') {
        const res = await apiRequest<{ token: string; workspace: WorkspaceState }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            fullName,
            email,
            password,
            farmLocation,
            preferredCrop,
            preferredLanguage: language,
          }),
        });
        onAuthSuccess(res.token, res.workspace);
      } else {
        const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setInfoMessage(res.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorGeneric);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F7F4] grid lg:grid-cols-12 items-stretch">
      {/* Left editorial showcase column */}
      <div className="relative lg:col-span-7 bg-[#0F3A26] text-white overflow-hidden flex flex-col justify-between min-h-[340px] lg:min-h-screen">
        <SafeImage
          src={APP_ASSETS.heroSmartFarm}
          alt="Emerald agricultural crop rows at sunrise with precision drip irrigation lines"
          className="absolute inset-0 w-full h-full object-cover"
          fallbackTitle="AGRIWISE AI"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#071D12]/90 via-[#092517]/55 to-[#092517]/35"
          aria-hidden="true"
        />

        <div className="relative z-10 p-8 lg:p-12 flex items-center justify-between gap-4">
          <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap">
            {t.brandName}
          </span>
          <div className="flex items-center gap-1 bg-white/15 backdrop-blur-sm rounded-lg p-1">
            {(['en', 'te', 'hi'] as LanguageCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onLanguageChange(code)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  language === code
                    ? 'bg-white text-[#0F3A26]'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                {code === 'en' ? 'EN' : code === 'te' ? 'తెలుగు' : 'हिन्दी'}
              </button>
            ))}
          </div>
        </div>

        <div className="relative z-10 p-8 lg:p-12 max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#B7E4C7] mb-3">
            NAYASA HackFest ’26 · PS 03 Smart Agriculture
          </p>
          <h1
            className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-[1.1] tracking-tight text-white"
            style={{ textWrap: 'balance' }}
          >
            {t.auth.welcomeTitle}
          </h1>
          <p className="mt-4 text-base text-white/90 leading-relaxed max-w-xl">
            {t.auth.welcomeSubtitle}
          </p>

          <div className="mt-8 pt-6 border-t border-white/20 grid sm:grid-cols-3 gap-6 text-sm">
            <div>
              <ScanLine className="w-4 h-4 text-[#95D5B2] mb-2" />
              <p className="font-semibold text-white">Leaf Disease Screening</p>
              <p className="mt-1 text-xs text-white/80 leading-relaxed">
                PlantVillage-aligned visual checks with honest uncertainty notes.
              </p>
            </div>
            <div>
              <CloudRain className="w-4 h-4 text-[#95D5B2] mb-2" />
              <p className="font-semibold text-white">Rain-Aware Irrigation</p>
              <p className="mt-1 text-xs text-white/80 leading-relaxed">
                Combines soil moisture with live Open-Meteo rainfall forecasts.
              </p>
            </div>
            <div>
              <Sprout className="w-4 h-4 text-[#95D5B2] mb-2" />
              <p className="font-semibold text-white">Unified Action Plan</p>
              <p className="mt-1 text-xs text-white/80 leading-relaxed">
                One prioritized daily checklist explaining every input used.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right auth form column */}
      <div className="lg:col-span-5 flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-[#F4F7F4]">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-1 bg-[#E5EEE7] rounded-lg p-1 mb-7">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setInfoMessage('');
              }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'login' ? 'bg-white text-[#0F3A26] shadow-xs' : 'text-[#485E50] hover:text-[#111F16]'
              }`}
            >
              {t.auth.signIn}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
                setInfoMessage('');
              }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'register' ? 'bg-white text-[#0F3A26] shadow-xs' : 'text-[#485E50] hover:text-[#111F16]'
              }`}
            >
              {t.auth.register}
            </button>
          </div>

          <h2 className="font-display text-2xl font-bold text-[#0F3A26]">
            {mode === 'login'
              ? t.auth.signIn
              : mode === 'register'
              ? t.auth.createAccount
              : t.auth.forgotPassword}
          </h2>
          <p className="mt-1 text-sm text-[#506658]">
            {mode === 'forgot'
              ? t.auth.resetInstructions
              : t.brandTagline}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <FieldLabel htmlFor="full-name">{t.auth.fullName}</FieldLabel>
                <Input
                  id="full-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Lakshmi Devi"
                />
              </div>
            )}

            <div>
              <FieldLabel htmlFor="email">{t.auth.email}</FieldLabel>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="farmer@example.com"
              />
            </div>

            {mode !== 'forgot' && (
              <div>
                <FieldLabel htmlFor="password">{t.auth.password}</FieldLabel>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#546A5C] hover:text-[#111F16] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {mode === 'register' && (
                  <p className="mt-1 text-xs text-[#5A7062]">{t.auth.passwordHint}</p>
                )}
              </div>
            )}

            {mode === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <FieldLabel htmlFor="farm-location">{t.auth.farmLocation}</FieldLabel>
                  <Input
                    id="farm-location"
                    value={farmLocation}
                    onChange={(e) => setFarmLocation(e.target.value)}
                    placeholder="City or District"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="primary-crop">{t.auth.preferredCrop}</FieldLabel>
                  <Select
                    id="primary-crop"
                    value={preferredCrop}
                    onChange={(e) => setPreferredCrop(e.target.value)}
                  >
                    {SUPPORTED_CROPS.map((crop) => (
                      <option key={crop} value={crop}>
                        {crop}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            )}

            {error && (
              <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3.5 py-2.5">
                {error}
              </p>
            )}

            {infoMessage && (
              <p className="text-sm text-[#0F623C] bg-[#EBF4EE] border border-[#C6E2CF] rounded-lg px-3.5 py-2.5">
                {infoMessage}
              </p>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading
                ? t.common.loading
                : mode === 'login'
                ? t.auth.signIn
                : mode === 'register'
                ? t.auth.createAccount
                : t.common.submit}
              <ArrowRight className="w-4 h-4" />
            </Button>

            <div className="text-center">
              {mode === 'login' ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setError('');
                    setInfoMessage('');
                  }}
                  className="text-xs font-medium text-[#147A4C] hover:underline cursor-pointer"
                >
                  {t.auth.forgotPassword}?
                </button>
              ) : mode === 'forgot' ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setInfoMessage('');
                  }}
                  className="text-xs font-medium text-[#147A4C] hover:underline cursor-pointer"
                >
                  {t.auth.backToLogin}
                </button>
              ) : null}
            </div>
          </form>

          {/* Hackathon Demo Mode Entry */}
          <div className="mt-8 pt-6 border-t border-[#DCE5DE]">
            <p className="text-xs font-semibold text-[#1E3527] mb-1.5">
              {t.auth.exploreDemo}
            </p>
            <p className="text-xs text-[#546A5C] leading-relaxed mb-3.5">
              {t.auth.demoNote}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onEnterDemo('scenario_a_dry')}
                className="w-full"
              >
                {t.common.scenarioA}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onEnterDemo('scenario_b_rain')}
                className="w-full"
              >
                {t.common.scenarioB}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
