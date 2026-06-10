import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT || 5174);
const serverEntryPath = fileURLToPath(import.meta.url);
const __dirname = path.dirname(serverEntryPath);
const distPath = path.resolve(__dirname, '..', 'dist');
const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === serverEntryPath;
const amapWebServiceKey = process.env.AMAP_WEB_SERVICE_KEY || '';
const forceMockData = process.env.MOCK_DATA === 'true';
const responseCache = new Map();
let amapRequestQueue = Promise.resolve();

const cityCenter = [125.3235, 43.8171];
const trafficRefreshSeconds = 60;
const mapTrafficLayerInterval = 180;

const trafficZones = [
  { name: '人民广场', location: '125.3235,43.8171' },
  { name: '红旗街', location: '125.2898,43.8551' },
  { name: '重庆路', location: '125.3266,43.8924' },
  { name: '南部新城', location: '125.3308,43.7674' },
  { name: '净月', location: '125.4145,43.7904' },
  { name: '经开', location: '125.3962,43.8494' },
  { name: '高新', location: '125.2442,43.8024' },
  { name: '绿园', location: '125.2481,43.8817' },
  { name: '北湖', location: '125.3824,43.9434' }
];

const districts = [
  { name: '南关区', adcode: '220102' },
  { name: '宽城区', adcode: '220103' },
  { name: '朝阳区', adcode: '220104' },
  { name: '二道区', adcode: '220105' },
  { name: '绿园区', adcode: '220106' },
  { name: '双阳区', adcode: '220112' },
  { name: '九台区', adcode: '220113' },
  { name: '农安县', adcode: '220122' },
  { name: '榆树市', adcode: '220182' },
  { name: '德惠市', adcode: '220183' },
  { name: '公主岭市', adcode: '220184' }
];

