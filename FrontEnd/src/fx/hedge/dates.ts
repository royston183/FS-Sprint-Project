const pad = (n: number) => String(n).padStart(2, '0');

/** Today as the local date, YYYY-MM-DD (never the UTC date). */
export function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The local time now, HH:MM:SS. */
export function localTime(): string {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
