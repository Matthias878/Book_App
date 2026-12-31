// path: src/components/Notice.tsx
import { useEffect, useEffectEvent } from 'react';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NoticeDesign, noticeStyles, Appstyles as styles, ThemedText } from '@/styles/theme';

const { shownMs, fadeInMs, fadeOutMs } = NoticeDesign;

type NoticeProps = {
  text: string;
  /** Called when it was shown long enough. It fades out once it is removed. */
  onEnd: () => void;
};

/** Tells at the bottom of the screen what just happened. */
export function Notice({ text, onEnd }: NoticeProps) {
  const { bottom } = useSafeAreaInsets();
  const handleEnd = useEffectEvent(onEnd);

  useEffect(() => {
    const timer = setTimeout(() => handleEnd(), shownMs);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      entering={FadeIn.duration(fadeInMs)}
      exiting={FadeOut.duration(fadeOutMs)}
      style={[noticeStyles.notice, { bottom }]}
    >
      <ThemedText type="small" style={styles.centeredText}>
        {text}
      </ThemedText>
    </Animated.View>
  );
}