const mockRoadProfiles = [
  {
    name: '人民大街',
    direction: '北向南',
    status: 'slow',
    speed: 28,
    polyline: [
      [125.3157, 43.925],
      [125.3189, 43.872],
      [125.3231, 43.817],
      [125.3284, 43.755]
    ]
  },
  {
    name: '亚泰大街',
    direction: '南向北',
    status: 'congested',
    speed: 18,
    polyline: [
      [125.3462, 43.735],
      [125.3449, 43.795],
      [125.3406, 43.86],
      [125.3363, 43.935]
    ]
  },
  {
    name: '自由大路',
    direction: '东向西',
    status: 'slow',
    speed: 24,
    polyline: [
      [125.4204, 43.853],
      [125.3608, 43.851],
      [125.3026, 43.849],
      [125.2302, 43.848]
    ]
  },
  {
    name: '解放大路',
    direction: '西向东',
    status: 'congested',
    speed: 16,
    polyline: [
      [125.226, 43.879],
      [125.282, 43.875],
      [125.336, 43.871],
      [125.401, 43.866]
    ]
  },
  {
    name: '卫星路',
    direction: '东向西',
    status: 'smooth',
    speed: 46,
    polyline: [
      [125.432, 43.79],
      [125.368, 43.787],
      [125.298, 43.784],
      [125.222, 43.782]
    ]
  },
  {
    name: '南湖大路',
    direction: '西向东',
    status: 'slow',
    speed: 30,
    polyline: [
      [125.23, 43.842],
      [125.288, 43.838],
      [125.352, 43.835],
      [125.414, 43.832]
    ]
  },
  {
    name: '硅谷大街',
    direction: '南向北',
    status: 'smooth',
    speed: 42,
    polyline: [
      [125.246, 43.758],
      [125.259, 43.801],
      [125.27, 43.844],
      [125.281, 43.895]
    ]
  },
  {
    name: '西安大路',
    direction: '东向西',
    status: 'congested',
    speed: 19,
    polyline: [
      [125.398, 43.902],
      [125.342, 43.899],
      [125.286, 43.897],
      [125.214, 43.895]
    ]
  },
  {
    name: '吉林大路',
    direction: '西向东',
    status: 'slow',
    speed: 27,
    polyline: [
      [125.315, 43.882],
      [125.365, 43.881],
      [125.428, 43.878],
      [125.486, 43.874]
    ]
  },
  {
    name: '景阳大路',
    direction: '东向西',
    status: 'smooth',
    speed: 40,
    polyline: [
      [125.342, 43.914],
      [125.292, 43.914],
      [125.247, 43.912],
      [125.195, 43.909]
    ]
  },
  {
    name: '东盛大街',
    direction: '北向南',
    status: 'slow',
    speed: 31,
    polyline: [
      [125.385, 43.918],
      [125.379, 43.877],
      [125.372, 43.831],
      [125.366, 43.783]
    ]
  },
  {
    name: '青年路',
    direction: '南向北',
    status: 'smooth',
    speed: 44,
    polyline: [
      [125.282, 43.86],
      [125.277, 43.903],
      [125.272, 43.948],
      [125.268, 43.99]
    ]
  },
  {
    name: '东部快速路',
    direction: '北向南',
    status: 'smooth',
    speed: 58,
    polyline: [
      [125.408, 43.945],
      [125.401, 43.887],
      [125.394, 43.826],
      [125.386, 43.762]
    ]
  },
  {
    name: '西部快速路',
    direction: '南向北',
    status: 'slow',
    speed: 34,
    polyline: [
      [125.202, 43.754],
      [125.214, 43.812],
      [125.226, 43.874],
      [125.239, 43.936]
    ]
  },
  {
    name: '南部快速路',
    direction: '西向东',
    status: 'smooth',
    speed: 62,
    polyline: [
      [125.178, 43.763],
      [125.262, 43.758],
      [125.351, 43.755],
      [125.456, 43.752]
    ]
  },
  {
    name: '北部快速路',
    direction: '东向西',
    status: 'slow',
    speed: 36,
    polyline: [
      [125.472, 43.947],
      [125.379, 43.951],
      [125.288, 43.954],
      [125.177, 43.956]
    ]
  },
  {
    name: '长春绕城高速',
    direction: '顺时针',
    status: 'smooth',
    speed: 78,
    polyline: [
      [125.15, 43.77],
      [125.18, 43.97],
      [125.5, 43.96],
      [125.52, 43.77],
      [125.15, 43.77]
    ]
  },
  {
    name: '北远达大街',
    direction: '南向北',
    status: 'smooth',
    speed: 52,
    polyline: [
      [125.366, 43.906],
      [125.378, 43.948],
      [125.392, 43.995],
      [125.405, 44.045]
    ]
  }
];

app.use(cors({ origin: true }));
app.use(express.json());

app.use((req, res, next) => {
  if (shouldUseMockData() || (req.path !== '/api/traffic' && req.path !== '/api/weather')) {
    next();
    return;
  }

  const cacheKey = req.path === '/api/traffic' ? 'traffic' : 'weather';
  const cachedResponse = getCachedResponse(cacheKey);
  if (cachedResponse) {
    res.json(cachedResponse);
    return;
  }

  const originalJson = res.json.bind(res);
  res.json = (payload) => {
    const liveTtl = cacheKey === 'traffic' ? trafficRefreshSeconds : 300;
    const fallbackTtl = 30;
    setCachedResponse(cacheKey, payload, payload?.mode === 'live-api' ? liveTtl : fallbackTtl);
    return originalJson(payload);
  };
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    city: '长春市',
    mode: shouldUseMockData() ? 'mock' : 'live-api',
    time: new Date().toISOString()
  });
});

app.get('/api/runtime-config', (_req, res) => {
  res.json({
    city: '长春市',
    center: cityCenter,
    amapJsKey: process.env.VITE_AMAP_JS_KEY || '',
    amapSecurityCode: process.env.VITE_AMAP_SECURITY_CODE || '',
    trafficRefreshSeconds,
    mapTrafficLayerInterval,
    dataMode: shouldUseMockData() ? 'mock' : 'live-api'
  });
});

