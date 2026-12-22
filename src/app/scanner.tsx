
import { ThemedText } from '@/styles/theme';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

export default function AddEntryScreen() {
  const { category } = useLocalSearchParams();

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ThemedText type="title">Kamera Scanner</ThemedText>
      <ThemedText>Category: {String(category ?? '')}</ThemedText>
    </View>
  );
}
