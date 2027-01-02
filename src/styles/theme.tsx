// path: src/styles/theme.tsx
import type { ReactNode } from 'react';
import { PixelRatio, StyleSheet, Text, View, type TextProps } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop, type LinearGradientProps } from 'react-native-svg';

// ============================================================
// COLORS
// ============================================================

export const Colors = {
  text: '#FF982F',
  background: '#080B0E',
  textSecondary: '#A99C8D',
  backgroundShifted: '#49382A',
} as const;

export type ThemeColor = keyof typeof Colors;

/** Buttons and everything else that is selected, and the text and icons on it. */
export const SelectedColors = {
  surface: Colors.text,
  content: Colors.background,
} as const;

/** Colors outside the palette, each for one purpose. */
const ExtraColors = {
  black: '#000000',
  /** Darkens what is behind something: the screen behind a menu, the camera picture behind text. */
  backdrop: 'rgba(0, 0, 0, 0.6)',
  panelBorder: 'rgba(255, 255, 255, 0.12)',
  error: '#E5484D',
  readingNow: '#4CAF50',
} as const;

/** The dot of each book status. */
export const StatusColors = {
  'to-read': '#8F9E3A',
  'reading': Colors.text,
  'sharable': '#B69A42',
} as const;

// ============================================================
// DESIGN TOKENS
// ============================================================

const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  twoAndHalf: 12,
  three: 16,
  four: 24,
} as const;

const Radius = {
  small: 12,
  large: 28,
  round: 999,
} as const;

/**
 * For the height of everything in a list. Otherwise, each item is rounded on its own on most phones,
 * and the lines of neighbours may no longer lie on top of each other after one was moved.
 */
const wholePixels = (size: number) => PixelRatio.roundToNearestPixel(size);

export const Sizes = {
  icon: 48,
  headerIcon: 21,
  postIcon: 18,
  pictureIcon: 48,
  inputHeight: 52,
  buttonHeight: wholePixels(48),
  tabHeight: 56,
  /** Every book takes up the same space. */
  bookHeight: wholePixels(64),
} as const;

/** Contains the icons of the shelves. It is loaded when the app starts. */
export const ICON_FONT = 'lucide';

const FontSizes = {
  label: 10,
  number: 11,
  small: 14,
  default: 16,
  subtitle: 32,
  title: 48,
} as const;

// ============================================================
// SHARED BUILDING BLOCKS
// Used by the styles below. Change them here to change them everywhere.
// ============================================================

const centered = {
  alignItems: 'center',
  justifyContent: 'center',
} as const;

const row = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: Spacing.twoAndHalf,
} as const;

const screen = {
  flex: 1,
  backgroundColor: Colors.background,
} as const;

/** What floats above the darkened screen. */
const floatingSurface = {
  backgroundColor: Colors.backgroundShifted,
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: ExtraColors.panelBorder,
  shadowColor: ExtraColors.black,
  shadowOpacity: 0.35,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
} as const;

/** How long the screen behind a menu takes to darken and to brighten again. */
export const BackdropDesign = {
  openMs: 60,
  closeMs: 150,
} as const;

/** Distance of the library bar from the status bar and the camera. */
const libraryBarTop = Spacing.two;

/** Room for the library bar, which floats above the content. */
const libraryBarSpace = libraryBarTop + Sizes.tabHeight + Spacing.two;

function square(size: number) {
  return { width: size, height: size };
}

// ============================================================
// THEMED TEXT
// ============================================================

const themedTextStyles = StyleSheet.create({
  small: {
    fontSize: FontSizes.small,
    lineHeight: 20,
    fontWeight: '500',
  },
  smallBold: {
    fontSize: FontSizes.small,
    lineHeight: 20,
    fontWeight: '700',
  },
  default: {
    fontSize: FontSizes.default,
    lineHeight: 24,
    fontWeight: '500',
  },
  title: {
    fontSize: FontSizes.title,
    lineHeight: 60,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: FontSizes.subtitle,
    lineHeight: 44,
    fontWeight: '600',
  },
});

/** Text follows the font size of the phone up to this factor, as more would not fit. */
export const MAX_FONT_SCALE = 1.3;

type ThemedTextProps = TextProps & {
  type?: keyof typeof themedTextStyles;
  themeColor?: ThemeColor;
};

export function ThemedText({
  style,
  type = 'default',
  themeColor = 'text',
  ...rest
}: ThemedTextProps) {
  const isHeading = type === 'title' || type === 'subtitle';

  return (
    <Text
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      adjustsFontSizeToFit={isHeading}
      numberOfLines={isHeading ? 1 : undefined}
      minimumFontScale={isHeading ? 0.6 : undefined}
      style={[
        { color: Colors[themeColor] },
        themedTextStyles[type],
        style,
      ]}
      {...rest}
    />
  );
}

// ============================================================
// LINE
// ============================================================

const lineWidth = wholePixels(1);

const bentLine = {
  position: 'absolute',
  left: 0,
  right: 0,
  height: Radius.small,
} as const;

const lineStyles = StyleSheet.create({
  line: {
    height: lineWidth,
    pointerEvents: 'none',
  },

  // As wide as the text next to it.
  straight: {
    marginHorizontal: Spacing.three,
  },

  // Both reach out of the line, but their straight parts lie exactly on it.
  bentUp: {
    ...bentLine,
    bottom: 0,
    borderBottomWidth: lineWidth,
    borderLeftWidth: lineWidth,
    borderRightWidth: lineWidth,
    borderBottomLeftRadius: Radius.small,
    borderBottomRightRadius: Radius.small,
  },

  bentDown: {
    ...bentLine,
    top: 0,
    borderTopWidth: lineWidth,
    borderLeftWidth: lineWidth,
    borderRightWidth: lineWidth,
    borderTopLeftRadius: Radius.small,
    borderTopRightRadius: Radius.small,
  },
});