app.get('/api/traffic', async (_req, res) => {
  if (shouldUseMockData()) {
    res.json(buildMockTraffic('mock'));
    return;
  }

  try {
    const roads = await fetchAmapTraffic();
    if (roads.length === 0) {
      res.json({
        ...buildMockTraffic('fallback-mock'),
        errors: ['高德交通态势接口返回为空，已切换到模拟数据。']
      });
      return;
    }

    const updatedAt = new Date().toISOString();
    res.json({
      city: '长春市',
      mode: 'live-api',
      updatedAt,
      refreshSeconds: trafficRefreshSeconds,
      roads,
      summary: summarizeRoads(roads),
      errors: []
    });
  } catch (error) {
    res.json({
      ...buildMockTraffic('fallback-mock'),
      errors: [`高德交通态势接口请求失败：${toErrorMessage(error)}`]
    });
  }
});

app.get('/api/weather', async (_req, res) => {
  if (shouldUseMockData()) {
    res.json(buildMockWeather('mock'));
    return;
  }

  try {
    const records = await fetchAmapWeather();
    if (records.length === 0) {
      res.json({
        ...buildMockWeather('fallback-mock'),
        errors: ['高德天气接口返回为空，已切换到模拟数据。']
      });
      return;
    }

    res.json({
      city: '长春市',
      mode: 'live-api',
      updatedAt: new Date().toISOString(),
      refreshSeconds: 300,
      districts: records,
      errors: []
    });
  } catch (error) {
    res.json({
      ...buildMockWeather('fallback-mock'),
      errors: [`高德天气接口请求失败：${toErrorMessage(error)}`]
    });
  }
});

if (fs.existsSync(path.join(distPath, 'index.html'))) {
  app.use(express.static(distPath));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      res.sendFile(path.join(distPath, 'index.html'));
      return;
    }
    next();
  });
}

export default app;

if (process.env.VERCEL !== '1' && isDirectRun) {
  app.listen(port, () => {
    console.log(`Changchun traffic API listening at http://127.0.0.1:${port}`);
  });
}

function shouldUseMockData() {
  return forceMockData || !amapWebServiceKey;
}

function getCachedResponse(key) {
  const cached = responseCache.get(key);
  if (!cached || cached.expiresAt <= Date.now()) {
    responseCache.delete(key);
    return null;
  }
  return cached.payload;
}

function setCachedResponse(key, payload, ttlSeconds) {
  responseCache.set(key, {
    payload,
    expiresAt: Date.now() + ttlSeconds * 1000
  });
}

async function fetchAmapTraffic() {
  const batches = await Promise.all(
    trafficZones.map(async (zone) => {
      const url = new URL('https://restapi.amap.com/v3/traffic/status/circle');
      url.searchParams.set('key', amapWebServiceKey);
      url.searchParams.set('location', zone.location);
      url.searchParams.set('radius', '4999');
      url.searchParams.set('level', '5');
      url.searchParams.set('extensions', 'all');
      const payload = await fetchAmapJson(url);
      ensureAmapSuccess(payload, `${zone.name}交通态势`);
      return payload?.trafficinfo?.roads || [];
    })
  );

  const records = batches.flat().map(normalizeAmapRoad).filter(isObservableTrafficRecord);
  return dedupeRoads(records);
}

async function fetchAmapWeather() {
  const results = await Promise.all(
    districts.map(async (district) => {
      const url = new URL('https://restapi.amap.com/v3/weather/weatherInfo');
      url.searchParams.set('key', amapWebServiceKey);
      url.searchParams.set('city', district.adcode);
      url.searchParams.set('extensions', 'base');
      const payload = await fetchAmapJson(url);
      ensureAmapSuccess(payload, `${district.name}天气`);
      const live = payload?.lives?.[0];
      if (!live) {
        return null;
      }

      const temperature = parseNumber(live.temperature);
      const humidity = parseNumber(live.humidity);
      return {
        id: district.adcode,
        district: district.name,
        adcode: district.adcode,
        weather: live.weather || '未知',
        temperature,
        humidity,
        windDirection: live.winddirection || '未知',
        windPower: live.windpower || '未知',
        reportTime: live.reporttime || new Date().toISOString(),
        surface: inferSurface(live.weather, temperature, humidity)
      };
    })
  );

  return results.filter(Boolean);
}

