// path: src/hooks/use-sync.ts
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { startSync, syncAccount } from '@/utils/sync';

/** Keeps this device and the account the same while the app runs, and catches up whenever it is opened again. */
export function useSync() {
  useEffect(() => {
    const endSync = startSync();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') syncAccount().catch(() => {});
    });

    return () => {
      endSync();
      subscription.remove();
    };
  }, []);
}