type LineProps = {
  themeColor?: ThemeColor;
  /** Which way the ends bend: around the item above, the one below or not at all. */
  bend: 'up' | 'down' | 'none';
};

/** A thin line between two items. Its ends can bend up around the item above or down around the one below. */
export function Line({ themeColor = 'text', bend }: LineProps) {
  const color = Colors[themeColor];
  const border = { borderColor: color };

  return (
    <View style={[lineStyles.line, bend === 'none' && [lineStyles.straight, { backgroundColor: color }]]}>
      {bend === 'up' && <View style={[lineStyles.bentUp, border]} />}
      {bend === 'down' && <View style={[lineStyles.bentDown, border]} />}
    </View>
  );
}

// ============================================================
// BOOK
// ============================================================

const pagesWidth = 10;
const pageLineWidth = 0.75;

/** A line down the side of a book, bent to the left. A `bend` of 1 goes as far as there is room. */
function bentPage(bend: number) {
  const right = pagesWidth - pageLineWidth / 2;
  const bentBy = bend * (pagesWidth - pageLineWidth);

  // The curve goes half as far as the point in the middle that pulls it.
  return `M${right} 0Q${right - 2 * bentBy} ${Sizes.bookHeight / 2} ${right} ${Sizes.bookHeight}`;
}

/** A thick book as seen from below: its round back on the left, its pages on the right. */
const bookSides = {
  left: { d: bentPage(1), fill: Colors.background },
  right: { d: [0.2, 0.4, 0.6, 0.8, 1].map(bentPage).join(''), fill: 'none' },
} as const;

/** One side of the front of a book. */
function BookSide({ side }: { side: keyof typeof bookSides }) {
  return (
    <View style={[Appstyles.noTouches, side === 'left' && bookStyles.leftSide]}>
      <Svg width={pagesWidth} height={Sizes.bookHeight}>
        <Path {...bookSides[side]} stroke={Colors.textSecondary} strokeWidth={pageLineWidth} />
      </Svg>
    </View>
  );
}

/** How far a book goes into the depth: to the right and up. */
const depth = { x: Spacing.three, y: wholePixels(12) } as const;

/** The front of a book, together with the lines above and below it. */
const frontHeight = Sizes.bookHeight + 2 * lineWidth;

/** The edges into the depth start in the middle of these lines. */
const upperEdge = depth.y + lineWidth / 2;
const lowerEdge = depth.y + frontHeight - lineWidth / 2;

type FadeProps = Pick<LinearGradientProps, 'id' | 'x1' | 'y1' | 'x2' | 'y2'> & { themeColor: ThemeColor };

/** A color that is gone at the second point. */
function Fade({ themeColor, ...line }: FadeProps) {
  return (
    <LinearGradient {...line} gradientUnits="userSpaceOnUse">
      <Stop offset={0} stopColor={Colors[themeColor]} />
      <Stop offset={1} stopColor={Colors[themeColor]} stopOpacity={0} />
    </LinearGradient>
  );
}

/**
 * What lies behind the front of a book: its top, its right side and the three edges that go there from the corners.
 * They hide what is behind the book, and fade out into the depth.
 */
function BookDepth() {
  const up = { x1: 0, y1: upperEdge, x2: 0, y2: 0 };
  const right = { x1: 0, y1: 0, x2: depth.x, y2: 0 };

  const fades = (
    <Defs>
      <Fade id="top" themeColor="background" {...up} />
      <Fade id="side" themeColor="background" {...right} />
      <Fade id="edge" themeColor="textSecondary" {...right} />
    </Defs>
  );

  return (
    <>
      <View style={bookStyles.top}>
        <Svg width="100%" height={upperEdge}>
          {fades}
          <Path d={`M0 ${upperEdge}L${depth.x} 0V${upperEdge}Z`} fill="url(#top)" />
          <Rect x={depth.x} width="100%" height={upperEdge} fill="url(#top)" />
          <Path d={`M0 ${upperEdge}L${depth.x} 0`} stroke="url(#edge)" strokeWidth={pageLineWidth} />
        </Svg>
      </View>

      <View style={bookStyles.right}>
        <Svg width={depth.x} height={depth.y + frontHeight}>
          {fades}
          <Path d={`M0 ${upperEdge}V0H${depth.x}Z`} fill="url(#top)" />
          <Path d={`M0 ${upperEdge}L${depth.x} 0V${lowerEdge - upperEdge}L0 ${lowerEdge}Z`} fill="url(#side)" />
          <Path
            d={[upperEdge, lowerEdge].map(y => `M0 ${y}l${depth.x} ${-upperEdge}`).join('')}
            stroke="url(#edge)"
            strokeWidth={pageLineWidth}
          />
        </Svg>
      </View>
    </>
  );
}

/**
 * A lying book, with its content on the front. It is solid: whatever is behind it can't be seen.
 * So in a pile, it is enough that each book is drawn above the one below it.
 */
export function BookBody({ children }: { children: ReactNode }) {
  return (
    <View style={bookStyles.body}>
      <BookDepth />

      <View style={bookStyles.front}>
        <View style={bookStyles.surface} />

        <Line themeColor="textSecondary" bend="none" />

        <View style={homeStyles.bookRow}>
          <BookSide side="left" />
          {children}
          <BookSide side="right" />
        </View>

        <Line themeColor="textSecondary" bend="none" />
      </View>
    </View>
  );
}

