import type { LocationSearchResult, WeatherForecastData } from '../../types/index.js';

const FORECAST_BASE = process.env.OPEN_METEO_FORECAST_URL || 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_BASE = process.env.OPEN_METEO_GEOCODING_URL || 'https://geocoding-api.open-meteo.com/v1/search';

export function describeWeatherCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code === 1) return 'Mainly Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 55) return 'Light Drizzle';
  if (code >= 61 && code <= 65) return 'Rain';
  if (code >= 66 && code <= 67) return 'Freezing Rain';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 95 && code <= 99) return 'Thunderstorm';
  return 'Partly Cloudy';
}

export function deriveWeatherAlerts(
  summary: WeatherForecastData['summary'],
  current: WeatherForecastData['current']
): WeatherForecastData['alerts'] {
  const alerts: WeatherForecastData['alerts'] = [];

  if (summary.rainfallNext24hMm >= 15) {
    alerts.push({
      severity: 'urgent',
      title: 'Heavy Rainfall Forecast (Next 24h)',
      detail: `Approx. ${summary.rainfallNext24hMm.toFixed(1)} mm of rain expected. Postpone irrigation, check field drainage, and avoid spraying.`,
    });
  } else if (summary.rainfallNext24hMm >= 6 || summary.maxRainProbability24h >= 70) {
    alerts.push({
      severity: 'warning',
      title: 'Significant Rain Likely',
      detail: `Up to ${summary.rainfallNext24hMm.toFixed(1)} mm expected (${summary.maxRainProbability24h}% chance). Consider holding off on irrigation.`,
    });
  }

  if (current.temperatureC >= 36) {
    alerts.push({
      severity: 'warning',
      title: 'Heat Stress Advisory',
      detail: `Current temperature is ${Math.round(current.temperatureC)}°C. Schedule watering during early morning or evening hours and mulch soil if possible.`,
    });
  }

  if (summary.avgHumidityNext24h >= 82 && current.temperatureC >= 18) {
    alerts.push({
      severity: 'warning',
      title: 'High Humidity — Disease Watch',
      detail: `High ambient humidity (~${Math.round(summary.avgHumidityNext24h)}%) increases leaf blight and fungal risk. Ensure canopy airflow and avoid wetting leaves.`,
    });
  }

  if (current.windSpeedKmh >= 28) {
    alerts.push({
      severity: 'info',
      title: 'Strong Wind Advisory',
      detail: `Wind speed around ${Math.round(current.windSpeedKmh)} km/h may increase evaporation and drift during foliar applications.`,
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      severity: 'info',
      title: 'Favorable Field Conditions',
      detail: 'No severe weather warnings derived from the current forecast window.',
    });
  }

  return alerts;
}

export function deriveCropWeatherGuidance(
  cropType: string,
  summary: WeatherForecastData['summary'],
  current: WeatherForecastData['current']
): string[] {
  const tips: string[] = [];

  if (summary.rainfallNext24hMm >= 6) {
    tips.push(`For ${cropType}: delay planned irrigation and inspect bunds or channels for excess runoff.`);
  } else if (current.temperatureC >= 33) {
    tips.push(`For ${cropType}: elevated daytime warmth increases soil moisture loss; inspect topsoil at dawn.`);
  } else {
    tips.push(`For ${cropType}: weather is mild for routine scouting, pruning, and base-level watering checks.`);
  }

  if (summary.avgHumidityNext24h >= 78) {
    tips.push(`Elevated humidity favors leaf-borne pathogens—scout lower leaves of ${cropType} for spots or yellowing.`);
  } else {
    tips.push('Moderate humidity supports healthy leaf drying after morning dew.');
  }

  return tips;
}

export async function searchLocations(query: string): Promise<LocationSearchResult[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const url = `${GEOCODING_BASE}?name=${encodeURIComponent(clean)}&count=6&language=en&format=json`;
  const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!resp.ok) {
    throw new Error(`Geocoding service responded with status ${resp.status}`);
  }
  const data = (await resp.json()) as {
    results?: Array<{
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }>;
  };

  return (data.results ?? []).map((item) => ({
    name: item.name,
    region: item.admin1 ?? '',
    country: item.country ?? '',
    latitude: item.latitude,
    longitude: item.longitude,
  }));
}

