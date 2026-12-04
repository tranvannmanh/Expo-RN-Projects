export function formatViewCount(views: number): string {
  if (views <= 0) {
    return '0 lượt xem';
  }
  if (views >= 1_000_000_000) {
    return `${(views / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B lượt xem`;
  }
  if (views >= 1_000_000) {
    return `${(views / 1_000_000).toFixed(1).replace(/\.0$/, '')}M lượt xem`;
  }
  if (views >= 1_000) {
    return `${(views / 1_000).toFixed(1).replace(/\.0$/, '')}N lượt xem`;
  }
  return `${views} lượt xem`;
}

export function formatSubscribers(count: number): string {
  if (count <= 0) {
    return '';
  }
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M người đăng ký`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1).replace(/\.0$/, '')}N người đăng ký`;
  }
  return `${count} người đăng ký`;
}

export function formatDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) {
    return '';
  }
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);

  const paddedSeconds = String(seconds).padStart(2, '0');
  if (hours > 0) {
    const paddedMinutes = String(minutes).padStart(2, '0');
    return `${hours}:${paddedMinutes}:${paddedSeconds}`;
  }
  return `${minutes}:${paddedSeconds}`;
}

export function formatCompactNumber(value: number): string {
  if (value <= 0) {
    return '0';
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}N`;
  }
  return String(value);
}