const bookStyles = StyleSheet.create({
  // The depth is inside, as Android cuts off the rest during the jiggling.
  body: {
    paddingTop: depth.y,
    pointerEvents: 'box-none',
  },

  front: {
    height: frontHeight,
  },

  // As wide as the lines above and below. The round back fills its own part.
  surface: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: Spacing.three,
    right: Spacing.three,
    backgroundColor: Colors.background,
  },

  top: {
    position: 'absolute',
    top: 0,
    left: Spacing.three,
    right: Spacing.three,
    pointerEvents: 'none',
  },

  // Starts at the end of the lines above and below the front.
  right: {
    position: 'absolute',
    top: 0,
    right: Spacing.three - depth.x,
    pointerEvents: 'none',
  },

  // Outside of the lines above and below, but still ends exactly on them.
  leftSide: {
    marginLeft: pageLineWidth - pagesWidth,
  },
});

// ============================================================
// GENERAL STYLES FOR THE APP
// ============================================================

export const Appstyles = StyleSheet.create({
  screen,

  row,

  fill: {
    flex: 1,
  },

  centeredScreen: {
    ...centered,
    flex: 1,
  },

  centeredText: {
    textAlign: 'center',
  },

  noTouches: {
    pointerEvents: 'none',
  },

  backdrop: {
    backgroundColor: ExtraColors.backdrop,
  },

  iconContainer: {
    ...centered,
    ...square(Sizes.icon),
    borderRadius: Radius.small,
    backgroundColor: Colors.backgroundShifted,
  },

  input: {
    backgroundColor: Colors.backgroundShifted,
    padding: Spacing.twoAndHalf,
    height: Sizes.inputHeight,
    borderRadius: Radius.small,
    color: Colors.text,
    fontSize: FontSizes.small,
  },

  button: {
    ...centered,
    height: Sizes.buttonHeight,
    borderRadius: Radius.small,
    backgroundColor: SelectedColors.surface,
  },

  buttonPressed: {
    opacity: 0.7,
  },

  buttonDisabled: {
    opacity: 0.5,
  },

  // For buttons that should not stand out.
  quietButton: {
    backgroundColor: Colors.backgroundShifted,
  },

  secondaryButton: {
    marginTop: Spacing.four,
  },

  onSelected: {
    color: SelectedColors.content,
  },

  container: {
    ...screen,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
  },

  fontIcon: {
    ...square(Sizes.headerIcon),
    fontFamily: ICON_FONT,
    fontSize: Sizes.headerIcon,
    lineHeight: Sizes.headerIcon,
    includeFontPadding: false,
  },

  headerContainer: {
    ...row,
    marginBottom: Spacing.four,
  },

  inputGroup: {
    marginBottom: Spacing.three,
  },

  label: {
    fontSize: FontSizes.label,
    letterSpacing: 1.2,
    color: Colors.textSecondary,
    marginBottom: Spacing.two,
  },

  error: {
    marginTop: Spacing.three,
    color: ExtraColors.error,
  },
});

// ============================================================
// HUGA
// ============================================================

const mascotSize = 128;
const eyeSize = mascotSize / 10;

export const hugaStyles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: Spacing.three,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.three,
    paddingHorizontal: Spacing.four,
  },

  mascot: {
    ...row,
    ...square(mascotSize),
    justifyContent: 'center',
    gap: 2 * eyeSize,
    alignSelf: 'center',
    borderRadius: Radius.round,
    backgroundColor: Colors.backgroundShifted,
  },

  eye: {
    ...square(eyeSize),
    borderRadius: Radius.round,
    backgroundColor: Colors.text,
  },

  bubble: {
    padding: Spacing.three,
    borderWidth: lineWidth,
    borderColor: Colors.text,
    borderRadius: Radius.small,
  },

  // Can't be seen, not even the emojis. Android ignores a color that is completely transparent.
  untyped: {
    color: `${Colors.background}01`,
  },
});

// ============================================================
// HOME SCREEN
// ============================================================

const shelfNamePadding = wholePixels((Sizes.buttonHeight - themedTextStyles.default.lineHeight) / 2);

/** What a book leaves free above its title and below its authors. */
const bookTextSpace = (Sizes.bookHeight - themedTextStyles.default.lineHeight - themedTextStyles.small.lineHeight) / 2;

export const homeStyles = StyleSheet.create({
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
    paddingTop: libraryBarSpace,
  },

  // As large as the list in sight, but next to the screen.
  listBeside: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: '100%',
    width: '100%',
  },

  listEmpty: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },

  // The text is as far away from the lines above and below as from the sides.
  bookRow: {
    ...row,
    height: Sizes.bookHeight,
    paddingHorizontal: Spacing.three,
  },

  // Its depth lies behind the book above, and both share the line between them.
  bookInPile: {
    marginTop: -depth.y,
    marginBottom: -lineWidth,
    pointerEvents: 'box-none',
  },

  // Its last book hides the depth of the one below.
  pileAbove: {
    zIndex: 1,
  },

  // As high as the book, so that it can be tapped everywhere.
  bookText: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
  },

  // Reach down to the end of the book, so that they are easy to tap.
  bookAuthors: {
    paddingBottom: bookTextSpace,
    marginBottom: -bookTextSpace,
  },

  shelfHeader: {
    ...row,
    minHeight: Sizes.buttonHeight,
    paddingHorizontal: Spacing.three,
  },

  // What follows the name lies at the right end.
  shelfEnd: {
    marginLeft: 'auto',
  },

  // As high as the header, so that it is easy to tap.
  shelfName: {
    flexShrink: 1,
    paddingVertical: shelfNamePadding,
  },

  // Looks like the name it replaces.
  shelfNameInput: {
    ...themedTextStyles.default,
    flex: 1,
    paddingHorizontal: 0,
    paddingVertical: shelfNamePadding,
    color: Colors.text,
    textAlignVertical: 'center',
  },

  nameNotAllowed: {
    color: Colors.textSecondary,
  },

  // Hides what is below a dragged shelf.
  shelfSurface: {
    position: 'absolute',
    inset: 0,
    borderRadius: Radius.small,
    backgroundColor: Colors.background,
  },

  // Lies exactly on the last line of the shelf above.
  shelfTop: {
    position: 'absolute',
    top: -lineWidth,
    left: 0,
    right: 0,
  },

  // Connects the bent ends of the lines above and below a closed shelf to a box.
  // Reaches a little into them, so that no gap is visible.
  closedShelfSides: {
    position: 'absolute',
    top: Radius.small - 2 * lineWidth,
    bottom: Radius.small - lineWidth,
    left: 0,
    right: 0,
    borderLeftWidth: lineWidth,
    borderRightWidth: lineWidth,
    borderColor: Colors.text,
    pointerEvents: 'none',
  },

  // The names on it stay readable.
  dropTarget: {
    borderRadius: Radius.small,
    backgroundColor: Colors.backgroundShifted,
  },
});