export async function fetchOpenMeteoForecast(params: {
  latitude: number;
  longitude: number;
  locationName: string;
  cropType?: string;
}): Promise<WeatherForecastData> {
  const query = new URLSearchParams({
    latitude: String(params.latitude),
    longitude: String(params.longitude),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m',
    hourly: 'temperature_2m,relative_humidity_2m,precipitation_probability,precipitation',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max',
    timezone: 'auto',
    forecast_days: '7',
  });

  const resp = await fetch(`${FORECAST_BASE}?${query.toString()}`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!resp.ok) {
    throw new Error(`Open-Meteo returned HTTP ${resp.status}`);
  }

  const json = (await resp.json()) as {
    current: {
      temperature_2m: number;
      relative_humidity_2m: number;
      apparent_temperature: number;
      precipitation: number;
      weather_code: number;
      wind_speed_10m: number;
    };
    hourly: {
      time: string[];
      temperature_2m: number[];
      relative_humidity_2m: number[];
      precipitation_probability: Array<number | null>;
      precipitation: number[];
    };
    daily: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      precipitation_sum: number[];
      precipitation_probability_max: Array<number | null>;
      wind_speed_10m_max: number[];
    };
  };

  const current: WeatherForecastData['current'] = {
    temperatureC: json.current.temperature_2m,
    apparentTemperatureC: json.current.apparent_temperature,
    humidityPct: json.current.relative_humidity_2m,
    precipitationMm: json.current.precipitation,
    windSpeedKmh: json.current.wind_speed_10m,
    weatherCode: json.current.weather_code,
    condition: describeWeatherCode(json.current.weather_code),
  };

  // Pick next 24 and 48 hourly entries
  const slice24 = json.hourly.time.slice(0, 24);
  const slice48Rain = json.hourly.precipitation.slice(0, 48);
  const rain24 = json.hourly.precipitation.slice(0, 24).reduce((s, v) => s + (v || 0), 0);
  const rain48 = slice48Rain.reduce((s, v) => s + (v || 0), 0);
  const maxProb24 = Math.max(
    0,
    ...json.hourly.precipitation_probability.slice(0, 24).map((v) => v ?? 0)
  );
  const avgHum24 =
    json.hourly.relative_humidity_2m.slice(0, 24).reduce((s, v) => s + (v || 0), 0) /
    Math.max(1, Math.min(24, json.hourly.relative_humidity_2m.length));

  const summary: WeatherForecastData['summary'] = {
    rainfallNext24hMm: Math.round(rain24 * 10) / 10,
    rainfallNext48hMm: Math.round(rain48 * 10) / 10,
    maxRainProbability24h: Math.round(maxProb24),
    avgHumidityNext24h: Math.round(avgHum24),
  };

  const daily = json.daily.time.map((date, i) => ({
    date,
    weatherCode: json.daily.weather_code[i] ?? 1,
    condition: describeWeatherCode(json.daily.weather_code[i] ?? 1),
    tempMaxC: json.daily.temperature_2m_max[i] ?? 0,
    tempMinC: json.daily.temperature_2m_min[i] ?? 0,
    precipitationMm: Math.round((json.daily.precipitation_sum[i] ?? 0) * 10) / 10,
    rainProbabilityPct: Math.round(json.daily.precipitation_probability_max[i] ?? 0),
    windMaxKmh: Math.round(json.daily.wind_speed_10m_max[i] ?? 0),
  }));

  const hourlyNext24h = slice24.map((time, i) => ({
    time,
    tempC: json.hourly.temperature_2m[i] ?? current.temperatureC,
    rainProbabilityPct: json.hourly.precipitation_probability[i] ?? 0,
    precipitationMm: json.hourly.precipitation[i] ?? 0,
    humidityPct: json.hourly.relative_humidity_2m[i] ?? current.humidityPct,
  }));

  return {
    locationName: params.locationName,
    latitude: params.latitude,
    longitude: params.longitude,
    fetchedAt: new Date().toISOString(),
    source: 'open-meteo',
    current,
    summary,
    daily,
    hourlyNext24h,
    alerts: deriveWeatherAlerts(summary, current),
    cropGuidance: deriveCropWeatherGuidance(params.cropType ?? 'Tomato', summary, current),
  };
}
