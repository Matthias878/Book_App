// path: src/components/EditorList.tsx
import { router } from 'expo-router';
import Minus from 'lucide-react-native/icons/minus';
import Plus from 'lucide-react-native/icons/plus';
import { use, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { GestureDetector, useNativeGesture } from 'react-native-gesture-handler';

import { Button } from '@/components/Button';
import { OuterSwipes } from '@/components/Swipeable';
import { OWN_ID, toHandle, type Profile } from '@/constants/account';
import { canEdit, getEditors, type Editor, type Library } from '@/constants/library';
import { useKeyboardHidden } from '@/hooks/use-keyboard-hidden';
import { Colors, libraryStyles, Sizes, Appstyles as styles, ThemedText } from '@/styles/theme';
import { addEditor, declineRequest } from '@/utils/editors';

function openProfile({ id, handle }: Editor) {
  // Unlike push, this opens only one profile after a double tap. Without a handle, it is the user's own.
  router.navigate({ pathname: '/profile_screen', params: { handle: id === OWN_ID ? undefined : handle } });
}

type EditorListProps = {
  library: Library;
  /** Of the user. */
  profile: Profile;
  /** Called with the reason if something could not be changed. */
  onError: (message: string) => void;
};

/** Everyone who can edit a library, then those who asked for it. An editor can answer them and add others. */
export function EditorList({ library, profile, onError }: EditorListProps) {
  const editable = canEdit(library);
  const [adding, setAdding] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [width, setWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  // While not all of them fit, moving them sideways doesn't open the sidebar of the feed.
  const scrolling = useNativeGesture({ enabled: contentWidth > width, block: use(OuterSwipes) });

  return (
    <GestureDetector gesture={scrolling}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        onContentSizeChange={contentWidth => {
          setContentWidth(contentWidth);
          // The input is at the end.
          if (adding) scrollRef.current?.scrollToEnd();
        }}
        contentContainerStyle={libraryStyles.editors}
      >
        {getEditors(library, profile).map(editor => (
          <Button
            key={editor.id}
            label={`@${editor.handle}`}
            onPress={() => openProfile(editor)}
            style={libraryStyles.editor}
          />
        ))}

        {library.requests.map(request => (
          <Request key={request.id} request={request} libraryId={library.id} editable={editable} onError={onError} />
        ))}

        {adding && <HandleInput libraryId={library.id} onEnd={() => setAdding(false)} onError={onError} />}

        {editable && !adding && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add editor"
            onPress={() => setAdding(true)}
            style={({ pressed }) => [
              styles.button,
              styles.quietButton,
              libraryStyles.editor,
              pressed && styles.buttonPressed,
            ]}
          >
            <Plus size={Sizes.postIcon} color={Colors.text} />
          </Pressable>
        )}
      </ScrollView>
    </GestureDetector>
  );
}

type RequestProps = Pick<EditorListProps, 'onError'> & {
  request: Editor;
  libraryId: string;
  editable: boolean;
};

/** Looks like an editor, but greyed out. */
function Request({ request, libraryId, editable, onError }: RequestProps) {
  const handle = `@${request.handle}`;

  function answer(change: Promise<void>) {
    change.catch((error: Error) => onError(error.message));
  }

  return (
    <View style={[styles.button, styles.quietButton, libraryStyles.editor]}>
      {editable && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Let ${handle} edit`}
          hitSlop={12}
          onPress={() => answer(addEditor(libraryId, request.handle))}
          style={({ pressed }) => pressed && styles.buttonPressed}
        >
          <Plus size={Sizes.postIcon} color={Colors.text} />
        </Pressable>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={() => openProfile(request)}
        style={({ pressed }) => pressed && styles.buttonPressed}
      >
        <ThemedText type="smallBold" themeColor="textSecondary">{handle}</ThemedText>
      </Pressable>

      {editable && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decline ${handle}`}
          hitSlop={12}
          onPress={() => answer(declineRequest(libraryId, request.id))}
          style={({ pressed }) => pressed && styles.buttonPressed}
        >
          <Minus size={Sizes.postIcon} color={Colors.text} />
        </Pressable>
      )}
    </View>
  );
}

type HandleInputProps = Pick<EditorListProps, 'onError'> & {
  libraryId: string;
  onEnd: () => void;
};

/** Takes the handle of a new editor. Stays open if it can't be added, so that it can be corrected. */
function HandleInput({ libraryId, onEnd, onError }: HandleInputProps) {
  const [handle, setHandle] = useState('');
  const [sending, setSending] = useState(false);

  useKeyboardHidden(onEnd);

  async function handleSubmit() {
    if (!handle || sending) return;

    setSending(true);
    try {
      await addEditor(libraryId, handle);
      onEnd();
    } catch (error) {
      onError((error as Error).message);
      setSending(false);
    }
  }

  return (
    <View style={[styles.button, styles.quietButton, libraryStyles.editor, sending && styles.buttonDisabled]}>
      <TextInput
        accessibilityLabel="Handle of the new editor"
        placeholder="@scheherazade"
        placeholderTextColor={Colors.textSecondary}
        value={handle && `@${handle}`}
        onChangeText={text => setHandle(toHandle(text))}
        onSubmitEditing={handleSubmit}
        onBlur={onEnd}
        // The keyboard stays open until the editor is added.
        submitBehavior="submit"
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="done"
        style={libraryStyles.handleInput}
      />
    </View>
  );
}