// ============================================================
// SEARCH GRID
// ============================================================

/** How many items are next to each other. */
export const GRID_COLUMNS = 6;

export const searchGridStyles = StyleSheet.create({
  item: {
    ...centered,
    flex: 1 / GRID_COLUMNS,
    height: Sizes.tabHeight,
  },

  mark: {
    ...centered,
    ...square(48),
    borderRadius: Radius.round,
  },

  markSelected: {
    backgroundColor: SelectedColors.surface,
  },
});

// ============================================================
// FEED
// ============================================================

const postButtonSize = 32;
/** The button lies in the middle of the line, so one half is in the post above and one in the post below. */
const postButtonHalf = postButtonSize / 2;

/** How far answers to answers are moved to the right. */
const nestedIndent = Spacing.four;

const postLine = {
  position: 'absolute',
  left: 0,
  right: 0,
  // Behind the buttons of the post and of its answers.
  zIndex: -10,
} as const;

export const feedStyles = StyleSheet.create({
  // Above every other post, the end of the one before it has the room for the line.
  list: {
    paddingTop: homeStyles.bookList.paddingTop + lineWidth + postButtonHalf,
  },

  // Ends on the line above the first post, not on the post itself.
  pullPreview: {
    paddingBottom: postButtonHalf,
  },

  // Reaches down to the line, where the button lies on top of it.
  post: {
    ...row,
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two + postButtonHalf,
  },

  nested: {
    paddingLeft: Spacing.three + nestedIndent,
  },

  // As far away from the line below as from the one above.
  hidden: {
    paddingHorizontal: Spacing.three,
    paddingBottom: lineWidth + 2 * postButtonHalf,
  },

  // Leaves as much room for the line of the first post as the top of the list.
  header: {
    paddingBottom: Spacing.four + lineWidth + postButtonHalf,
  },

  // Its button lies above the line of the first post.
  newPost: {
    zIndex: 1,
  },

  // Next to the screen, where they take no space and no touches, but already have their size.
  prepared: {
    position: 'absolute',
    left: '100%',
    width: '100%',
  },

  authorLine: {
    flexDirection: 'row',
    gap: Spacing.one,
  },

  // Only as wide as the name, so that the rest of the line still opens the post.
  author: {
    flexShrink: 1,
  },

  // The room for the button, around the line.
  postEnd: {
    ...centered,
    height: lineWidth + 2 * postButtonHalf,
    marginTop: -postButtonHalf,
    pointerEvents: 'box-none',
  },

  // In the middle of the end of the post before it.
  lineAbove: {
    ...postLine,
    top: -lineWidth - postButtonHalf,
  },

  lineBelow: {
    ...postLine,
    bottom: postButtonHalf,
  },

  nestedLine: {
    marginLeft: nestedIndent,
  },

  postButton: {
    ...centered,
    ...square(postButtonSize),
    borderRadius: Radius.round,
    backgroundColor: Colors.backgroundShifted,
  },

  sendButton: {
    backgroundColor: SelectedColors.surface,
  },

  // Like the sides of a closed shelf, but the lines are half a button away from the edges of the post.
  closedPostSides: {
    top: Radius.small - 2 * lineWidth - postButtonHalf,
    bottom: Radius.small - lineWidth + postButtonHalf,
  },

  italic: {
    fontStyle: 'italic',
  },

  // Looks like the text of a post.
  draftInput: {
    ...themedTextStyles.default,
    padding: 0,
    color: Colors.text,
    textAlignVertical: 'top',
  },
});

// ============================================================
// LIKES
// ============================================================

/** Emojis are wider and higher than their font size. */
const emojiSpace = 1.3;

export const LikeDesign = {
  /** One for each step in src/utils/likes.ts. */
  sizes: [12, 14, 16, 18, 20, 22, 24],
  bigSize: 56,
  numberHeight: themedTextStyles.subtitle.lineHeight,

  // Milliseconds
  pop: 220,
  turn: 400,
  stay: 400,
  land: 200,
} as const;

export function emojiStyle(size: number) {
  const space = Math.round(size * emojiSpace);
  return { ...square(space), fontSize: size, lineHeight: space };
}

/** The likes are above the number of answers, in the first line of the post. */
const likesHeight = themedTextStyles.default.lineHeight;
const likesRight = Spacing.three;

/** As wide as the largest emoji, so that the likes of all posts are exactly below each other. */
const likesWidth = emojiStyle(Math.max(...LikeDesign.sizes)).width;

