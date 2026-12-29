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
