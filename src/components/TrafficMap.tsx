import { LocateFixed, MapPin, Navigation, Timer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { RoadRecord, RuntimeConfig, TrafficStatus } from '../types';
import { formatClock, statusLabel, statusTone } from '../utils/format';

declare global {
  interface Window {
    AMap?: any;
    _AMapSecurityConfig?: {
      securityJsCode?: string;
    };
  }
}

interface TrafficMapProps {
  config: RuntimeConfig | null;
  roads: RoadRecord[];
  selectedRoad: RoadRecord | null;
  onSelectRoad: (road: RoadRecord) => void;
}

const statusColors: Record<TrafficStatus, string> = {
  smooth: '#44d36d',
  slow: '#f0bc42',
  congested: '#f05252',
  unknown: '#8e98a8'
};

export function TrafficMap({ config, roads, selectedRoad, onSelectRoad }: TrafficMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const trafficLayerRef = useRef<any>(null);
  const highlightRef = useRef<any>(null);
  const [mapState, setMapState] = useState<'mock' | 'loading' | 'ready' | 'failed'>('mock');

  const amapKey = config?.amapJsKey || import.meta.env.VITE_AMAP_JS_KEY || '';
  const securityCode = config?.amapSecurityCode || import.meta.env.VITE_AMAP_SECURITY_CODE || '';

  useEffect(() => {
    if (!amapKey || !containerRef.current) {
      setMapState('mock');
      return;
    }

    let disposed = false;
    setMapState('loading');

    loadAmap(amapKey, securityCode)
      .then(() => {
        if (disposed || !containerRef.current || !window.AMap) {
          return;
        }

        const map = new window.AMap.Map(containerRef.current, {
          center: config?.center ?? [125.3235, 43.8171],
          zoom: 11.2,
          viewMode: '2D',
          resizeEnable: true,
          mapStyle: 'amap://styles/dark'
        });

        const trafficLayer = new window.AMap.TileLayer.Traffic({
          zIndex: 12,
          autoRefresh: true,
          interval: config?.mapTrafficLayerInterval ?? 180
        });
        map.add(trafficLayer);

        if (window.AMap.Scale) {
          map.addControl(new window.AMap.Scale());
        }
        if (window.AMap.ToolBar) {
          map.addControl(
            new window.AMap.ToolBar({
              position: {
                top: '84px',
                right: '18px'
              }
            })
          );
        }

        mapRef.current = map;
        trafficLayerRef.current = trafficLayer;
        setMapState('ready');
      })
      .catch(() => {
        if (!disposed) {
          setMapState('failed');
        }
      });

    return () => {
      disposed = true;
      if (mapRef.current) {
        mapRef.current.destroy();
        mapRef.current = null;
        trafficLayerRef.current = null;
        highlightRef.current = null;
      }
    };
  }, [amapKey, securityCode, config?.center, config?.mapTrafficLayerInterval]);

  useEffect(() => {
    if (mapState !== 'ready' || !mapRef.current || !window.AMap) {
      return;
    }

    if (highlightRef.current) {
      mapRef.current.remove(highlightRef.current);
      highlightRef.current = null;
    }

    if (!selectedRoad?.polyline?.length) {
      return;
    }

    const polyline = new window.AMap.Polyline({
      path: selectedRoad.polyline,
      strokeColor: statusColors[selectedRoad.status],
      strokeOpacity: 0.95,
      strokeWeight: 8,
      strokeStyle: 'solid',
      lineJoin: 'round',
      zIndex: 30
    });

    highlightRef.current = polyline;
    mapRef.current.add(polyline);
    mapRef.current.setFitView([polyline], false, [90, 90, 90, 90], 12);
  }, [mapState, selectedRoad]);

  const showMockMap = mapState === 'mock' || mapState === 'failed';

  return (
    <section className="map-stage" aria-label="长春实时路况地图">
      <div className="map-toolbar">
        <div>
          <p className="section-kicker">Live map</p>
          <h1>长春实时路况监测平台</h1>
        </div>
        <div className="map-badges">
          <span className="mode-badge">{mapState === 'ready' ? '高德实时图层' : '模拟路网'}</span>
          <span className="time-badge">
            <Timer size={14} aria-hidden="true" />
            {formatClock(selectedRoad?.updatedAt)}
          </span>
        </div>
      </div>

      <div className="map-canvas">
        <div ref={containerRef} className={showMockMap ? 'amap-host hidden' : 'amap-host'} />
        {mapState === 'loading' && <div className="map-loading">地图加载中</div>}
        {showMockMap && <MockTrafficMap roads={roads} selectedRoad={selectedRoad} onSelectRoad={onSelectRoad} />}
      </div>

      <div className="map-legend" aria-label="地图颜色图例">
        <LegendItem status="smooth" label="畅通" />
        <LegendItem status="slow" label="缓行" />
        <LegendItem status="congested" label="拥堵" />
      </div>

      {selectedRoad && (
        <aside className="map-detail" aria-label="选中道路详情">
          <div className="detail-title">
            <MapPin size={16} aria-hidden="true" />
            <strong>{selectedRoad.name}</strong>
          </div>
          <div className="detail-grid">
            <span>方向</span>
            <strong>{selectedRoad.direction || '未知'}</strong>
            <span>状态</span>
            <strong className={statusTone(selectedRoad.status)}>{statusLabel(selectedRoad.status, selectedRoad.statusText)}</strong>
            <span>速度</span>
            <strong>{selectedRoad.speed == null ? '--' : `${selectedRoad.speed} km/h`}</strong>
            <span>更新</span>
            <strong>{formatClock(selectedRoad.updatedAt)}</strong>
          </div>
        </aside>
      )}
    </section>
  );
}

function MockTrafficMap({
  roads,
  selectedRoad,
  onSelectRoad
}: {
  roads: RoadRecord[];
  selectedRoad: RoadRecord | null;
  onSelectRoad: (road: RoadRecord) => void;
}) {
  const projectedRoads = useMemo(
    () =>
      roads
        .filter((road) => road.polyline?.length > 1)
        .map((road) => ({
          road,
          d: toSvgPath(road.polyline)
        })),
    [roads]
  );

  return (
    <div className="mock-map">
      <svg viewBox="0 0 1000 700" role="img" aria-label="长春路网示意地图">
        <defs>
          <pattern id="mapGrid" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="1000" height="700" fill="#111315" />
        <rect width="1000" height="700" fill="url(#mapGrid)" />
        <path
          d="M180,100 C130,225 118,472 210,598 C340,690 682,660 812,555 C910,455 896,206 808,115 C682,32 318,38 180,100 Z"
          fill="#181b1d"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="2"
        />
        <DistrictLabel x={460} y={142} label="宽城" />
        <DistrictLabel x={380} y={315} label="朝阳" />
        <DistrictLabel x={560} y={320} label="南关" />
        <DistrictLabel x={675} y={338} label="二道" />
        <DistrictLabel x={272} y={362} label="绿园" />
        <DistrictLabel x={598} y={560} label="净月" />

        {projectedRoads.map(({ road, d }) => (
          <g key={road.id}>
            {road.id === selectedRoad?.id && (
              <path d={d} fill="none" stroke="rgba(255,255,255,0.92)" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
            )}
            <path
              d={d}
              fill="none"
              stroke={statusColors[road.status]}
              strokeWidth={road.id === selectedRoad?.id ? 8 : 6}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={road.id === selectedRoad?.id ? 1 : 0.86}
              className="mock-road-path"
              onClick={() => onSelectRoad(road)}
            />
          </g>
        ))}
      </svg>
      <button type="button" className="locate-button" title="定位长春中心" aria-label="定位长春中心">
        <LocateFixed size={18} aria-hidden="true" />
      </button>
      <div className="compass" aria-hidden="true">
        <Navigation size={18} />
      </div>
    </div>
  );
}

function DistrictLabel({ x, y, label }: { x: number; y: number; label: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r="4" fill="#d8ded7" />
      <text x={x + 10} y={y + 4} fill="rgba(236,241,236,0.72)" fontSize="18">
        {label}
      </text>
    </g>
  );
}

function LegendItem({ status, label }: { status: TrafficStatus; label: string }) {
  return (
    <span>
      <i style={{ backgroundColor: statusColors[status] }} />
      {label}
    </span>
  );
}

function toSvgPath(polyline: [number, number][]) {
  return polyline
    .map(([lng, lat], index) => {
      const [x, y] = projectPoint(lng, lat);
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

function projectPoint(lng: number, lat: number): [number, number] {
  const minLng = 125.13;
  const maxLng = 125.54;
  const minLat = 43.72;
  const maxLat = 44.06;
  const x = ((lng - minLng) / (maxLng - minLng)) * 1000;
  const y = (1 - (lat - minLat) / (maxLat - minLat)) * 700;
  return [clamp(x, 20, 980), clamp(y, 24, 676)];
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function loadAmap(key: string, securityCode?: string) {
  if (window.AMap) {
    return Promise.resolve();
  }

  if (securityCode) {
    window._AMapSecurityConfig = {
      securityJsCode: securityCode
    };
  }

  const existing = document.getElementById('amap-script') as HTMLScriptElement | null;
  if (existing) {
    return new Promise<void>((resolve, reject) => {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('高德地图脚本加载失败')), { once: true });
    });
  }

  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.id = 'amap-script';
    script.async = true;
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(
      key
    )}&plugin=AMap.Scale,AMap.ToolBar,AMap.TileLayer.Traffic`;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('高德地图脚本加载失败'));
    document.head.appendChild(script);
  });
}
