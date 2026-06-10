import type { TrafficStatus } from '../types';

export function statusTone(status: TrafficStatus) {
  return {
    smooth: 'good',
    slow: 'warn',
    congested: 'danger',
    unknown: 'muted'
  }[status];
}

export function statusLabel(status: TrafficStatus, fallback?: string) {
  if (fallback && fallback !== '未知') {
    return fallback;
  }

  return {
    smooth: '畅通',
    slow: '缓行',
    congested: '拥堵',
    unknown: '未知'
  }[status];
}

export function formatClock(value?: string | null) {
  if (!value) {
    return '--:--:--';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

export function formatDateTime(value?: string | null) {
  if (!value) {
    return '--';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}