/** Makes an emoji as high as the line for the layout, no matter how large it is. So its middle is always in the same place. */
export function emojiInLine(size: number) {
  return { marginVertical: (likesHeight - emojiStyle(size).height) / 2 };
}

/** The middle of the likes on a post that is this wide. */
export function likesMiddle(postWidth: number) {
  return { x: postWidth - likesRight - likesWidth / 2, y: likesHeight / 2 };
}

/** Around the number of likes, above and below it. */
const numberPadding = Spacing.half;

const bigLikeHalf = emojiStyle(LikeDesign.bigSize).width / 2;

/** The top of the list, as seen from the first post. */
const listTop = -feedStyles.list.paddingTop;

/** The big 🥰 starts at the tap, but not so close to the sides or the top of the list that it would be cut off. */
export function bigLikeStart(tap: { x: number; y: number }, postWidth: number) {
  return {
    x: Math.min(Math.max(tap.x, bigLikeHalf), postWidth - bigLikeHalf),
    y: Math.max(tap.y, listTop + bigLikeHalf),
  };
}

/** The number of likes is next to the big 🥰, on the side with more room. */
export function bigLikeNumber({ x, y }: { x: number; y: number }, postWidth: number) {
  const distance = bigLikeHalf + Spacing.one;

  return {
    top: y - LikeDesign.numberHeight / 2 - numberPadding,
    ...(x < postWidth / 2 ? { left: x + distance } : { right: postWidth - x + distance }),
  };
}

export const likeStyles = StyleSheet.create({
  likes: {
    alignItems: 'center',
    position: 'absolute',
    top: 0,
    right: likesRight,
    width: likesWidth,
  },

  // Keeps the room for the likes free.
  belowLikes: {
    minWidth: likesWidth,
    marginTop: likesHeight,
    textAlign: 'center',
  },

  numberRoom: {
    position: 'absolute',
    paddingHorizontal: Spacing.two,
    paddingVertical: numberPadding,
    borderRadius: Radius.small,
    backgroundColor: Colors.backgroundShifted,
  },

  // Only one digit of a wheel can be seen.
  wheels: {
    flexDirection: 'row',
    height: LikeDesign.numberHeight,
    overflow: 'hidden',
  },

  // All of them are equally wide, so nothing moves aside while one of them turns.
  digit: {
    ...themedTextStyles.subtitle,
    fontVariant: ['tabular-nums'],
  },

  emoji: {
    textAlign: 'center',
    includeFontPadding: false,
  },

  notLiked: {
    opacity: 0.45,
  },

  // Its middle lies on the point it is placed at.
  bigLike: {
    ...emojiStyle(LikeDesign.bigSize),
    position: 'absolute',
    margin: -bigLikeHalf,
  },
});

// ============================================================
// SIDEBAR
// ============================================================

/** Share of the width of the screen. */
export const sidebarShare = 2 / 3;

export const sidebarStyles = StyleSheet.create({
  // The panel waits next to the screen.
  layer: {
    overflow: 'hidden',
  },

  panel: {
    position: 'absolute',
    right: 0,
    marginVertical: Spacing.four,
    width: `${100 * sidebarShare}%`,
    borderWidth: lineWidth,
    borderRightWidth: 0,
    borderColor: Colors.text,
    borderTopLeftRadius: Radius.large,
    borderBottomLeftRadius: Radius.large,
    backgroundColor: Colors.background,
  },

  content: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
  },

  check: {
    ...row,
    minHeight: Sizes.buttonHeight,
  },
});

// ============================================================
// REACTIONS
// ============================================================

const reactionHeight = 22;
const reactionPadding = 10;

const optionSize = 44;
const markSize = 56;

export const ReactionDesign = {
  // The hexagon of emojis
  /** How many rings of emojis are around the middle. */
  rings: 2,
  /** From the middle of one emoji to the next. */
  distance: 46,
  /** From the middle of the outer emojis to the edge of the hexagon. */
  edge: 28,
  /** How far the finger may be from the middle of an emoji to choose it. Covers the whole hexagon. */
  reach: 36,
  optionSize,
  /** Distance of the hexagon from the finger and the sides of the screen. */
  fingerGap: Spacing.four,
  margin: Spacing.two,

  /** How much an emoji grows while it is right below the finger, and the size of the circle behind it. */
  heldScale: 1.4,
  markSize,

  // Milliseconds
  hold: 220,
  fade: 150,
  /** The circle on its way from one emoji to the next. */
  glide: 120,
  slide: 250,
} as const;

/** The hexagon grows out of the finger and goes a tiny bit too far at first. */
export const HEXAGON_SPRING = { duration: 300, dampingRatio: 0.75 } as const;

export const reactionStyles = StyleSheet.create({
  // To the right of the button. Stands on the line, so that it is clear that it belongs to the post above it.
  room: {
    position: 'absolute',
    bottom: postButtonHalf + lineWidth,
    left: '50%',
    right: Spacing.three,
    flexDirection: 'row',
    marginLeft: postButtonHalf,
    pointerEvents: 'box-none',
  },

  // Only as wide as needed.
  reactions: {
    flexGrow: 0,
  },

  reactionsContent: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.half,
  },

  // The padding makes it easier to tap.
  reaction: {
    ...row,
    gap: Spacing.half,
    height: reactionHeight + reactionPadding,
    paddingTop: reactionPadding,
  },

  // Lies on the end of the reactions while there are more of them.
  more: {
    ...centered,
    position: 'absolute',
    bottom: 0,
    height: reactionHeight,
    width: Spacing.three,
    backgroundColor: Colors.background,
  },

  emoji: emojiStyle(16),

  hexagon: {
    position: 'absolute',
    pointerEvents: 'none',
  },

  // Like the options, its middle lies on the point it is placed at.
  mark: {
    position: 'absolute',
    margin: -markSize / 2,
  },

  option: {
    ...centered,
    ...square(optionSize),
    position: 'absolute',
    margin: -optionSize / 2,
  },

  optionEmoji: emojiStyle(26),

  // Leaves some of the darkened screen free, where a tap closes it.
  search: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: Spacing.three,
    paddingHorizontal: Spacing.four,
    borderWidth: lineWidth,
    borderBottomWidth: 0,
    borderColor: Colors.text,
    borderTopLeftRadius: Radius.large,
    borderTopRightRadius: Radius.large,
    backgroundColor: Colors.background,
  },
});

