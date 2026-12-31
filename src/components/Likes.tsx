// path: src/components/Likes.tsx
import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type Ref,
} from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View, type ViewProps } from 'react-native';

import { LIKE } from '@/constants/post';
import {
  Appstyles,
  bigLikeNumber,
  bigLikeStart,
  emojiInLine,
  emojiStyle,
  LikeDesign,
  likesMiddle,
  likeStyles,
  ThemedText,
} from '@/styles/theme';
import type { Point } from '@/utils/honeycomb';
import { getLikeStep } from '@/utils/likes';
import { USE_NATIVE_DRIVER } from '@/utils/native-driver';

const { sizes, bigSize, pop, stay, land } = LikeDesign;

const getSize = (likeCount: number) => sizes[getLikeStep(likeCount)];

// --------------------------------------------------
// Likes above the number of answers of a post
// --------------------------------------------------

export type LikesHandle = {
  /** Adds the like of the user, if there is none yet, and shows the number of likes next to the tap on the screen. */
  like: (tap: Point) => void;
};

type LikesProps = {
  ref: Ref<LikesHandle>;
  count: number;
  /** Whether one of them is from the user. */
  liked: boolean;
  onLike: (liked: boolean) => void;
};

/** Gets larger with the number of likes, and is faded without one from the user. */
export function Likes({ ref, count, liked, onLike }: LikesProps) {
  /** The big 🥰 while it can be seen. A new `id` starts it again. */
  const [flight, setFlight] = useState<{ id: number; isNew: boolean; tap?: Point } | null>(null);

  /** A new like is only added to the others once it lands there. */
  const landing = liked && !!flight?.isNew;
  const size = getSize(landing ? count - 1 : count);

  /** Without a tap on the post, it starts right at the likes. */
  function like(tap?: Point) {
    setFlight({ id: (flight?.id ?? 0) + 1, isNew: landing || !liked, tap });
    if (!liked) onLike(true);
  }

  useImperativeHandle(ref, () => ({ like }));

  function handlePress() {
    // Otherwise, the second tap of a double tap would take the new like back.
    if (flight) return;

    if (liked) onLike(false);
    else like();
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Likes: ${count}`}
        accessibilityState={{ selected: liked }}
        // Not below, where the number of answers is.
        hitSlop={{ top: 12, left: 12, right: 12 }}
        onPress={handlePress}
        style={likeStyles.likes}
      >
        <Text
          allowFontScaling={false}
          style={[
            likeStyles.emoji,
            emojiStyle(size),
            emojiInLine(size),
            (landing || !liked) && likeStyles.notLiked,
          ]}
        >
          {LIKE}
        </Text>
      </Pressable>

      {flight && (
        <BigLike
          key={flight.id}
          tap={flight.tap}
          count={count}
          onLanded={() => setFlight(null)}
        />
      )}
    </>
  );
}

// --------------------------------------------------
// Big like
// --------------------------------------------------

const LiftRow = createContext<(lifted: boolean) => void>(() => {});

/** A row of a list with likes. Lies above the next one while a big 🥰 may reach out of it. */
export function LikeRow({ style, onLayout, onFocusCapture, children }: ViewProps) {
  const [lifted, setLifted] = useState(false);

  return (
    <LiftRow value={setLifted}>
      <View
        onLayout={onLayout}
        onFocusCapture={onFocusCapture}
        style={[style, lifted && likeStyles.liftedRow]}
      >
        {children}
      </View>
    </LiftRow>
  );
}

type BigLikeProps = {
  tap?: Point;
  /** The likes it lands on. Their number is shown next to a tap. */
  count: number;
  onLanded: () => void;
};

/** Both ends of the way of the big 🥰 on a post that is this wide. */
type Way = { start: Point; end: Point; width: number };

/** Pops up where the post was tapped, then shrinks and lands exactly on the likes. */
function BigLike({ tap, count, onLanded }: BigLikeProps) {
  const postRef = useRef<ComponentRef<typeof View>>(null);
  const [way, setWay] = useState<Way | null>(null);
  const liftRow = use(LiftRow);

  useEffect(() => {
    liftRow(true);
    return () => liftRow(false);
  }, [liftRow]);

  function findWay() {
    postRef.current?.measure((_x, _y, width, _height, left, top) => {
      const end = likesMiddle(width);
      const start = bigLikeStart(tap ? { x: tap.x - left, y: tap.y - top } : end, width);

      // The post may change on the way.
      setWay(way => way ?? { start, end, width });
    });
  }

  return (
    <View ref={postRef} onLayout={findWay} style={[StyleSheet.absoluteFill, Appstyles.noTouches]}>
      {way && <FlyingLike {...way} endSize={getSize(count)} number={tap && count} onLanded={onLanded} />}
    </View>
  );
}

type FlyingLikeProps = Way & {
  endSize: number;
  number?: number;
  onLanded: () => void;
};

/** The number stays where it is and fades out once the 🥰 flies away. */
function FlyingLike({ start, end, width, endSize, number, onLanded }: FlyingLikeProps) {
  const [popped] = useState(() => new Animated.Value(0));
  const [landed] = useState(() => new Animated.Value(0));
  const handleLanded = useEffectEvent(onLanded);

  useEffect(() => {
    const animation = Animated.sequence([
      // For a moment, it is larger than in the end.
      Animated.timing(popped, {
        toValue: 1,
        duration: pop,
        easing: Easing.out(Easing.back(2.5)),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(landed, {
        toValue: 1,
        delay: stay,
        duration: land,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);

    animation.start(({ finished }) => {
      if (finished) handleLanded();
    });

    return () => animation.stop();
  }, [popped, landed]);

  const change = (from: number, to: number) => landed.interpolate({ inputRange: [0, 1], outputRange: [from, to] });

  return (
    <>
      <Animated.Text
        allowFontScaling={false}
        style={[
          likeStyles.emoji,
          likeStyles.bigLike,
          {
            left: start.x,
            top: start.y,
            transform: [
              { translateX: change(0, end.x - start.x) },
              { translateY: change(0, end.y - start.y) },
              { scale: Animated.multiply(popped, change(1, endSize / bigSize)) },
            ],
          },
        ]}
      >
        {LIKE}
      </Animated.Text>

      {number !== undefined && (
        <Animated.View
          style={[
            likeStyles.numberRoom,
            bigLikeNumber(start, width),
            { opacity: change(1, 0), transform: [{ scale: popped }] },
          ]}
        >
          <ThemedText allowFontScaling={false} style={likeStyles.number}>
            {number}
          </ThemedText>
        </Animated.View>
      )}
    </>
  );
}
