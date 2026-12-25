import React, { useState } from 'react';
import { Search, MapPin, AlertTriangle, Info, RefreshCw } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import type { LocationSearchResult, WeatherForecastData } from '../../types/index.js';
import type { Translations } from '../../i18n/translations.js';
import { apiRequest } from '../../lib/api.js';
import { Button, Card, Input, formatShortDate, formatShortTime } from '../ui/Primitives.js';

interface WeatherPageProps {
  t: Translations;
  cropType: string;
  weather: WeatherForecastData | null;
  loading: boolean;
  error: string;
  onSelectLocation: (lat: number, lon: number, name: string) => void;
  onRefresh: () => void;
}

export function WeatherPage({
  t,
  cropType,
  weather,
  loading,
  error,
  onSelectLocation,
  onRefresh,
}: WeatherPageProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setSearching(true);
    setSearchError('');
    try {
      const res = await apiRequest<{ results: LocationSearchResult[] }>(
        `/api/weather/search?q=${encodeURIComponent(query.trim())}`
      );
      setResults(res.results);
      if (res.results.length === 0) {
        setSearchError('No matching locations found. Try a nearby town or district name.');
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Unable to search locations.');
    } finally {
      setSearching(false);
    }
  }

  function handleGeolocation() {
    if (!navigator.geolocation) {
      setSearchError('Browser geolocation is not supported on this device.');
      return;
    }
    setSearchError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onSelectLocation(pos.coords.latitude, pos.coords.longitude, 'Current Location (GPS)');
        setResults([]);
      },
      () => {
        setSearchError('Location permission denied. You can search manually instead.');
      }
    );
  }

  const hourlyData =
    weather?.hourlyNext24h.map((h) => ({
      time: new Date(h.time).toLocaleTimeString('en-IN', { hour: '2-digit', hour12: true }),
      rainProb: h.rainProbabilityPct,
      rainMm: h.precipitationMm,
      temp: Math.round(h.tempC),
    })) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F3A26]">
            {t.weather.title}
          </h1>
          <p className="mt-1 text-sm text-[#506658]">{t.weather.subtitle}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={onRefresh} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {t.common.refresh}
        </Button>
      </div>

      {/* Location search bar */}
      <Card className="p-5">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B8073] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.weather.searchPlaceholder}
              className="pl-10"
            />
          </div>
          <Button type="submit" disabled={searching || query.trim().length < 2}>
            {searching ? t.common.loading : 'Search'}
          </Button>
          <Button type="button" variant="secondary" onClick={handleGeolocation}>
            <MapPin className="w-4 h-4" />
            {t.weather.useMyLocation}
          </Button>
        </form>

        {searchError && <p className="mt-2.5 text-xs text-[#B91C1C]">{searchError}</p>}

        {results.length > 0 && (
          <ul className="mt-3 divide-y divide-[#EDF2EE] border-t border-[#E5ECE7]">
            {results.map((item, idx) => (
              <li key={`${item.latitude}-${item.longitude}-${idx}`}>
                <button
                  type="button"
                  onClick={() => {
                    const label = [item.name, item.region, item.country].filter(Boolean).join(', ');
                    onSelectLocation(item.latitude, item.longitude, label);
                    setResults([]);
                    setQuery('');
                  }}
                  className="w-full py-2.5 text-left flex items-center justify-between text-sm hover:bg-[#F4F7F4] px-2 rounded cursor-pointer"
                >
                  <span className="font-medium text-[#111F16]">
                    {item.name}
                    <span className="text-[#5B7063] font-normal">
                      {item.region ? `, ${item.region}` : ''}
                      {item.country ? `, ${item.country}` : ''}
                    </span>
                  </span>
                  <span className="font-mono text-xs text-[#64796C] tabular-nums">
                    {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {error && (
        <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3">
          {error}
        </p>
      )}

      {weather ? (
        <>
          <div className="grid lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-5 p-6">
              <p className="text-xs text-[#546A5C]">
                {weather.source === 'simulated_demo' ? t.common.simulatedData : t.common.liveWeather} ·{' '}
                {t.weather.updatedAt} {formatShortTime(weather.fetchedAt)}
              </p>
              <h2 className="mt-1.5 font-display text-xl font-bold text-[#0F3A26]">
                {weather.locationName}
              </h2>
              <div className="mt-4 flex items-baseline gap-4">
                <p className="font-mono text-5xl font-semibold text-[#0F3A26] tabular-nums">
                  {Math.round(weather.current.temperatureC)}°C
                </p>
                <div>
                  <p className="text-base font-medium text-[#111F16]">{weather.current.condition}</p>
                  <p className="text-xs text-[#5B7063] tabular-nums">
                    Feels like {Math.round(weather.current.apparentTemperatureC)}°C
                  </p>
                </div>
              </div>

              <dl className="mt-6 pt-5 border-t border-[#E5ECE7] grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-[#586E60]">{t.dashboard.humidity}</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#111F16] tabular-nums">
                    {Math.round(weather.current.humidityPct)}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#586E60]">{t.dashboard.windSpeed}</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#111F16] tabular-nums">
                    {Math.round(weather.current.windSpeedKmh)} km/h
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#586E60]">24h Rainfall Total</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#111F16] tabular-nums">
                    {weather.summary.rainfallNext24hMm.toFixed(1)} mm
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#586E60]">48h Rainfall Total</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#111F16] tabular-nums">
                    {weather.summary.rainfallNext48hMm.toFixed(1)} mm
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-xs text-[#607568]">
                Note: Forecast figures represent regional Open-Meteo model estimates, distinct from on-field sensor readings.
              </p>
            </Card>

            <Card className="lg:col-span-7 p-6">
              <h2 className="font-display text-lg font-bold text-[#0F3A26] mb-4">
                {t.weather.hourlyRain}
              </h2>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourlyData} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4ECE6" />
                    <XAxis dataKey="time" interval={3} tick={{ fontSize: 11, fill: '#546A5C' }} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#546A5C' }} />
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
                      dataKey="rainProb"
                      name="Rain Chance (%)"
                      stroke="#0284C7"
                      strokeWidth={2}
                      fill="#0284C7"
                      fillOpacity={0.14}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-6 p-6">
              <h2 className="font-display text-lg font-bold text-[#0F3A26] mb-3">
                {t.weather.alertsTitle}
              </h2>
              <ul className="divide-y divide-[#EDF2EE]">
                {weather.alerts.map((alert) => {
                  const isWarn = alert.severity === 'warning' || alert.severity === 'urgent';
                  return (
                    <li key={alert.title} className="py-3 flex items-start gap-3">
                      {isWarn ? (
                        <AlertTriangle
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            alert.severity === 'urgent' ? 'text-[#B91C1C]' : 'text-[#B45309]'
                          }`}
                        />
                      ) : (
                        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#147A4C]" />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-[#111F16]">{alert.title}</p>
                        <p className="mt-0.5 text-xs text-[#4D6356] leading-relaxed">{alert.detail}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>

            <Card className="lg:col-span-6 p-6">
              <h2 className="font-display text-lg font-bold text-[#0F3A26] mb-3">
                {t.weather.cropGuidanceTitle} ({cropType})
              </h2>
              <ul className="space-y-2.5 text-sm text-[#2D4235] list-disc pl-4">
                {weather.cropGuidance.map((tip) => (
                  <li key={tip} className="leading-relaxed">
                    {tip}
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <Card className="p-6">
            <h2 className="font-display text-lg font-bold text-[#0F3A26] mb-4">
              {t.weather.forecast7Day}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#DCE5DE] text-left text-xs font-medium text-[#5A7062]">
                    <th className="pb-2.5 pr-4">Date</th>
                    <th className="pb-2.5 pr-4">Condition</th>
                    <th className="pb-2.5 pr-4 text-right">High / Low</th>
                    <th className="pb-2.5 pr-4 text-right">Rain Chance</th>
                    <th className="pb-2.5 pr-4 text-right">Precip.</th>
                    <th className="pb-2.5 text-right">Max Wind</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2EE]">
                  {weather.daily.map((day) => (
                    <tr key={day.date} className="hover:bg-[#F7FAF7]">
                      <td className="py-3 pr-4 font-medium text-[#111F16] whitespace-nowrap">
                        {formatShortDate(day.date)}
                      </td>
                      <td className="py-3 pr-4 text-[#3C5446]">{day.condition}</td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {Math.round(day.tempMaxC)}° / {Math.round(day.tempMinC)}°C
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums">
                        {day.rainProbabilityPct}%
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums">
                        {day.precipitationMm.toFixed(1)} mm
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums">
                        {day.windMaxKmh} km/h
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        <Card className="p-10 text-center text-sm text-[#546A5C]">
          {loading ? 'Fetching live Open-Meteo weather forecast…' : 'Search for a farm location above to view forecasts.'}
        </Card>
      )}
    </div>
  );
}
