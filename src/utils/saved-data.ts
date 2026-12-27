// path: src/utils/saved-data.ts
// Keeps the name and the libraries on this device. Importing it once brings them back and saves every change.
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { getGuest, setGuest, subscribeAccount } from '@/constants/account';
import { getLibraryState, restoreLibraries, subscribeLibraries } from '@/constants/library';

// Files don't exist on web, so there every start is the first one.
if (Platform.OS !== 'web') {
    const file = new File(Paths.document, 'saved-data.json');

    try {
        if (file.exists) {
            const { guest, libraries } = JSON.parse(file.textSync());
            setGuest(guest);
            restoreLibraries(libraries);
        }
    } catch (error) {
        console.warn('Could not read the saved data', error);
    }

    const save = () => {
        try {
            const { libraries, visitedId } = getLibraryState();
            const kept = libraries.filter(library => library.id !== visitedId);
            file.writeSync(JSON.stringify({ guest: getGuest(), libraries: kept }));
        } catch (error) {
            console.warn('Could not save the data', error);
        }
    };

    subscribeAccount(save);
    subscribeLibraries(save);
}
