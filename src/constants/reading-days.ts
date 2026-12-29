// path: src/constants/reading-days.ts
import { createStore } from '../utils/store.ts';

/** When the user entered the reading mode. This resets when the app reloads. */
const store = createStore<Date[]>([]);

export const getReadingDays = store.get;
export const subscribeReadingDays = store.subscribe;

export function addReadingDay() {
  store.set([...store.get(), new Date()]);
}
