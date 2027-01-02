// path: src/utils/month.ts
/** The start of the month that lies this many months after the one of the given date. */
export function addMonths(date: Date, count: number) {
  return new Date(date.getFullYear(), date.getMonth() + count, 1);
}

/** What a calendar needs to know about a month, given by its start. */
export function getMonthDays(month: Date, activeDates: Date[]) {
  return {
    // The day before the next month starts is the last one of this month.
    dayCount: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(),
    /** The days before the first one, as every week starts on Monday. */
    gapCount: (month.getDay() + 6) % 7,
    activeDays: new Set(
      activeDates
        .filter(date => addMonths(date, 0).getTime() === month.getTime())
        .map(date => date.getDate()),
    ),
  };
}

/** The day in the time zone of the device, e.g. "2026-12-24". */
export function toDayKey(date: Date) {
  const pad = (number: number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromDayKey(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** The day that lies this many days after the given one. Both are like in toDayKey. */
export function addDays(key: string, count: number) {
  const date = fromDayKey(key);
  return toDayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + count));
}

/** E.g. "Thursday, December 24, 2026". */
export function formatDay(key: string) {
  return fromDayKey(key).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

/** The same, but shorter for the last two days. */
export function getDayName(key: string, today = toDayKey(new Date())) {
  if (key === today) return 'Today';
  return key === addDays(today, -1) ? 'Yesterday' : formatDay(key);
}
