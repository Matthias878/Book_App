// path: src/app/library_pages/create_library.tsx
import { router } from 'expo-router';
import { Library as LibraryIcon } from 'lucide-react-native';
import { useState } from 'react';

import { FormField, FormScreen } from '@/components/FormScreen';
import { createLibrary } from '@/constants/library';

export default function NewLibraryScreen() {
  const [name, setName] = useState('');

  function handleCreate() {
    if (!name.trim()) return;

    createLibrary(name.trim());
    router.back();
  }

  return (
    <FormScreen
      icon={LibraryIcon}
      title="Establish a new library"
      submitLabel="Create library"
      canSubmit={!!name.trim()}
      onSubmit={handleCreate}
    >
      <FormField
        label="LIBRARY NAME"
        placeholder="Alexandria"
        value={name}
        onChangeText={setName}
        onSubmitEditing={handleCreate}
        autoCapitalize="words"
      />
    </FormScreen>
  );
}
