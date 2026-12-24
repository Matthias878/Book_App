// path: src/styles/theme.tsx
import {
  Platform,
  StyleSheet,
  Text,
  View,
  type TextProps,
  type ViewProps,
} from 'react-native';

import '@/global.css';
import { useTheme } from '@/hooks/use-theme';

// ============================================================
// COLORS
// ============================================================

export const Colors = {
  dark: {
    text: '#FF982F',
    background: '#080B0E',
    selected: '#8F421F',
    textSecondary: '#A99C8D',
    backgroundShifted: '#49382A',
  },
} as const;

export type ThemeColor = keyof typeof Colors.dark;

// ============================================================
// FONTS
// ============================================================

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  textAlign: 'center',
  },
})!;

// ============================================================
// DESIGN TOKENS
// ============================================================

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  small: 12,
  medium: 20,
  large: 28,
  round: 999,
} as const;

export const Sizes = {
  icon: 48,
  inputHeight: 52,
  buttonHeight: 48,
  tabHeight: 56,
} as const;

export const BottomTabInset = Platform.select({
  ios: 50,
  android: 80,
}) ?? 0;

export const MaxContentWidth = 800;

// ============================================================
// THEMED TEXT
// ============================================================

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({
  style,
  type = 'default',
  themeColor = 'text',
  ...rest
}: ThemedTextProps) {
  const theme = useTheme();
  const isHeading = type === 'title' || type === 'subtitle';

  return (
    <Text
      maxFontSizeMultiplier={1.3}
      adjustsFontSizeToFit={isHeading}
      numberOfLines={isHeading ? 1 : undefined}
      minimumFontScale={isHeading ? 0.6 : undefined}
      style={[
        { color: theme[themeColor] },
        themedTextStyles[type],
        style,
      ]}
      {...rest}
    />
  );
}

export const themedTextStyles = StyleSheet.create({
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
  },
  title: {
    fontSize: 48,
    fontWeight: '600',
    lineHeight: 60,
  },
  subtitle: {
    fontSize: 32,
    lineHeight: 44,
    fontWeight: '600',
  },
  link: {
    lineHeight: 30,
    fontSize: 14,
  },
  linkPrimary: {
    lineHeight: 30,
    fontSize: 14,
    color: '#3c87f7',
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: '700' }) ?? '500',
    fontSize: 12,
  },
});

// ============================================================
// THEMED VIEW
// ============================================================

export type ThemedViewProps = ViewProps & {
  themeColor?: ThemeColor;
};

export function ThemedView({
  style,
  themeColor = 'background',
  ...rest
}: ThemedViewProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        { backgroundColor: theme[themeColor] },
        style,
      ]}
      {...rest}
    />
  );
}

// ============================================================
// GENERAL STYLES FOR THE APP
// ============================================================

export const Appstyles = StyleSheet.create({
  iconContainer: {
    width: Sizes.icon,
    height: Sizes.icon,
    borderRadius: Radius.small,
    backgroundColor: Colors.dark.backgroundShifted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    backgroundColor: Colors.dark.backgroundShifted,
    padding: 14,
    height: Sizes.inputHeight,
    color: Colors.dark.text,
    fontSize: 14,
  },

  button: {
    backgroundColor: Colors.dark.selected,
    borderRadius: Radius.small,
    height: Sizes.buttonHeight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  buttonPressed: {
    opacity: 0.7,
  },

  buttonDisabled: {
    opacity: 0.5,
  },

  buttonText: {
    color: Colors.dark.background,
    fontSize: 14,
    fontWeight: '700',
  },
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
    paddingHorizontal: 22,
    paddingTop: Spacing.three,
  },

  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: Spacing.four,
  },

  headerTitle: {
    flex: 1,
    flexShrink: 1,
    marginBottom: Spacing.three,
  },

  inputGroup: {
    marginBottom: 18,
  },

  label: {
    fontSize: 10,
    letterSpacing: 1.2,
    color: Colors.dark.textSecondary,
    marginBottom: 9,
  },
});

// ============================================================
// HOME SCREEN
// ============================================================

export const homeStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },

  safeArea: {
    flex: 1,
  },

  libraryContainer: {
    paddingHorizontal: Spacing.four,
  },

  books: {
    flex: 1,
    marginTop: Spacing.four,
  },

  bookList: {
    paddingHorizontal: Spacing.four,
    paddingBottom: 120,
    gap: Spacing.two,
  },

  bookCard: {
    backgroundColor: Colors.dark.backgroundShifted,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    gap: Spacing.half,
  },

  shelf: {
    borderWidth: 1,
    borderColor: Colors.dark.text,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.two,
  },

  shelfHeader: {
    minHeight: Sizes.buttonHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },

  shelfName: {
    flexShrink: 1,
  },

  shelfBooks: {
    paddingBottom: Spacing.two,
  },

  dropTarget: {
    backgroundColor: Colors.dark.selected,
    borderRadius: Radius.medium,
  },

  actionArea: {
    position: 'absolute',
    alignSelf: 'center',
    width: 250,
    height: 110,
    justifyContent: 'center',
    alignItems: 'center',
  },

  action: {
    position: 'absolute',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.medium,
    backgroundColor: Colors.dark.backgroundShifted,
    opacity: 0.65,
  },

  leftAction: {
    left: 0,
  },

  rightAction: {
    right: 0,
  },

  actionSelected: {
    opacity: 1,
    backgroundColor: Colors.dark.selected,
    borderWidth: 1,
    borderColor: Colors.dark.text,
  },

  plusAnchor: {
    position: 'absolute',
    alignSelf: 'center',
    zIndex: 10,
  },

  plusButton: {
  width: Sizes.buttonHeight,
  height: Sizes.buttonHeight,
  borderRadius: Radius.round,
  backgroundColor: Colors.dark.text,
  alignItems: 'center',
  justifyContent: 'center',
  },
});

// ============================================================
// LIBRARY SELECTOR
// ============================================================

export const librarySelectorStyles = StyleSheet.create({
  libraryBar: {
    height: Sizes.tabHeight,
    alignSelf: 'center',
    borderRadius: Radius.large,
    backgroundColor: Colors.dark.backgroundShifted,
    overflow: 'hidden',
    justifyContent: 'center',
  },

  libraryItem: {
    height: Sizes.tabHeight,
    padding: 5,
    justifyContent: 'center',
  },

  libraryChip: {
    width: '100%',
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    overflow: 'hidden',
  },

  libraryChipSelected: {
    backgroundColor: Colors.dark.selected,
  },

  libraryName: {
    textAlign: 'center',
    flexShrink: 1,
  },
});