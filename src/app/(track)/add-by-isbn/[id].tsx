
import { ThemedText } from '@/styles/theme';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

export default function AddISBNscreen() {
  const { id } = useLocalSearchParams();

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ThemedText type="title">Add by ISBN</ThemedText>
      <ThemedText>Library ID: {String(id ?? '')}</ThemedText>
    </View>
  );
}
