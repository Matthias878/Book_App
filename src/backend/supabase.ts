// path: src/backend/supabase.ts
// The connection to Supabase. Only api.ts should use it.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  throw new Error('EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing in .env');
}

// There is no window while Expo renders web pages in advance, so nothing can be stored then.
const canStore = typeof window !== 'undefined';

export const supabase = createClient(url, key, {
  auth: {
    storage: canStore ? AsyncStorage : undefined,
    persistSession: canStore,
    autoRefreshToken: canStore,
    detectSessionInUrl: false,
  },
});