// ============================================================
// PROFILE
// ============================================================

/** Largest size of a day, including the space around its dot. */
const daySize = 24;
/** Share of a day on each side of its dot. */
const daySpace = 1 / 5;
const dayMargin = Math.round(daySize * daySpace);
/** Both for a calendar whose days can be tapped. */
const largeDaySize = 64;
const largeDaySpace = 1 / 10;
/** A month has up to six lines. */
const monthHeight = 6 * daySize;

const coverWidth = 96;

/** Seven days fit next to each other on every screen: they get smaller where there is less room. */
export function daySizes(roomWidth: number, large = false) {
  const maxSize = large ? largeDaySize : daySize;
  const space = large ? largeDaySpace : daySpace;
  // Only whole numbers, as the last day of a line would move to the next one if the sum was a tiny bit too large.
  const size = Math.min(maxSize, Math.floor(roomWidth / 7));
  const margin = Math.round(size * space);

  return {
    line: { width: 7 * size },
    day: { ...square(size - 2 * margin), margin },
    // Always as high as the longest month and its name, so that nothing below moves.
    month: { minHeight: 6 * maxSize + Spacing.one + themedTextStyles.small.lineHeight },
  };
}

export const profileStyles = StyleSheet.create({
  content: {
    gap: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.four,
  },

  // Everything but the covers, which can be scrolled up to the edges of the screen.
  section: {
    marginHorizontal: Spacing.three,
  },

  // As high as the dots of the longest month next to it.
  picture: {
    ...centered,
    ...square(monthHeight - 2 * dayMargin),
    alignSelf: 'flex-start',
    borderRadius: Radius.round,
    backgroundColor: Colors.backgroundShifted,
  },

  // Fills a corner that the round picture leaves free, like the journal below it.
  editPictureButton: {
    position: 'absolute',
    top: 0,
    left: 0,
  },

  // As far from the corner as the icons, which don't fill their space either.
  readingDot: {
    ...square(12),
    position: 'absolute',
    bottom: Spacing.half,
    left: Spacing.half,
    borderRadius: Radius.round,
    backgroundColor: Colors.textSecondary,
  },

  readingDotActive: {
    backgroundColor: ExtraColors.readingNow,
  },

  // The dot on the own profile. It has room for an icon.
  journalButton: {
    ...centered,
    ...square(30),
    position: 'absolute',
    bottom: 0,
    left: 0,
    borderRadius: Radius.round,
    backgroundColor: Colors.textSecondary,
  },

  // Cuts off the month while it is swiped out. The space around the outer dots lies outside of the layout.
  monthArea: {
    flex: 1,
    margin: -dayMargin,
    overflow: 'hidden',
  },

  month: {
    alignItems: 'center',
    gap: Spacing.one,
  },

  days: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  day: {
    ...centered,
    borderRadius: Radius.round,
    backgroundColor: Colors.textSecondary,
  },

  // Takes up the space of a day that belongs to the month before.
  dayGap: {
    opacity: 0,
  },

  dayActive: {
    backgroundColor: StatusColors.sharable,
  },

  covers: {
    gap: Spacing.twoAndHalf,
    paddingTop: Spacing.two,
    paddingHorizontal: Spacing.three,
  },

  cover: {
    ...centered,
    width: coverWidth,
    height: coverWidth * 1.5,
    padding: Spacing.two,
    borderRadius: Radius.small,
    backgroundColor: Colors.backgroundShifted,
  },
});

// ============================================================
// SLIDER
// ============================================================

const thumbSize = 18;
const trackHeight = 4;

export const sliderStyles = StyleSheet.create({
  slider: {
    ...row,
    flex: 1,
    gap: Spacing.two,
  },

  // High enough for a finger.
  room: {
    flex: 1,
    height: Sizes.buttonHeight,
    justifyContent: 'center',
  },

  track: {
    height: trackHeight,
    borderRadius: Radius.round,
    backgroundColor: Colors.backgroundShifted,
    overflow: 'hidden',
  },

  filled: {
    height: trackHeight,
    backgroundColor: Colors.text,
  },

  // Its middle lies on the value.
  thumb: {
    ...square(thumbSize),
    position: 'absolute',
    marginLeft: -thumbSize / 2,
    borderRadius: Radius.round,
    backgroundColor: Colors.text,
  },
});

// ============================================================
// JOURNAL
// ============================================================

export const JournalDesign = {
  /** As many as the largest number of pages has. */
  digits: 5,
} as const;

/** The text of a book in a list starts here, as seen from the edge of the screen. */
const bookTextLeft = homeStyles.bookList.paddingHorizontal + homeStyles.bookRow.paddingHorizontal + pageLineWidth + row.gap;

/** What stays in sight of a book that has slid to the left: a part of its text and its pages. */
const slidBook = { textLeft: Spacing.two, textWidth: 56 } as const;
const slidBookWidth = slidBook.textLeft + slidBook.textWidth + row.gap + pagesWidth + homeStyles.bookRow.paddingHorizontal;

