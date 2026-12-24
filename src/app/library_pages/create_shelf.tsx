// path: src/app/library_pages/create_shelf.tsx
import { router } from 'expo-router';
import { useState, useSyncExternalStore } from 'react';
import {
    Pressable,
    TextInput,
    View
} from 'react-native';

import {
    createNumberedShelves,
    createShelf,
    getLibraryState,
    hasShelf,
    subscribeLibraries
} from '@/constants/library';

import { Colors, Sizes, Appstyles as styles, ThemedText } from '@/styles/theme';
import { Library as LibraryIcon } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/** Above this, a number is only treated as a name (e.g. a shelf called "1984"). */
const MAX_SHELVES_AT_ONCE = 50;

/** The number of shelves the input asks for, or null if it can only be a name. */
function parseShelfCount(input: string) {
  if (!/^\d+$/.test(input)) return null;

  const count = Number(input);
  return count >= 1 && count <= MAX_SHELVES_AT_ONCE ? count : null;
}

type ShelfButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  fill?: boolean;
};

function ShelfButton({ label, onPress, disabled = false, fill = false }: ShelfButtonProps) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        fill && styles.fill,
        pressed && styles.buttonPressed,
        disabled && styles.buttonDisabled,
      ]}
    >
      <ThemedText style={styles.buttonText}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export default function NewShelfScreen() {
  const [name, setName] = useState('');

  const { libraries, activeLibraryId } = useSyncExternalStore(
    subscribeLibraries,
    getLibraryState,
    getLibraryState,
  );
  const library = libraries.find(item => item.id === activeLibraryId);

  const trimmedName = name.trim();
  const shelfCount = parseShelfCount(trimmedName);
  const nameTaken = !!library && hasShelf(library, trimmedName);
  const canCreateNamed = !!library && !!trimmedName && !nameTaken;

  function handleCreateNamed() {
    if (!canCreateNamed) return;

    createShelf(activeLibraryId, trimmedName);
    router.back();
  }

  function handleCreateMany() {
    if (!library || shelfCount === null) return;

    createNumberedShelves(activeLibraryId, shelfCount);
    router.back();
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>

      {/* Header */}
      <View style={styles.headerContainer}>
        <View style={styles.iconContainer}>
          <LibraryIcon
            size={Sizes.headerIcon}
            color={Colors.dark.text}
            strokeWidth={2}
          />
        </View>

        <ThemedText type="subtitle" style={styles.headerTitle}>
          Add a shelf to the library
        </ThemedText>
      </View>

      {/* Shelf name */}
      <View style={styles.inputGroup}>
        <ThemedText style={styles.label}>
          SHELF NAME
        </ThemedText>

        <TextInput
          style={styles.input}
          placeholder="Antique Books"
          placeholderTextColor={Colors.dark.textSecondary}
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />
      </View>

      {/* A number could be a name or an amount, so offer both */}
      {shelfCount !== null ? (
        <View style={styles.buttonRow}>
          <ShelfButton
            fill
            label={nameTaken ? `"${trimmedName}" exists` : `Name it "${trimmedName}"`}
            onPress={handleCreateNamed}
            disabled={!canCreateNamed}
          />
          <ShelfButton
            fill
            label={shelfCount === 1 ? 'Add 1 shelf' : `Add ${shelfCount} shelves`}
            onPress={handleCreateMany}
            disabled={!library}
          />
        </View>
      ) : (
        <ShelfButton
          label={nameTaken ? 'Shelf already exists' : 'Create shelf'}
          onPress={handleCreateNamed}
          disabled={!canCreateNamed}
        />
      )}

    </SafeAreaView>
  );
}
