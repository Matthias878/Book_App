// path: src/app/create_shelf.tsx
import { router, useLocalSearchParams } from 'expo-router';
import { LibraryBig as ShelfIcon } from 'lucide-react-native';
import { useState } from 'react';

import { FormField, FormScreen } from '@/components/FormScreen';
import { createShelf } from '@/constants/library';

export default function NewShelfScreen() {
  // Route: /create_shelf?libraryId=<library the shelf is added to>
  const { libraryId } = useLocalSearchParams<{ libraryId: string }>();
  const [name, setName] = useState('');

  function handleCreate() {
    if (!name.trim()) return;

    createShelf(libraryId, name.trim());
    router.back();
  }

  return (
    <FormScreen
      icon={ShelfIcon}
      title="Put up a new shelf"
      submitLabel="Create shelf"
      canSubmit={!!name.trim()}
      onSubmit={handleCreate}
    >
      <FormField
        label="SHELF NAME"
        placeholder="Fantasy"
        value={name}
        onChangeText={setName}
        onSubmitEditing={handleCreate}
        autoCapitalize="words"
      />
    </FormScreen>
  );
}
