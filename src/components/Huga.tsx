// path: src/components/Huga.tsx
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { hugaStyles, ThemedText } from '@/styles/theme';
import { typeNervously } from '@/utils/nervous-typing';

type HugaProps = {
  says: string;
  /** What the user can answer. Appears once Huga is done. */
  children: ReactNode;
};

/** The mascot, who talks to the user. */
export function Huga({ says, children }: HugaProps) {
  return (
    <ScrollView
      contentContainerStyle={hugaStyles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Stands in for the mascot. A RiveView can take its place, it only needs the size of this style. */}
      <View style={hugaStyles.mascot}>
        <View style={hugaStyles.eye} />
        <View style={hugaStyles.eye} />
      </View>

      <Speech key={says} text={says}>
        {children}
      </Speech>
    </ScrollView>
  );
}

/** Types the text like somebody nervous. A tap shows all of it. */
function Speech({ text, children }: { text: string; children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const [keystrokes] = useState(() => typeNervously(text));
  const last = keystrokes.length - 1;
  const [index, setIndex] = useState(0);

  const { typed, wrong, pause } = keystrokes[index];
  const done = index === last;

  useEffect(() => {
    if (done) return;

    const timer = setTimeout(() => setIndex(reducedMotion ? last : index + 1), pause);
    return () => clearTimeout(timer);
  }, [done, index, last, pause, reducedMotion]);

  return (
    <>
      <Pressable accessible={false} disabled={done} onPress={() => setIndex(last)} style={hugaStyles.bubble}>
        <ThemedText accessibilityLabel={text}>
          {text.slice(0, typed) + wrong}

          {/* Takes up its space from the start, so that nothing moves while it is typed. */}
          <Text style={hugaStyles.untyped}>
            {text.slice(typed + wrong.length)}
          </Text>
        </ThemedText>
      </Pressable>

      {done && children}
    </>
  );
}
