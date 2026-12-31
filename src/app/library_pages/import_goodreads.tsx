// path: src/app/library_pages/import_goodreads.tsx
import { File } from 'expo-file-system';

import { FormScreen } from '@/components/FormScreen';
import { useSubmit } from '@/hooks/use-submit';
import { Appstyles as styles, ThemedText } from '@/styles/theme';
import { parseGoodreads } from '@/utils/goodreads';
import { importBooks } from '@/utils/import-books';

export default function ImportGoodreadsScreen() {
  const { loading, error, submit } = useSubmit();

  async function handleChoose() {
    // Every kind of file can be chosen, because Android often doesn't know that this one is a table.
    const { result: file } = await File.pickFileAsync();
    if (file) submit(async () => importBooks('Goodreads', parseGoodreads(await file.text())));
  }

  return (
    <FormScreen
      icon="file-down"
      title="Goodreads"
      submitLabel="Choose file"
      canSubmit={!loading}
      onSubmit={handleChoose}
      loading={loading}
      error={error}
    >
      <ThemedText themeColor="textSecondary" style={styles.inputGroup}>
        Export your library at goodreads.com/review/import, then choose the file here.
      </ThemedText>
    </FormScreen>
  );
}
