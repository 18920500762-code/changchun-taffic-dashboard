import type { RuntimeConfig, TrafficPayload, WeatherPayload } from '../types';
import { buildStaticRuntimeConfig, buildStaticTraffic, buildStaticWeather } from './mockData';

export async function getRuntimeConfig(): Promise<RuntimeConfig> {
  try {
    return await fetchJson<RuntimeConfig>('/api/runtime-config');
  } catch {
    return buildStaticRuntimeConfig();
  }
}

export async function getTraffic(): Promise<TrafficPayload> {
  try {
    return await fetchJson<TrafficPayload>('/api/traffic');
  } catch {
    return buildStaticTraffic();
  }
}

export async function getWeather(): Promise<WeatherPayload> {
  try {
    return await fetchJson<WeatherPayload>('/api/weather');
  } catch {
    return buildStaticWeather();
  }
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