/** As wide as the depth of a book, so that the slider is gone behind the book when the notes lie next to it. */
const activityGap = depth.x;

/** Has room for four digits. */
const numberWidth = 30;

/** As much of the notes can be seen next to the slider, so that one knows they are there. */
const notesPeek = Spacing.two;

/** Where everything lies in a line of the journal on a screen this wide. */
export function getJournalLine(width: number) {
  const room = width - slidBookWidth;
  const sliderWidth = room - activityGap - notesPeek;
  const notesWidth = room - Spacing.three;

  return {
    bookSlide: room - homeStyles.bookList.paddingHorizontal,
    textSlide: bookTextLeft - slidBook.textLeft,
    slider: { width: sliderWidth },
    notes: { width: notesWidth },
    // Otherwise it would only be as wide as the screen, and Android ignores touches outside of it.
    activity: { width: sliderWidth + activityGap + notesWidth },
    /** How far the line slides to show the whole book, then the slider and then the notes, which start off screen. */
    stops: [0, room, room + sliderWidth + activityGap],
  };
}

export const journalStyles = StyleSheet.create({
  // The plus button floats above its end.
  list: {
    gap: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: homeStyles.bookList.paddingBottom,
  },

  question: {
    paddingHorizontal: Spacing.three,
  },

  // In a pile, like in a library. All of it can be touched, also between the slider and the notes.
  line: {
    ...homeStyles.bookInPile,
    pointerEvents: 'auto',
  },

  // As wide as the books in a library.
  book: {
    marginHorizontal: homeStyles.bookList.paddingHorizontal,
  },

  // Cuts off what does not fit on the book while it slides.
  bookText: {
    ...homeStyles.bookText,
    overflow: 'hidden',
  },

  slidBookText: {
    width: slidBook.textWidth,
  },

  // Between the lines above and below the book.
  activity: {
    ...row,
    gap: activityGap,
    position: 'absolute',
    top: depth.y + lineWidth,
    left: '100%',
    height: Sizes.bookHeight,
  },

  // The slider gets all the room that the numbers leave.
  progress: {
    ...row,
    gap: Spacing.two,
  },

  numbers: {
    gap: Spacing.half,
  },

  numberLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.half,
  },

  number: {
    ...themedTextStyles.small,
    fontSize: FontSizes.number,
    width: numberWidth,
    padding: 0,
    borderRadius: Spacing.one,
    color: Colors.text,
    backgroundColor: Colors.backgroundShifted,
    textAlign: 'center',
  },

  // At least as wide as the numbers that can be changed.
  fixedNumber: {
    fontSize: FontSizes.number,
    minWidth: numberWidth,
    textAlign: 'center',
  },

  // Its text can be scrolled, so that every line is as high as a book.
  note: {
    height: Sizes.bookHeight - 2 * Spacing.half,
    paddingHorizontal: Spacing.twoAndHalf,
    paddingVertical: Spacing.one,
    borderRadius: Radius.small,
    color: Colors.text,
    backgroundColor: Colors.backgroundShifted,
    fontSize: FontSizes.small,
    textAlignVertical: 'top',
  },

  // Below the title of its book.
  recordedNote: {
    marginTop: Spacing.two,
    marginLeft: bookTextLeft - homeStyles.bookList.paddingHorizontal,
    marginRight: homeStyles.bookRow.paddingHorizontal,
  },

  recordButton: {
    marginHorizontal: Spacing.three,
    marginVertical: Spacing.two,
  },

  dayHeader: {
    minHeight: Sizes.buttonHeight,
    paddingHorizontal: Spacing.three,
  },

  calendar: {
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
});

// ============================================================
// LIBRARY PAGE
// ============================================================

export const libraryStyles = StyleSheet.create({
  // Above the feed, which has less space at its sides than the text on this page.
  header: {
    gap: Spacing.three,
    marginHorizontal: -homeStyles.bookList.paddingHorizontal,
  },

  section: {
    marginHorizontal: Spacing.three,
  },

  // Looks like the name it replaces.
  nameInput: {
    ...themedTextStyles.subtitle,
    padding: 0,
    color: Colors.text,
  },

  // Can be scrolled up to the edges of the screen.
  editors: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },

  editor: {
    ...row,
    paddingHorizontal: Spacing.three,
  },

  handleInput: {
    ...themedTextStyles.smallBold,
    minWidth: 120,
    height: '100%',
    padding: 0,
    color: Colors.text,
  },
});

// ============================================================
// LIBRARY SELECTOR
// ============================================================

const libraryItemPadding = Spacing.one;

export const LibrarySelectorDesign = {
  itemPadding: libraryItemPadding,
  /** Share of the bar for each library, and for the selected one after a few seconds. */
  itemShare: 1 / 3,
  wideShare: 4 / 5,
  /** Takes as long as the libraries next to it need to move aside. */
  chipTransition: {
    transitionProperty: 'width',
    transitionDuration: '300ms',
    transitionTimingFunction: 'ease-in-out',
  },
} as const;

export const librarySelectorStyles = StyleSheet.create({
  libraryBar: {
    width: '100%',
    height: Sizes.tabHeight,
    alignSelf: 'center',
    borderRadius: Radius.large,
    backgroundColor: Colors.backgroundShifted,
    overflow: 'hidden',
    justifyContent: 'center',
  },

  libraryItem: {
    height: Sizes.tabHeight,
    padding: libraryItemPadding,
    justifyContent: 'center',
  },

  libraryChip: {
    ...centered,
    height: Sizes.tabHeight - 2 * libraryItemPadding,
    borderRadius: Radius.round,
    paddingHorizontal: Spacing.one,
    overflow: 'hidden',
  },

  libraryChipSelected: {
    backgroundColor: SelectedColors.surface,
  },

  libraryName: {
    textAlign: 'center',
  },
});

