// path: src/styles/theme.tsx
import {
  Platform,
  StyleSheet,
  Text,
  View,
  type TextProps,
  type ViewProps,
} from 'react-native';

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

/** Colors outside the palette, each for one purpose. */
export const ExtraColors = {
  black: '#000000',
  white: '#FFFFFF',
  /** Darkens the screen behind something that opened on top of it. */
  backdrop: 'rgba(0, 0, 0, 0.55)',
  /** Behind text and buttons on the camera picture. */
  cameraOverlay: 'rgba(0, 0, 0, 0.6)',
  panelBorder: 'rgba(255, 255, 255, 0.12)',
  error: '#E5484D',
} as const;

/** The dot of each book status. */
export const StatusColors = {
  'to-read': '#8F9E3A',
  'reading': Colors.dark.text,
  'sharable': '#B69A42',
} as const;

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
    sans: 'Spline Sans, Inter, ui-sans-serif, system-ui, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol, Noto Color Emoji',
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, Courier New, monospace',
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
  headerIcon: 21,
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
  background: {
    backgroundColor: Colors.dark.background,
  },

  fill: {
    flex: 1,
  },

  centeredScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  noTouches: {
    pointerEvents: 'none',
  },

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

  buttonRow: {
    flexDirection: 'row',
    gap: 12,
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

  error: {
    marginTop: Spacing.three,
    color: ExtraColors.error,
  },
});

// ============================================================
// HOME SCREEN
// ============================================================

// Distance of the library bar from the status bar and the camera.
const libraryBarTop = Spacing.two;
const libraryBarBottom = libraryBarTop + Sizes.tabHeight;

export const homeStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },

  safeArea: {
    flex: 1,
  },

  // Floats above the books, which scroll underneath it.
  libraryContainer: {
    position: 'absolute',
    top: libraryBarTop,
    left: Spacing.three,
    right: Spacing.three,
  },

  bookList: {
    paddingHorizontal: Spacing.two,
    paddingTop: Spacing.three,
    paddingBottom: 120,
  },

  belowLibraryBar: {
    paddingTop: libraryBarBottom + Spacing.two,
  },

  listEmpty: {
    paddingHorizontal: Spacing.three,
  },

  bookCard: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    gap: Spacing.half,
  },

  // Hides what is below the book.
  draggedBook: {
    backgroundColor: Colors.dark.background,
    borderRadius: Radius.small,
  },

  bookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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

  shelfEmpty: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },

  dropTarget: {
    backgroundColor: Colors.dark.selected,
    borderRadius: Radius.small,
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
// LINE BELOW AN ITEM
// ============================================================

const lineWidth = 1;

export const lineBelowStyles = StyleSheet.create({
  bentUp: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: Radius.small,
    borderBottomWidth: lineWidth,
    borderBottomLeftRadius: Radius.small,
    borderBottomRightRadius: Radius.small,
  },

  // Reaches into the next item. Its straight part lies exactly on the one of `bentUp`.
  bentDown: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: lineWidth - Radius.small,
    height: Radius.small,
    borderTopWidth: lineWidth,
    borderTopLeftRadius: Radius.small,
    borderTopRightRadius: Radius.small,
  },
});

// ============================================================
// LIBRARY SELECTOR
// ============================================================

const libraryItemPadding = 5;

export const LibrarySelectorDesign = {
  itemPadding: libraryItemPadding,
  /** Share of the bar for each library, and for the selected one after a few seconds. */
  itemShare: 1 / 3,
  wideShare: 4 / 5,
} as const;

/** Takes as long as the libraries next to it need to move aside. */
export const libraryChipTransition = {
  transitionProperty: 'width',
  transitionDuration: '300ms',
  transitionTimingFunction: 'ease-in-out',
} as const;