function fetchAmapJson(url) {
  return enqueueAmapRequest(async () => {
    const payload = await fetchJson(url);
    if (payload?.status !== '1' && payload?.infocode === '10021') {
      await sleep(1500);
      return fetchJson(url);
    }
    return payload;
  });
}

function enqueueAmapRequest(task) {
  const run = amapRequestQueue
    .catch(() => undefined)
    .then(async () => {
      await sleep(450);
      return task();
    });

  amapRequestQueue = run.then(
    () => undefined,
    () => undefined
  );

  return run;
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function ensureAmapSuccess(payload, label) {
  if (payload?.status !== '1') {
    const info = payload?.info || '未知错误';
    const infocode = payload?.infocode ? ` (${payload.infocode})` : '';
    throw new Error(`${label}接口返回失败：${info}${infocode}`);
  }
}

function normalizeAmapRoad(road, index) {
  const { status, statusText } = normalizeTrafficStatus(road?.status);
  const polyline = parsePolyline(road?.polyline);
  const name = road?.name || `未命名道路-${index + 1}`;
  const direction = road?.direction || null;

  return {
    id: [name, direction, road?.lcodes || index].filter(Boolean).join('-'),
    name,
    direction,
    status,
    statusText,
    speed: parseNumber(road?.speed),
    lcodes: road?.lcodes || null,
    angle: parseNumber(road?.angle),
    polyline,
    updatedAt: new Date().toISOString(),
    source: 'amap-traffic-status'
  };
}

function isObservableTrafficRecord(road) {
  return Boolean(road && road.status !== 'unknown' && Number.isFinite(road.speed));
}

function normalizeTrafficStatus(rawStatus) {
  const normalized = String(rawStatus ?? '').trim();
  if (normalized === 'smooth') {
    return { status: 'smooth', statusText: '畅通' };
  }
  if (normalized === 'slow') {
    return { status: 'slow', statusText: '缓行' };
  }
  if (normalized === 'congested') {
    return { status: 'congested', statusText: '拥堵' };
  }
  if (normalized === '1' || normalized.includes('畅通')) {
    return { status: 'smooth', statusText: '畅通' };
  }
  if (normalized === '2' || normalized.includes('缓行')) {
    return { status: 'slow', statusText: '缓行' };
  }
  if (normalized === '3' || normalized === '4' || normalized.includes('拥堵') || normalized.includes('严重')) {
    return { status: 'congested', statusText: normalized.includes('严重') ? '严重拥堵' : '拥堵' };
  }
  return { status: 'unknown', statusText: '未知' };
}

function parsePolyline(polyline) {
  if (!polyline || typeof polyline !== 'string') {
    return [];
  }

  return polyline
    .split(';')
    .map((point) => point.split(',').map(Number))
    .filter(([lng, lat]) => Number.isFinite(lng) && Number.isFinite(lat));
}

function dedupeRoads(roads) {
  const byKey = new Map();
  for (const road of roads) {
    const key = road.id;
    const current = byKey.get(key);
    if (!current || severityRank(road.status) > severityRank(current.status)) {
      byKey.set(key, road);
    }
  }

  return [...byKey.values()].sort((a, b) => {
    const severity = severityRank(b.status) - severityRank(a.status);
    if (severity !== 0) {
      return severity;
    }
    return (a.speed ?? 999) - (b.speed ?? 999);
  });
}

function buildMockTraffic(mode) {
  const updatedAt = new Date().toISOString();
  const roads = mockRoadProfiles
    .map((profile, index) => {
      const { status, speed } = evolveTraffic(profile, index);
      const { statusText } = normalizeTrafficStatus(status);
      return {
        id: `${profile.name}-${profile.direction}`,
        name: profile.name,
        direction: profile.direction,
        status,
        statusText,
        speed,
        lcodes: null,
        angle: null,
        polyline: profile.polyline,
        updatedAt,
        source: 'mock-traffic'
      };
    })
    .sort((a, b) => {
      const severity = severityRank(b.status) - severityRank(a.status);
      if (severity !== 0) {
        return severity;
      }
      return (a.speed ?? 999) - (b.speed ?? 999);
    });

  return {
    city: '长春市',
    mode,
    updatedAt,
    refreshSeconds: trafficRefreshSeconds,
    roads,
    summary: summarizeRoads(roads),
    errors: mode === 'mock' ? [] : ['当前未获取到真实路况，页面正在展示模拟数据。']
  };
}

function evolveTraffic(profile, index) {
  const phase = Math.floor(Date.now() / 60000);
  const wave = Math.sin(phase / 4 + index * 1.13);
  let status = profile.status;

  if (profile.status === 'congested') {
    status = wave > 0.35 ? 'congested' : 'slow';
  } else if (profile.status === 'slow') {
    status = wave > 0.55 ? 'congested' : wave < -0.45 ? 'smooth' : 'slow';
  } else {
    status = wave > 0.7 ? 'slow' : 'smooth';
  }

  const targetSpeed = {
    smooth: profile.speed + 8,
    slow: Math.min(profile.speed, 34),
    congested: Math.min(profile.speed, 18)
  }[status];
  const speed = Math.max(8, Math.round(targetSpeed + wave * 4));

  return { status, speed };
}

function buildMockWeather(mode) {
  const now = new Date();
  const hour = now.getHours();
  const weatherCycle = ['晴', '多云', '阴', '小雨', '阵雨', '多云', '晴'];
  const records = districts.map((district, index) => {
    const weather = weatherCycle[(Math.floor(hour / 3) + index) % weatherCycle.length];
    const temperature = Math.round(18 + Math.sin(hour / 24 + index) * 6);
    const humidity = Math.round(52 + ((index * 7 + hour * 3) % 43));

    return {
      id: district.adcode,
      district: district.name,
      adcode: district.adcode,
      weather,
      temperature,
      humidity,
      windDirection: ['西南', '西北', '南', '东南'][index % 4],
      windPower: `${2 + (index % 4)}级`,
      reportTime: now.toISOString(),
      surface: inferSurface(weather, temperature, humidity)
    };
  });

  return {
    city: '长春市',
    mode,
    updatedAt: now.toISOString(),
    refreshSeconds: 300,
    districts: records,
    errors: mode === 'mock' ? [] : ['当前未获取到真实天气，页面正在展示模拟数据。']
  };
}

function inferSurface(weather = '', temperature, humidity) {
  const text = String(weather);
  const hasRain = text.includes('雨');
  const hasSnow = text.includes('雪') || text.includes('冻');
  const temp = Number.isFinite(temperature) ? temperature : 10;
  const hum = Number.isFinite(humidity) ? humidity : 50;

  if ((hasRain || hasSnow) && temp <= 1) {
    return {
      status: 'ice-risk',
      label: '结冰风险',
      level: 4,
      color: '#f04f4f',
      note: '降水叠加低温，路面可能结冰。'
    };
  }
  if (hasSnow || hasRain) {
    return {
      status: 'slippery',
      label: '湿滑',
      level: 3,
      color: '#f0b441',
      note: '降水导致路面湿滑，建议降低车速。'
    };
  }
  if (hum >= 85) {
    return {
      status: 'wet',
      label: '潮湿',
      level: 2,
      color: '#50c8a0',
      note: '湿度较高，局部低洼路段可能潮湿。'
    };
  }
  return {
    status: 'dry',
    label: '干燥',
    level: 1,
    color: '#4fce72',
    note: '当前无明显湿滑风险。'
  };
}

function summarizeRoads(roads) {
  const summary = {
    total: roads.length,
    smooth: 0,
    slow: 0,
    congested: 0,
    unknown: 0
  };

  for (const road of roads) {
    summary[road.status] = (summary[road.status] || 0) + 1;
  }

  return summary;
}

function severityRank(status) {
  return {
    congested: 3,
    slow: 2,
    smooth: 1,
    unknown: 0
  }[status] ?? 0;
}

function parseNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toErrorMessage(error) {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
