import { CloudRain, Droplets, Thermometer, Wind } from 'lucide-react';
import type { DistrictWeather } from '../types';
import { formatClock } from '../utils/format';

interface WeatherPanelProps {
  districts: DistrictWeather[];
}

export function WeatherPanel({ districts }: WeatherPanelProps) {
  const sortedDistricts = [...districts].sort((a, b) => b.surface.level - a.surface.level);

  return (
    <section className="panel weather-panel" aria-label="长春各区天气和路面潮湿情况">
      <div className="panel-heading">
        <div>
          <p className="section-kicker">Weather surface</p>
          <h2>
            <CloudRain size={18} aria-hidden="true" />
            天气与路面
          </h2>
        </div>
        <span className="panel-count">{districts.length} 区县</span>
      </div>

      <div className="weather-list">
        {sortedDistricts.map((item) => (
          <article className="weather-row" key={item.id}>
            <span className="surface-line" style={{ backgroundColor: item.surface.color }} aria-hidden="true" />
            <div className="weather-primary">
              <div className="district-line">
                <strong>{item.district}</strong>
                <span>{item.weather}</span>
              </div>
              <div className="weather-meta">
                <span>
                  <Thermometer size={13} aria-hidden="true" />
                  {item.temperature ?? '--'}℃
                </span>
                <span>
                  <Droplets size={13} aria-hidden="true" />
                  {item.humidity ?? '--'}%
                </span>
                <span>
                  <Wind size={13} aria-hidden="true" />
                  {item.windDirection}{item.windPower}
                </span>
              </div>
            </div>
            <div className="surface-cell">
              <strong>{item.surface.label}</strong>
              <span>{formatClock(item.reportTime)}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
