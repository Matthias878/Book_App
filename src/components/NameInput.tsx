// path: src/components/NameInput.tsx
import { useEffectEvent, useLayoutEffect, useState, type ComponentRef, type Ref } from 'react';
import { TextInput, type StyleProp, type TextStyle } from 'react-native';

import { homeStyles } from '@/styles/theme';

type NameInputProps = {
  ref?: Ref<ComponentRef<typeof TextInput>>;
  /** What the name belongs to, for screen readers. */
  label: string;
  name: string;
  canRename: (name: string) => boolean;
  onRename: (name: string) => void;
  onLayout?: () => void;
  onBlur: () => void;
  /** Should look like the name it replaces. */
  style: StyleProp<TextStyle>;
};

/** Takes the place of a name while it is edited. Only here, a long one takes up several lines. Turns grey while it can't be used. */
export function NameInput({ ref, label, name, canRename, onRename, onLayout, onBlur, style }: NameInputProps) {
  const [text, setText] = useState(name);

  // Saved when the input disappears, no matter if the keyboard was closed or another library selected.
  const save = useEffectEvent(() => onRename(text));
  useLayoutEffect(() => () => save(), []);

  return (
    <TextInput
      ref={ref}
      accessibilityLabel={label}
      value={text}
      onChangeText={setText}
      onLayout={onLayout}
      onBlur={onBlur}
      autoFocus
      autoCapitalize="words"
      multiline
      // The enter key closes the keyboard.
      submitBehavior="blurAndSubmit"
      returnKeyType="done"
      style={[style, !canRename(text) && homeStyles.nameNotAllowed]}
    />
  );
}