// ============================================================
// REORDERABLE LISTS
// ============================================================

export const JiggleDesign = {
  /** How far items turn to each side, in degrees. */
  angle: 0.6,
  /** Milliseconds to turn to both sides and back. */
  duration: 260,
} as const;

// ============================================================
// BOUNCY SCROLL VIEW
// ============================================================

export const bouncyStyles = StyleSheet.create({
  // Takes no space: the preview lies above the content, with its last line on the first one of the content,
  // which also takes no space.
  previewAnchor: {
    height: 0,
    pointerEvents: 'none',
  },

  preview: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
});

// ============================================================
// BOOK STATUS PICKER
// ============================================================

export const StatusPickerDesign = {
  // Collapsed (the little indicator inside the card)
  // Together as high as the title and author next to it.
  dotSmall: 8,
  gapSmall: Spacing.one,

  // Expanded (the overlay)
  dotLarge: 20,
  /** Distance between dot centers, also the swipe distance per step. */
  pitchLarge: 36,
  panelPaddingRight: 18,
  panelPaddingLeft: Spacing.twoAndHalf,
  panelPaddingVertical: Spacing.three,
  panelRadius: Radius.large,
  labelWidth: 100,
  labelHeight: 20,
  labelGap: 14,
  layerMargin: Spacing.two,
  /** Keeps the panel out from under the library bar. */
  layerMarginTop: libraryBarSpace,
} as const;

export const statusPickerStyles = StyleSheet.create({
  dots: {
    ...centered,
    gap: StatusPickerDesign.gapSmall,
  },

  hidden: {
    opacity: 0,
  },

  dot: {
    ...square(StatusPickerDesign.dotSmall),
    borderRadius: Radius.round,
  },

  absolute: {
    position: 'absolute',
  },

  panel: {
    ...floatingSurface,
    position: 'absolute',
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
  sectorFillOpacity: 0.5,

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
  menu: {
    ...square(menuRadius * 2),
    position: 'absolute',
  },

  // The drawing is larger than the menu, so the soft edge is not cut off.
  canvas: {
    position: 'absolute',
    top: menuRadius - menuSurfaceRadius,
    left: menuRadius - menuSurfaceRadius,
  },

  label: {
    ...centered,
    position: 'absolute',
    width: RadialMenuDesign.labelWidth,
    height: RadialMenuDesign.labelHeight,
  },

  // The padding keeps descenders (the "y" in "library") from being cut off.
  labelText: {
    textAlign: 'center',
    paddingVertical: Spacing.one,
  },

  plusButton: {
    ...centered,
    ...square(Sizes.buttonHeight),
    position: 'absolute',
    borderRadius: Radius.round,
    backgroundColor: Colors.text,
  },
});

// ============================================================
// NOTICE
// ============================================================

export const NoticeDesign = {
  shownMs: 2500,
  fadeInMs: 150,
  fadeOutMs: 1000,
} as const;

export const noticeStyles = StyleSheet.create({
  // Fits below the plus button.
  notice: {
    ...floatingSurface,
    position: 'absolute',
    left: Spacing.four,
    right: Spacing.four,
    marginBottom: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.small,
    pointerEvents: 'none',
  },
});

// ============================================================
// READING MODE
// ============================================================

const ringSize = 160;

export const ReadingModeDesign = {
  // The shares of the way to the reading mode (inputRange) and what can be seen by then (outputRange).

  /** How dark the whole screen is. */
  dim: { inputRange: [0, 0.4, 0.75, 1], outputRange: [0, 0.5, 0.5, 1] },
  /** How much the dark edge is enlarged. At first, its clear middle is larger than any screen. */
  edge: { inputRange: [0.1, 0.5, 1], outputRange: [30, 12, 4], extrapolate: 'clamp' },
  picture: { inputRange: [0.85, 1], outputRange: [0, 1], extrapolate: 'clamp' },

  /** Where the dark edge starts and where it is completely dark, in shares of the way from the middle. */
  edgeStart: 0.2,
  edgeEnd: 0.45,

  pictureWidth: 180,

  /** Shares of the time until all rings are gone. The last one ends exactly then. */
  ringDelays: [0, 0.2, 0.4],
  ringDuration: 0.6,
  /** How far a finger moves until there are new rings. */
  ringDistance: 60,
} as const;

export const readingModeStyles = StyleSheet.create({
  // Gets all touches itself, because what is inside may be gone before a touch ends.
  layer: {
    overflow: 'hidden',
    pointerEvents: 'box-only',
  },

  // Drawn at a quarter of its size and enlarged, which can't be seen on something so soft.
  edge: {
    width: '25%',
    height: '25%',
  },

  // Its middle lies on the point it is placed at.
  ring: {
    ...square(ringSize),
    position: 'absolute',
    margin: -ringSize / 2,
    borderRadius: Radius.round,
    borderWidth: 1.5,
    borderColor: Colors.textSecondary,
  },
});

// ============================================================
// SCANNER
// ============================================================

export const scannerStyles = StyleSheet.create({
  permission: {
    ...centered,
    padding: Spacing.four,
    gap: Spacing.three,
  },

  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.four,
  },

  frame: {
    marginTop: 80,
    width: '85%',
    height: 110,
    borderWidth: 2,
    borderColor: Colors.text,
    borderRadius: Radius.small,
  },

  // Text on the camera picture.
  hint: {
    paddingVertical: Spacing.twoAndHalf,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.small,
    backgroundColor: ExtraColors.backdrop,
  },

  button: {
    paddingHorizontal: Spacing.four,
  },
});
