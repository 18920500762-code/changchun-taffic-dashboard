import type { RoadRecord, RuntimeConfig, TrafficPayload, TrafficStatus, WeatherPayload } from '../types';

const cityCenter: [number, number] = [125.3235, 43.8171];

const mockRoadProfiles: Array<{
  name: string;
  direction: string;
  status: TrafficStatus;
  speed: number;
  polyline: [number, number][];
}> = [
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
  }
];

const districts = [
  { district: '南关区', adcode: '220102' },
  { district: '宽城区', adcode: '220103' },
  { district: '朝阳区', adcode: '220104' },
  { district: '二道区', adcode: '220105' },
  { district: '绿园区', adcode: '220106' },
  { district: '双阳区', adcode: '220112' },
  { district: '九台区', adcode: '220113' },
  { district: '农安县', adcode: '220122' },
  { district: '榆树市', adcode: '220182' },
  { district: '德惠市', adcode: '220183' },
  { district: '公主岭市', adcode: '220184' }
];

export function buildStaticRuntimeConfig(): RuntimeConfig {
  return {
    city: '长春市',
    center: cityCenter,
    amapJsKey: '',
    amapSecurityCode: '',
    trafficRefreshSeconds: 60,
    mapTrafficLayerInterval: 180,
    dataMode: 'mock'
  };
}

export function buildStaticTraffic(): TrafficPayload {
  const updatedAt = new Date().toISOString();
  const roads = mockRoadProfiles.map((profile) => {
    const { status, speed } = evolveTraffic(profile);
    return {
      id: `${profile.name}-${profile.direction}`,
      name: profile.name,
      direction: profile.direction,
      status,
      statusText: statusText(status),
      speed,
      lcodes: null,
      angle: null,
      polyline: profile.polyline,
      updatedAt,
      source: 'static-github-pages'
    } satisfies RoadRecord;
  });

  return {
    city: '长春市',
    mode: 'fallback-mock',
    updatedAt,
    refreshSeconds: 60,
    roads: roads.sort((a, b) => severityRank(b.status) - severityRank(a.status)),
    summary: summarizeRoads(roads),
    errors: ['当前为 GitHub Pages 静态演示版，正在展示模拟路况数据。']
  };
}

export function buildStaticWeather(): WeatherPayload {
  const now = new Date();
  const hour = now.getHours();
  const weatherCycle = ['晴', '多云', '阴', '小雨', '阵雨', '多云', '晴'];

  return {
    city: '长春市',
    mode: 'fallback-mock',
    updatedAt: now.toISOString(),
    refreshSeconds: 300,
    districts: districts.map((district, index) => {
      const weather = weatherCycle[(Math.floor(hour / 3) + index) % weatherCycle.length];
      const temperature = Math.round(18 + Math.sin(hour / 24 + index) * 6);
      const humidity = Math.round(52 + ((index * 7 + hour * 3) % 43));
      return {
        id: district.adcode,
        ...district,
        weather,
        temperature,
        humidity,
        windDirection: ['西南', '西北', '南', '东南'][index % 4],
        windPower: `${2 + (index % 4)}级`,
        reportTime: now.toISOString(),
        surface: inferSurface(weather, temperature, humidity)
      };
    }),
    errors: ['当前为 GitHub Pages 静态演示版，正在展示模拟天气数据。']
  };
}

function evolveTraffic(profile: { status: TrafficStatus; speed: number }) {
  const phase = Math.floor(Date.now() / 60000);
  const wave = Math.sin(phase / 4 + profile.speed / 7);
  let status = profile.status;

  if (profile.status === 'congested') {
    status = wave > 0.2 ? 'congested' : 'slow';
  } else if (profile.status === 'slow') {
    status = wave > 0.45 ? 'congested' : wave < -0.45 ? 'smooth' : 'slow';
  } else {
    status = wave > 0.65 ? 'slow' : 'smooth';
  }

  const speed = Math.max(8, Math.round(profile.speed + wave * 5));
  return { status, speed };
}

function summarizeRoads(roads: RoadRecord[]) {
  return roads.reduce(
    (summary, road) => {
      summary[road.status] += 1;
      summary.total += 1;
      return summary;
    },
    { total: 0, smooth: 0, slow: 0, congested: 0, unknown: 0 }
  );
}

function statusText(status: TrafficStatus) {
  return {
    smooth: '畅通',
    slow: '缓行',
    congested: '拥堵',
    unknown: '未知'
  }[status];
}

function severityRank(status: TrafficStatus) {
  return {
    congested: 3,
    slow: 2,
    smooth: 1,
    unknown: 0
  }[status];
}

function inferSurface(weather: string, temperature: number, humidity: number) {
  const hasRain = weather.includes('雨');

  if (hasRain && temperature <= 1) {
    return {
      status: 'ice-risk' as const,
      label: '结冰风险',
      level: 4,
      color: '#f04f4f',
      note: '降水叠加低温，路面可能结冰。'
    };
  }

  if (hasRain) {
    return {
      status: 'slippery' as const,
      label: '湿滑',
      level: 3,
      color: '#f0b441',
      note: '降水导致路面湿滑，建议降低车速。'
    };
  }

  if (humidity >= 85) {
    return {
      status: 'wet' as const,
      label: '潮湿',
      level: 2,
      color: '#50c8a0',
      note: '湿度较高，局部低洼路段可能潮湿。'
    };
  }

  return {
    status: 'dry' as const,
    label: '干燥',
    level: 1,
    color: '#4fce72',
    note: '当前无明显湿滑风险。'
  };
}
