// path: src/constants/reading-days.ts
// When the user entered the reading mode. This resets when the app reloads.
let readingDays: Date[] = [];

const listeners = new Set<() => void>();

export function subscribeReadingDays(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function getReadingDays() {
    return readingDays;
}

export function addReadingDay() {
    readingDays = [...readingDays, new Date()];
    listeners.forEach(listener => listener());
}
