import { Activity, Database, RefreshCw, Wifi } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RoadPanel } from './components/RoadPanel';
import { TrafficMap } from './components/TrafficMap';
import { WeatherPanel } from './components/WeatherPanel';
import { getRuntimeConfig, getTraffic, getWeather } from './services/api';
import type { RoadRecord, RuntimeConfig, StatusFilter, TrafficPayload, WeatherPayload } from './types';
import { formatDateTime } from './utils/format';

export default function App() {
  const [config, setConfig] = useState<RuntimeConfig | null>(null);
  const [traffic, setTraffic] = useState<TrafficPayload | null>(null);
  const [weather, setWeather] = useState<WeatherPayload | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [selectedRoadId, setSelectedRoadId] = useState<string | null>(null);
  const [mapFocusTick, setMapFocusTick] = useState(0);
  const [mapFocusIntent, setMapFocusIntent] = useState<'normal' | 'search'>('normal');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSuccessfulUpdate, setLastSuccessfulUpdate] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [trafficPayload, weatherPayload] = await Promise.all([getTraffic(), getWeather()]);
      setTraffic(trafficPayload);
      setWeather(weatherPayload);
      setLastSuccessfulUpdate(new Date().toISOString());
      setSelectedRoadId((current) => {
        if (current && trafficPayload.roads.some((road) => road.id === current)) {
          return current;
        }
        return trafficPayload.roads[0]?.id ?? null;
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let timer: number | undefined;
    let disposed = false;

    async function boot() {
      try {
        const runtimeConfig = await getRuntimeConfig();
        if (disposed) {
          return;
        }
        setConfig(runtimeConfig);
        await refreshData();
        timer = window.setInterval(refreshData, runtimeConfig.trafficRefreshSeconds * 1000);
      } catch (bootError) {
        if (!disposed) {
          setError(bootError instanceof Error ? bootError.message : String(bootError));
          setLoading(false);
        }
      }
    }

    void boot();
    return () => {
      disposed = true;
      if (timer) {
        window.clearInterval(timer);
      }
    };
  }, [refreshData]);

  const allRoads = traffic?.roads ?? [];
  const selectedRoad = useMemo(
    () => allRoads.find((road) => road.id === selectedRoadId) ?? allRoads[0] ?? null,
    [allRoads, selectedRoadId]
  );

  const filteredRoads = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('zh-CN');
    return allRoads.filter((road) => {
      const matchesFilter = filter === 'all' || road.status === filter;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        road.name.toLocaleLowerCase('zh-CN').includes(normalizedQuery) ||
        (road.direction || '').toLocaleLowerCase('zh-CN').includes(normalizedQuery);
      return matchesFilter && matchesQuery;
    });
  }, [allRoads, filter, query]);

  const notices = [
    error,
    ...(traffic?.errors ?? []),
    ...(weather?.errors ?? [])
  ].filter(Boolean);
  const sourceLabel = getSourceLabel(config, traffic, weather);
  const noticeText = [...new Set(notices)].slice(0, 2).join('；');

  const focusRoad = useCallback((road: RoadRecord, intent: 'normal' | 'search' = 'normal') => {
    setSelectedRoadId(road.id);
    setMapFocusIntent(intent);
    setMapFocusTick((current) => current + 1);
  }, []);

  return (
    <main className="app-shell">
      <aside className="insight-rail">
        <header className="app-header">
          <div>
            <p className="section-kicker">Changchun traffic</p>
            <h1>长春实时路况</h1>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={refreshData}
            title="立即刷新"
            aria-label="立即刷新"
            disabled={loading}
          >
            <RefreshCw size={18} className={loading ? 'spinning' : ''} aria-hidden="true" />
          </button>
        </header>

        <div className="system-strip">
          <span>
            <Wifi size={14} aria-hidden="true" />
            {sourceLabel}
          </span>
          <span>
            <Database size={14} aria-hidden="true" />
            {formatDateTime(lastSuccessfulUpdate || traffic?.updatedAt)}
          </span>
          <span>
            <Activity size={14} aria-hidden="true" />
            {traffic?.summary.total ?? 0} 条道路
          </span>
        </div>

        {notices.length > 0 && (
          <div className="notice-bar" role="status">
            {noticeText}
          </div>
        )}

        <RoadPanel
          roads={filteredRoads}
          allRoads={allRoads}
          summary={traffic?.summary ?? null}
          query={query}
          filter={filter}
          selectedRoadId={selectedRoad?.id ?? null}
          onQueryChange={setQuery}
          onFilterChange={setFilter}
          onSelectRoad={focusRoad}
        />

        <WeatherPanel districts={weather?.districts ?? []} />
      </aside>

      <TrafficMap
        config={config}
        roads={allRoads}
        selectedRoad={selectedRoad}
        focusTick={mapFocusTick}
        focusIntent={mapFocusIntent}
        onSelectRoad={focusRoad}
      />
    </main>
  );
}

function getSourceLabel(config: RuntimeConfig | null, traffic: TrafficPayload | null, weather: WeatherPayload | null) {
  if (!config?.amapJsKey) {
    return '模拟数据';
  }

  if (traffic?.mode === 'live-api' && weather?.mode === 'live-api') {
    return '实时接口';
  }

  if (traffic?.mode === 'fallback-mock' || weather?.mode === 'fallback-mock') {
    return '地图实时/数据模拟';
  }

  return '地图实时';
}
