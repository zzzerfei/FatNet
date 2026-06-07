function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isYesterday(date: Date, now: Date): boolean {
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  return isSameDay(date, yesterday);
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function shouldShowDateSeparator(
  current: Date | undefined,
  previous: Date | null,
): boolean {
  if (!current) return false;
  if (!previous) return true;
  return !isSameDay(current, previous);
}

export function formatDateSeparator(date: Date): string {
  const now = new Date();
  if (isSameDay(date, now)) return '今天';
  if (isYesterday(date, now)) return '昨天';
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if (date.getFullYear() === now.getFullYear()) {
    return `${month}月${day}日`;
  }
  return `${date.getFullYear()}年${month}月${day}日`;
}

export function formatTimestamp(date: Date, isFirstInDay: boolean): string {
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const time = `${hours}:${minutes}`;

  if (!isFirstInDay) return time;

  const now = new Date();
  if (isSameDay(date, now)) return time;
  if (isYesterday(date, now)) return `昨天 ${time}`;

  const month = date.getMonth() + 1;
  const day = date.getDate();
  if (date.getFullYear() === now.getFullYear()) {
    return `${month}月${day}日 ${time}`;
  }
  return `${date.getFullYear()}年${month}月${day}日 ${time}`;
}