export const librarySelectorStyles = StyleSheet.create({
  libraryBar: {
    width: '100%',
    height: Sizes.tabHeight,
    alignSelf: 'center',
    borderRadius: Radius.large,
    backgroundColor: Colors.dark.backgroundShifted,
    overflow: 'hidden',
    justifyContent: 'center',
  },

  libraryItem: {
    height: Sizes.tabHeight,
    padding: libraryItemPadding,
    justifyContent: 'center',
  },

  libraryChip: {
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

// ============================================================
// REORDERABLE LISTS
// ============================================================

function jiggle(from: string, to: string) {
  return {
    animationName: {
      from: { transform: [{ rotate: from }] },
      to: { transform: [{ rotate: to }] },
    },
    animationDuration: '130ms',
    animationIterationCount: 'infinite',
    animationDirection: 'alternate',
    animationTimingFunction: 'ease-in-out',
  } as const;
}

// Neighbours turn in opposite directions.
export const jiggleLeft = jiggle('-0.6deg', '0.6deg');
export const jiggleRight = jiggle('0.6deg', '-0.6deg');

// ============================================================
// BOOK STATUS PICKER
// ============================================================

export const StatusPickerDesign = {
  // Collapsed (the little indicator inside the card)
  dotSmall: 11,
  gapSmall: 8,

  // Expanded (the overlay)
  dotLarge: 20,
  /** Distance between dot centers, also the swipe distance per step. */
  pitchLarge: 36,
  panelPaddingRight: 18,
  panelPaddingLeft: 12,
  panelPaddingVertical: 16,
  panelRadius: 24,
  labelWidth: 100,
  labelHeight: 20,
  labelGap: 14,
  layerMargin: 8,
  /** Keeps the panel out from under the library bar. */
  layerMarginTop: libraryBarBottom + 8,
} as const;

export const statusPickerStyles = StyleSheet.create({
  dots: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: StatusPickerDesign.gapSmall,
  },

  hidden: {
    opacity: 0,
  },

  dot: {
    width: StatusPickerDesign.dotSmall,
    height: StatusPickerDesign.dotSmall,
    borderRadius: 6,
  },

  absolute: {
    position: 'absolute',
  },

  backdrop: {
    backgroundColor: ExtraColors.backdrop,
  },

  panel: {
    position: 'absolute',
    backgroundColor: Colors.dark.backgroundShifted,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: ExtraColors.panelBorder,
    shadowColor: ExtraColors.black,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },

  label: {
    position: 'absolute',
    width: StatusPickerDesign.labelWidth,
    height: StatusPickerDesign.labelHeight,
    justifyContent: 'center',
  },

  labelText: {
    textAlign: 'right',
  },
});

// ============================================================
// RADIAL MENU
// ============================================================

// Selection circle
const menuRadius = 150;
// Inner circle ("none" zone)
const menuInnerRadius = 46;
// Where the soft edge around the menu ends
const menuSurfaceRadius = menuRadius + 60;

export const RadialMenuDesign = {
  radius: menuRadius,

  innerRadius: menuInnerRadius,
  innerStrokeWidth: 2,
  innerStrokeOpacity: 0.9,

  // Soft edge: the menu area is black and dissolves into the darkened screen.
  // It must not be lighter than its surroundings, otherwise the soft edge looks
  // like a glow. Done with gradients instead of expo-blur, so it also works on Android.
  surfaceColor: ExtraColors.black,
  surfaceOpacity: 0.94,
  surfaceFadeStart: menuRadius - 50,
  surfaceRadius: menuSurfaceRadius,

  // The highlighted sector fades out towards the edge of the menu.
  sectorFadeStart: 85,
  sectorOpacity: 0.3,
  sectorFillOpacity: 0.9,

  separatorWidth: 2,
  separatorStops: [
    { offset: 0, opacity: 0.9 },
    { offset: 0.3, opacity: 0.7 },
    { offset: 0.6, opacity: 0.4 },
    { offset: 0.85, opacity: 0.12 },
    { offset: 1, opacity: 0 },
  ],

  labelRadius: menuInnerRadius + (menuRadius - menuInnerRadius) * 0.56,
  labelWidth: 76,
  labelHeight: 56,
} as const;

export const radialMenuStyles = StyleSheet.create({
  backdrop: {
    zIndex: 5,
    backgroundColor: ExtraColors.backdrop,
  },

  menu: {
    position: 'absolute',
    width: menuRadius * 2,
    height: menuRadius * 2,
    zIndex: 10,
  },

  // The drawing is larger than the menu, so the soft edge is not cut off.
  canvas: {
    position: 'absolute',
    top: menuRadius - menuSurfaceRadius,
    left: menuRadius - menuSurfaceRadius,
  },

  label: {
    position: 'absolute',
    width: RadialMenuDesign.labelWidth,
    height: RadialMenuDesign.labelHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // The padding keeps descenders (the "y" in "library") from being cut off.
  labelText: {
    textAlign: 'center',
    paddingVertical: 4,
  },

  plusAnchor: {
    position: 'absolute',
    width: Sizes.buttonHeight,
    height: Sizes.buttonHeight,
    zIndex: 20,
  },
});

// ============================================================
// SCANNER
// ============================================================

export const scannerStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: ExtraColors.black,
  },

  permission: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 16,
  },

  permissionText: {
    textAlign: 'center',
  },

  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 24,
  },

  frame: {
    marginTop: 80,
    width: '85%',
    height: 110,
    borderWidth: 2,
    borderColor: ExtraColors.white,
    borderRadius: Radius.small,
  },

  hintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.small,
    backgroundColor: ExtraColors.cameraOverlay,
  },

  hint: {
    color: ExtraColors.white,
  },

  button: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: Radius.small,
    backgroundColor: ExtraColors.cameraOverlay,
  },
});
