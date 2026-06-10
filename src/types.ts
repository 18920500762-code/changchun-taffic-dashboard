export type TrafficStatus = 'smooth' | 'slow' | 'congested' | 'unknown';

export type SurfaceStatus = 'dry' | 'wet' | 'slippery' | 'ice-risk';

export interface RuntimeConfig {
  city: string;
  center: [number, number];
  amapJsKey: string;
  amapSecurityCode: string;
  trafficRefreshSeconds: number;
  mapTrafficLayerInterval: number;
  dataMode: 'mock' | 'live-api';
}

export interface RoadRecord {
  id: string;
  name: string;
  direction: string | null;
  status: TrafficStatus;
  statusText: string;
  speed: number | null;
  lcodes: string | null;
  angle: number | null;
  polyline: [number, number][];
  updatedAt: string;
  source: string;
}

export interface TrafficSummary {
  total: number;
  smooth: number;
  slow: number;
  congested: number;
  unknown: number;
}

export interface TrafficPayload {
  city: string;
  mode: 'mock' | 'live-api' | 'fallback-mock';
  updatedAt: string;
  refreshSeconds: number;
  roads: RoadRecord[];
  summary: TrafficSummary;
  errors: string[];
}

export interface SurfaceState {
  status: SurfaceStatus;
  label: string;
  level: number;
  color: string;
  note: string;
}

export interface DistrictWeather {
  id: string;
  district: string;
  adcode: string;
  weather: string;
  temperature: number | null;
  humidity: number | null;
  windDirection: string;
  windPower: string;
  reportTime: string;
  surface: SurfaceState;
}

export interface WeatherPayload {
  city: string;
  mode: 'mock' | 'live-api' | 'fallback-mock';
  updatedAt: string;
  refreshSeconds: number;
  districts: DistrictWeather[];
  errors: string[];
}

export type StatusFilter = 'all' | TrafficStatus;
