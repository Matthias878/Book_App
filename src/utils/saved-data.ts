// path: src/utils/saved-data.ts
// Keeps the user, their libraries, their journal and their reading days on this device. Importing it once brings them
// back and saves every change.
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { getAccount, getGuest, setAccount, setGuest, subscribeAccount } from '@/constants/account';
import { getJournal, setJournal, subscribeJournal } from '@/constants/journal';
import { getKeptLibraries, restoreLibraries, subscribeLibraries } from '@/constants/library';
import { getReadingDays, setReadingDays, subscribeReadingDays } from '@/constants/reading-days';
import { fromDayKey, toDayKey } from '@/utils/month';
import { getSynced, setSynced, subscribeSynced } from '@/utils/sync';

// Files don't exist on web, so there every start is the first one.
if (Platform.OS !== 'web') {
  const file = new File(Paths.document, 'saved-data.json');

  try {
    if (file.exists) {
      // Older versions of the app only saved the first two.
      const { guest, libraries, account = null, readingDays = [], journal = [], synced = null } = JSON.parse(file.textSync());
      setGuest(guest);
      restoreLibraries(libraries);
      setAccount(account);
      setReadingDays(readingDays.map(fromDayKey));
      setJournal(journal);
      // At first, libraries of others were only on the device, and there was no journal.
      setSynced(synced && { ...synced, rows: { added_libraries: [], journal_entries: [], ...synced.rows } });
    }
  } catch (error) {
    console.warn('Could not read the saved data', error);
  }

  const save = () => {
    try {
      file.writeSync(JSON.stringify({
        guest: getGuest(),
        libraries: getKeptLibraries(),
        account: getAccount(),
        readingDays: getReadingDays().map(toDayKey),
        journal: getJournal(),
        synced: getSynced(),
      }));
    } catch (error) {
      console.warn('Could not save the data', error);
    }
  };

  subscribeAccount(save);
  subscribeLibraries(save);
  subscribeReadingDays(save);
  subscribeJournal(save);
  subscribeSynced(save);
}
