// path: src/constants/reading-days.ts
import { createStore } from '../utils/store.ts';

/** When the user entered the reading mode. Each day is in it once. */
const store = createStore<Date[]>([]);

export const getReadingDays = store.get;
export const subscribeReadingDays = store.subscribe;

export function setReadingDays(days: Date[]) {
  store.set(days);
}

/** Adds the days that are not known yet, and returns them. */
export function addReadingDays(days: Date[]) {
  const known = new Set(store.get().map(day => day.toDateString()));
  const added = days.filter(day => !known.has(day.toDateString()) && known.add(day.toDateString()));
  if (added.length) store.set([...store.get(), ...added]);

  return added;
}
