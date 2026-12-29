// path: src/app/index.tsx (expo-router standard entry point)
import Constants from 'expo-constants';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { KeyboardAvoidingView, TextInput } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Huga } from '@/components/Huga';
import { RadialMenu } from '@/components/UI/radial_menu';
import { getAccount, setGuest, subscribeAccount, toHandle } from '@/constants/account';
import {
  createFirstLibraries,
  getAllBooks,
  getLibraryState,
  setBookStatus,
  subscribeLibraries,
} from '@/constants/library';
import { Colors, Appstyles as styles, ThemedText } from '@/styles/theme';
import { ADD_BOOK_LABELS, openAddBook } from '@/utils/add-book';

/** Is set in app.json. */
const APP_NAME = Constants.expoConfig?.name;

export default function Index() {
  // Whoever has a library was already greeted.
  const [greeted, setGreeted] = useState(() => getLibraryState().libraries.length > 0);
  // So was whoever logs in. Their libraries take a moment to arrive.
  // The last argument is for web, where this first screen is also rendered on the server.
  const account = useSyncExternalStore(subscribeAccount, getAccount, getAccount);
  const { libraries } = useSyncExternalStore(subscribeLibraries, getLibraryState, getLibraryState);

  if (greeted || (account && libraries.length)) return <Redirect href="/library_screen" />;

  return <Greeting onEnd={() => setGreeted(true)} />;
}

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

  function handleName() {
    if (!name) return;

    setGuest({ name, handle });
    setStep('hello');
  }

  function handleReady() {
    createFirstLibraries();
    setStep('book');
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

                <Button label="Weiter" disabled={!name} onPress={handleName} />
                <Button label="Ich habe schon ein Konto" quiet onPress={() => router.push('/profile_pages/log_in')} />
              </>
            )}

            {step === 'hello' && <Button label="Weiter" onPress={() => setStep('app')} />}
            {step === 'app' && <Button label="Weiter" onPress={handleReady} />}
            {step === 'book' && <Button label="Skip" quiet onPress={onEnd} />}
          </Huga>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {step === 'book' && (
        <RadialMenu
          labels={ADD_BOOK_LABELS}
          onSelect={selection => openAddBook(selection, getLibraryState().active.libraryId)}
        />
      )}
    </GestureHandlerRootView>
  );
}
