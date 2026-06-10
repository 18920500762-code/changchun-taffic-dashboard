import { AlertTriangle, Gauge, Route, Search } from 'lucide-react';
import type { RoadRecord, StatusFilter, TrafficStatus, TrafficSummary } from '../types';
import { formatClock, statusLabel, statusTone } from '../utils/format';

interface RoadPanelProps {
  roads: RoadRecord[];
  allRoads: RoadRecord[];
  summary: TrafficSummary | null;
  query: string;
  filter: StatusFilter;
  selectedRoadId: string | null;
  onQueryChange: (value: string) => void;
  onFilterChange: (value: StatusFilter) => void;
  onSelectRoad: (road: RoadRecord) => void;
}

const filters: Array<{ key: StatusFilter; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'congested', label: '拥堵' },
  { key: 'slow', label: '缓行' },
  { key: 'smooth', label: '畅通' }
];

export function RoadPanel({
  roads,
  allRoads,
  summary,
  query,
  filter,
  selectedRoadId,
  onQueryChange,
  onFilterChange,
  onSelectRoad
}: RoadPanelProps) {
  return (
    <section className="panel road-panel" aria-label="长春道路拥堵情况">
      <div className="panel-heading">
        <div>
          <p className="section-kicker">Road status</p>
          <h2>
            <Route size={18} aria-hidden="true" />
            道路拥堵情况
          </h2>
        </div>
        <span className="panel-count">{summary?.total ?? allRoads.length} 条</span>
      </div>

      <div className="summary-strip" aria-label="道路状态汇总">
        <Metric tone="danger" label="拥堵" value={summary?.congested ?? 0} />
        <Metric tone="warn" label="缓行" value={summary?.slow ?? 0} />
        <Metric tone="good" label="畅通" value={summary?.smooth ?? 0} />
      </div>

      <label className="search-box">
        <Search size={16} aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="搜索道路名"
          aria-label="搜索道路名"
        />
      </label>

      <div className="segmented" role="tablist" aria-label="道路状态筛选">
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            className={filter === item.key ? 'active' : ''}
            onClick={() => onFilterChange(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="road-list" aria-live="polite">
        {roads.length === 0 ? (
          <div className="empty-state">
            <AlertTriangle size={18} aria-hidden="true" />
            未找到匹配道路
          </div>
        ) : (
          roads.map((road) => (
            <RoadRow
              key={road.id}
              road={road}
              selected={road.id === selectedRoadId}
              onClick={() => onSelectRoad(road)}
            />
          ))
        )}
      </div>
    </section>
  );
}

function Metric({ label, value, tone }: { label: string; value: number; tone: 'danger' | 'warn' | 'good' }) {
  return (
    <div className={`metric metric-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function RoadRow({ road, selected, onClick }: { road: RoadRecord; selected: boolean; onClick: () => void }) {
  const tone = statusTone(road.status);

  return (
    <button type="button" className={`road-row ${selected ? 'selected' : ''}`} onClick={onClick}>
      <span className={`status-bar ${tone}`} aria-hidden="true" />
      <span className="road-main">
        <span className="road-name">{road.name}</span>
        <span className="road-meta">
          {road.direction || '方向未知'} · {formatClock(road.updatedAt)}
        </span>
      </span>
      <span className={`status-chip ${tone}`}>{statusLabel(road.status, road.statusText)}</span>
      <span className="speed-cell">
        <Gauge size={14} aria-hidden="true" />
        {road.speed == null ? '--' : road.speed}
        <small>km/h</small>
      </span>
    </button>
  );
}
