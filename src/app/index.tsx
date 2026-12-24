// path: src/app/index.tsx (expo-router standard entry point TODO welcome screen, i.e. "whats your name?", etc.)
import { Redirect } from 'expo-router';

export default function Index() {
  return <Redirect href="/library_screen" />;
}