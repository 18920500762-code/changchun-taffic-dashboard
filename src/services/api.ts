import type { RuntimeConfig, TrafficPayload, WeatherPayload } from '../types';

export async function getRuntimeConfig(): Promise<RuntimeConfig> {
  return fetchJson<RuntimeConfig>('/api/runtime-config');
}

export async function getTraffic(): Promise<TrafficPayload> {
  return fetchJson<TrafficPayload>('/api/traffic');
}

export async function getWeather(): Promise<WeatherPayload> {
  return fetchJson<WeatherPayload>('/api/weather');
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`${url} 请求失败：HTTP ${response.status}`);
  }

  return (await response.json()) as T;
}
