// path: src/app/library_pages/create_library.tsx
import { File } from 'expo-file-system';
import { router } from 'expo-router';
import { useState } from 'react';

import { FormField, FormScreen } from '@/components/FormScreen';
import { createLibrary } from '@/constants/library';
import { useSubmit } from '@/hooks/use-submit';
import { parseGoodreads } from '@/utils/goodreads';
import { importBooks } from '@/utils/import-books';

export default function NewLibraryScreen() {
  const [name, setName] = useState('');
  const { loading, error, submit } = useSubmit();
  const canCreate = !loading && !!name.trim();

  function handleCreate() {
    if (!canCreate) return;

    createLibrary(name.trim());
    router.back();
  }

  async function handleImport() {
    // Every kind of file can be chosen, because Android often doesn't know that this one is a table.
    const { result: file } = await File.pickFileAsync();
    if (file) submit(async () => importBooks('Goodreads', parseGoodreads(await file.text())));
  }

  return (
    <FormScreen
      icon="landmark"
      title="Establish a new library"
      submitLabel="Create library"
      canSubmit={canCreate}
      onSubmit={handleCreate}
      loading={loading}
      error={error}
      secondary={{ label: 'Import from Goodreads', onPress: handleImport }}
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
