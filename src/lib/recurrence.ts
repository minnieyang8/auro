import { addDays, weekday, weekStart } from "./dates.ts";

export type Rule = {
  frequency: "daily" | "weekly" | "monthly";
  every: number;
  weekdays: number[];
  start_date: string;
  end_date: string | null;
  /** Monthly only: the intended day when it differs from the first date's, e.g. 31 after a split on 28 February. */
  month_day?: number | null;
};

const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / 86_400_000;
const monthNumber = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
const daysInMonth = (day: string) => new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)), 0)).getUTCDate();

/** Whether the series falls on this day. Monthly dates that don't exist use the month's last day. */
export function occursOn(rule: Rule, day: string): boolean {
  if (day < rule.start_date || (rule.end_date && day > rule.end_date)) return false;
  if (rule.frequency === "daily") return (dayNumber(day) - dayNumber(rule.start_date)) % rule.every === 0;
  if (rule.frequency === "weekly") {
    const weeks = (dayNumber(weekStart(day)) - dayNumber(weekStart(rule.start_date))) / 7;
    return rule.weekdays.includes(weekday(day)) && weeks % rule.every === 0;
  }
  const wanted = Math.min(anchorDay(rule), daysInMonth(day));
  return (monthNumber(day) - monthNumber(rule.start_date)) % rule.every === 0 && Number(day.slice(8)) === wanted;
}

const anchorDay = (rule: Rule) => rule.month_day ?? Number(rule.start_date.slice(8));

/** The month_day to store when a monthly rule is re-saved, so a clamped date doesn't become the new day. */
export function keptMonthDay(old: Rule, next: Rule): number | null {
  return old.frequency === "monthly" && next.frequency === "monthly" && occursOn(old, next.start_date) ? anchorDay(old) : null;
}

export function occurrences(rule: Rule, from: string, to: string): string[] {
  const out: string[] = [];
  const last = rule.end_date && rule.end_date < to ? rule.end_date : to;
  for (let day = from > rule.start_date ? from : rule.start_date; day <= last; day = addDays(day, 1)) {
    if (occursOn(rule, day)) out.push(day);
  }
  return out;
}

export function describeRule(rule: Rule): string {
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const unit = { daily: "day", weekly: "week", monthly: "month" }[rule.frequency];
  const base = rule.every === 1 ? `Every ${unit}` : `Every ${rule.every} ${unit}s`;
  const on = rule.frequency === "weekly" ? ` on ${rule.weekdays.map((d) => names[d]).join(", ")}`
    : rule.frequency === "monthly" ? ` on day ${anchorDay(rule)}` : "";
  return `${base}${on}, from ${rule.start_date}${rule.end_date ? ` to ${rule.end_date}` : ""}`;
}
