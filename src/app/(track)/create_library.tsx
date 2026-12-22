// path: src/app/(track)/create_library.tsx
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  TextInput,
  View
} from 'react-native';

import {
  createLibrary
} from '@/constants/library';

import { Colors, Appstyles as styles, ThemedText } from '@/styles/theme';
import { Library as LibraryIcon } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function NewLibraryScreen() {
  const [name, setName] = useState('');

  function handleCreate() {
    const trimmedName = name.trim();

    if (!trimmedName) return;

    createLibrary(trimmedName);
    router.back();
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>

      {/* Header */}
      <View style={styles.headerContainer}>
        <View style={styles.iconContainer}>
          <LibraryIcon
            size={21}
            color={Colors.dark.text}
            strokeWidth={2}
          />
        </View>

        <ThemedText type="subtitle" style={styles.headerTitle}>
          Establish a new library
        </ThemedText>
      </View>

      {/* Library name */}
      <View style={styles.inputGroup}>
        <ThemedText style={styles.label}>
          LIBRARY NAME
        </ThemedText>

        <TextInput
          style={styles.input}
          placeholder="Alexandria"
          placeholderTextColor="#756F65"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />
      </View>

      {/* Create button */}
      <Pressable
        disabled={!name.trim()}
        onPress={handleCreate}
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
          !name.trim() && styles.buttonDisabled,
        ]}
      >
        <ThemedText style={styles.buttonText}>
          Create library
        </ThemedText>
      </Pressable>

    </SafeAreaView>
  );
}
