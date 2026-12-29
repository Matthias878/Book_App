// path: src/utils/store.ts
/** Holds a value and tells its listeners about every change. Made for `useSyncExternalStore`. */
export function createStore<Value>(value: Value) {
  const listeners = new Set<() => void>();

  return {
    get: () => value,
    set(next: Value) {
      value = next;
      listeners.forEach(listener => listener());
    },
    /** Returns a function that ends the subscription. */
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
