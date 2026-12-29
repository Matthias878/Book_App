// path: src/components/Button.tsx
import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { SelectedColors, Appstyles as styles, ThemedText } from '@/styles/theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  /** For buttons that should not stand out. */
  quiet?: boolean;
  disabled?: boolean;
  /** Shows a spinner instead of the label. */
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, quiet, disabled, loading, style }: ButtonProps) {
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
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={SelectedColors.content} />
      ) : (
        <ThemedText type="smallBold" style={!quiet && styles.onSelected}>
          {label}
        </ThemedText>
      )}
    </Pressable>
  );
}
