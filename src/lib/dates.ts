// Calendar days are plain YYYY-MM-DD strings in the user's own timezone.
export function isTimeZone(value: string): boolean {
  try { new Intl.DateTimeFormat("en", { timeZone: value }); return value.length <= 64; } catch { return false; }
}
export const todayIn = (timeZone: string, now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: isTimeZone(timeZone) ? timeZone : "UTC", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
export const weekStart = (day: string) => addDays(day, -((weekday(day) + 6) % 7));

export function parseDate(value: string): string | null | undefined {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(+date) && date.toISOString().startsWith(value) ? value : undefined;
}
