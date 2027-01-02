// path: src/components/Slider.tsx
import Minus from 'lucide-react-native/icons/minus';
import Plus from 'lucide-react-native/icons/plus';
import { use, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { clamp } from 'react-native-reanimated';

import { OuterSwipes, SWIPE_START } from '@/components/Swipeable';
import { Colors, Sizes, sliderStyles, Appstyles as styles } from '@/styles/theme';

/** How far the finger moves before the slider follows it. Less than for a swipe, as there is nothing else to do with it. */
const SLIDE_START = SWIPE_START / 2;

type SliderProps = {
  label: string;
  value: number;
  /** The smallest value is 0. */
  max: number;
  onChange: (value: number) => void;
};

/** Chooses a whole number, with a button on each side for the one before and after. */
export function Slider({ label, value, max, onChange }: SliderProps) {
  const [width, setWidth] = useState(1);
  /** The value when the finger started to move. */
  const start = useRef(value);

  const pan = usePanGesture({
    runOnJS: true,
    block: use(OuterSwipes),
    shouldCancelWhenOutside: false,
    activeOffsetX: [-SLIDE_START, SLIDE_START],
    failOffsetY: [-SWIPE_START, SWIPE_START],
    onActivate: () => {
      start.current = value;
    },
    onUpdate: ({ translationX }) => {
      onChange(clamp(Math.round(start.current + (translationX / width) * max), 0, max));
    },
  });

  function renderStep(name: string, Icon: typeof Plus, next: number) {
    const disabled = next < 0 || next > max;

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name} ${label}`}
        disabled={disabled}
        hitSlop={12}
        onPress={() => onChange(next)}
        style={({ pressed }) => (disabled || pressed) && styles.buttonDisabled}
      >
        <Icon size={Sizes.postIcon} color={Colors.text} />
      </Pressable>
    );
  }

  return (
    <View style={sliderStyles.slider}>
      {renderStep('Previous', Minus, value - 1)}

      <GestureDetector gesture={pan}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ min: 0, max, now: value }}
          onLayout={event => setWidth(event.nativeEvent.layout.width)}
          style={sliderStyles.room}
        >
          <View style={sliderStyles.track}>
            <View style={[sliderStyles.filled, { width: `${(100 * value) / max}%` }]} />
          </View>

          <View style={[sliderStyles.thumb, { left: `${(100 * value) / max}%` }]} />
        </View>
      </GestureDetector>

      {renderStep('Next', Plus, value + 1)}
    </View>
  );
}
