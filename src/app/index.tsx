// path: src/app/index.tsx (expo-router standard entry point)
import Constants from 'expo-constants';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Pressable, TextInput } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Huga } from '@/components/Huga';
import { RadialMenu, type RadialMenuSelection } from '@/components/UI/radial_menu';

import { setGuest, toHandle } from '@/constants/account';
import { createLibrary, getAllBooks, getLibraryState, setBookStatus } from '@/constants/library';

import { Colors, Appstyles as styles, ThemedText } from '@/styles/theme';

/** Is set in app.json. */
const APP_NAME = Constants.expoConfig?.name;

const MENU_LABELS = {
    left: 'Add\nISBN',
    right: 'Add\nentry',
};

/** "Annas", but "Matthias’", as that name already ends with an s. */
function possessive(name: string) {
    return /[sßxz]$/i.test(name) ? `${name}’` : `${name}s`;
}

// --------------------------------------------------
// Start of the app
// --------------------------------------------------

export default function Index() {
    // Whoever has a library was already greeted.
    const [greeted, setGreeted] = useState(() => getLibraryState().libraries.length > 0);

    if (greeted) return <Redirect href="/library_screen" />;

    return <Greeting onEnd={() => setGreeted(true)} />;
}

// --------------------------------------------------
// Greeting
// --------------------------------------------------

type Step = 'name' | 'hello' | 'app' | 'book';

/** Huga gets to know the user, until the first book is in the library. */
function Greeting({ onEnd }: { onEnd: () => void }) {
    const [step, setStep] = useState<Step>('name');
    const [input, setInput] = useState('');
    // Make it very likely that nobody else has the handle.
    const [numbers] = useState(() => Math.floor(1000 + Math.random() * 9000));

    const name = input.trim();
    const handle = `${toHandle(name) || 'reader'}${numbers}`;

    const says: Record<Step, string> = {
        name: 'Hallo, ich bin Huga👋🏼\nUuuund wer bist du?',
        hello: `Hallo ${name}👋🏼\nFreut mich richtig, dich kennenlernen zu dürfen🥰`,
        app: `Das hier ist ${APP_NAME}, mein Zuhause und jetzt auch deines, aber kein Problem, ich teile gern ;)\n\n`
            + `${APP_NAME} ist dazu da, deine Bücher im Blick zu halten, die du schon gelesen hast und die, die du noch `
            + `lesen wirst, und ${APP_NAME} ist dazu da, Menschen zu finden, mit denen du deine Hobbys teilen kannst, `
            + 'denn weißt du, der Mensch ist zum Teilen gemacht☺️',
        book: 'Was liest du denn gerade?\n\nTippe auf das Plus, um mit deiner Kamera den Barcode oder die ISBN eines '
            + 'Buchs zu scannen, oder drücke lange auf das Plus, um mehr Optionen zu entdecken.',
    };

    // ------------------------------------------------
    // Answers
    // ------------------------------------------------

    function handleName() {
        if (!name) return;

        setGuest({ name, handle });
        setStep('hello');
    }

    function handleReady() {
        createLibrary(`${possessive(name)} persönliche Library`);
        setStep('book');
    }

    function handleMenuSelect(selection: RadialMenuSelection) {
        const id = getLibraryState().active.libraryId;

        if (selection === 'tap') router.push({ pathname: '/library_pages/scanner', params: { category: id } });
        if (selection === 'left') router.push({ pathname: '/library_pages/add-by-isbn/[id]', params: { id } });
        if (selection === 'right') router.push({ pathname: '/library_pages/create_book', params: { libraryId: id } });
    }

    // Runs when the user comes back from adding a book, or from leaving it.
    useFocusEffect(
        useCallback(() => {
            const [book] = getAllBooks(getLibraryState().libraries);
            if (!book) return;

            setBookStatus(book.id, 'reading');
            onEnd();
        }, [onEnd]),
    );

    // ------------------------------------------------
    // Render
    // ------------------------------------------------

    return (
        <GestureHandlerRootView style={styles.screen}>
            <SafeAreaView style={styles.fill}>
                <KeyboardAvoidingView behavior="padding" style={styles.fill}>
                    <Huga says={says[step]}>
                        {step === 'name' && (
                            <>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Dein Name"
                                    placeholderTextColor={Colors.textSecondary}
                                    value={input}
                                    onChangeText={setInput}
                                    onSubmitEditing={handleName}
                                    returnKeyType="done"
                                    autoFocus
                                    autoCapitalize="words"
                                    autoComplete="given-name"
                                />

                                <ThemedText type="small" themeColor="textSecondary">
                                    {name ? `@${handle}, später änderbar` : ' '}
                                </ThemedText>

                                <AnswerButton label="Weiter" disabled={!name} onPress={handleName} />
                            </>
                        )}

                        {step === 'hello' && <AnswerButton label="Weiter" onPress={() => setStep('app')} />}
                        {step === 'app' && <AnswerButton label="Weiter" onPress={handleReady} />}
                        {step === 'book' && <AnswerButton label="Skip" quiet onPress={onEnd} />}
                    </Huga>
                </KeyboardAvoidingView>
            </SafeAreaView>

            {step === 'book' && <RadialMenu labels={MENU_LABELS} onSelect={handleMenuSelect} />}
        </GestureHandlerRootView>
    );
}

type AnswerButtonProps = {
    label: string;
    quiet?: boolean;
    disabled?: boolean;
    onPress: () => void;
};

function AnswerButton({ label, quiet, disabled, onPress }: AnswerButtonProps) {
    return (
        <Pressable
            accessibilityRole="button"
            disabled={disabled}
            onPress={onPress}
            style={({ pressed }) => [
                styles.button,
                quiet && styles.quietButton,
                pressed && styles.buttonPressed,
                disabled && styles.buttonDisabled,
            ]}
        >
            <ThemedText type="smallBold" style={!quiet && styles.buttonText}>
                {label}
            </ThemedText>
        </Pressable>
    );
}
