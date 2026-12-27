import { router, useNavigation } from 'expo-router';
import { useState } from 'react';

/** For a screen that sends something and closes afterwards. If sending fails, it stays open and shows the error. */
export function useSubmit() {
    const navigation = useNavigation();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function submit(send: () => Promise<void>) {
        setLoading(true);
        setError(null);

        try {
            await send();
            // The user may have left the screen in the meantime.
            if (navigation.isFocused()) router.back();
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Something went wrong');
            setLoading(false);
        }
    }

    return { loading, error, clearError: () => setError(null), submit };
}
