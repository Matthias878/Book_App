// path: src/utils/saved-data.ts
// Keeps the user, their libraries and their reading days on this device. Importing it once brings them back and saves
// every change.
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { getAccount, getGuest, setAccount, setGuest, subscribeAccount } from '@/constants/account';
import { getLibraryState, restoreLibraries, subscribeLibraries } from '@/constants/library';
import { getReadingDays, setReadingDays, subscribeReadingDays } from '@/constants/reading-days';
import { fromDayKey, toDayKey } from '@/utils/month';
import { getSynced, setSynced, subscribeSynced } from '@/utils/sync';

// Files don't exist on web, so there every start is the first one.
if (Platform.OS !== 'web') {
  const file = new File(Paths.document, 'saved-data.json');

  try {
    if (file.exists) {
      // Older versions of the app only saved the first two.
      const { guest, libraries, account = null, readingDays = [], synced = null } = JSON.parse(file.textSync());
      setGuest(guest);
      restoreLibraries(libraries);
      setAccount(account);
      setReadingDays(readingDays.map(fromDayKey));
      setSynced(synced);
    }
  } catch (error) {
    console.warn('Could not read the saved data', error);
  }

  const save = () => {
    try {
      const { libraries, visitedId } = getLibraryState();
      file.writeSync(JSON.stringify({
        guest: getGuest(),
        libraries: libraries.filter(library => library.id !== visitedId),
        account: getAccount(),
        readingDays: getReadingDays().map(toDayKey),
        synced: getSynced(),
      }));
    } catch (error) {
      console.warn('Could not save the data', error);
    }
  };

  subscribeAccount(save);
  subscribeLibraries(save);
  subscribeReadingDays(save);
  subscribeSynced(save);
}
