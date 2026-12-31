// path: src/components/UI/radial_menu.tsx
import Plus from 'lucide-react-native/icons/plus';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  useWindowDimensions,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Line, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import {
  Appstyles,
  BackdropDesign,
  Colors,
  RadialMenuDesign,
  SelectedColors,
  Sizes,
  radialMenuStyles as styles,
  ThemedText,
} from '@/styles/theme';
import type { Point } from '@/utils/honeycomb';
import { USE_NATIVE_DRIVER } from '@/utils/native-driver';
import { getClosestSector, getPointAt, getSectorPath, SECTOR_ANGLES, type Sector } from '@/utils/sectors';

const { radius, innerRadius, surfaceRadius, labelRadius, labelWidth, labelHeight } = RadialMenuDesign;

/** A finger that moves less than this still taps. */
const MOVE_THRESHOLD = 8;
const LONG_PRESS_MS = 150;
/** How long the finger rests on a sector until it is chosen without being lifted. */
const CONFIRM_MS = 700;

type Props<S extends Sector> = {
  /**
   * The text of each direction. Two opposite ones share the circle in halves, all four in quarters.
   * Without any, there is no menu, only the button.
   */
  labels: Record<S, string>;
  /** Not called when the finger is lifted in the middle of the opened menu. */
  onSelect: (selection: 'tap' | S) => void;
};

/** Gradient stops that are solid up to `from` and then fade out smoothly until `to`. */
function createFadeStops(from: number, to: number, steps = 8) {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;

    return {
      offset: (from + (to - from) * t) / to,
      opacity: 1 - t * t * (3 - 2 * t),
    };
  });
}

const FADES = [
  {
    id: 'surfaceFade',
    radius: surfaceRadius,
    color: RadialMenuDesign.surfaceColor,
    stops: createFadeStops(RadialMenuDesign.surfaceFadeStart, surfaceRadius),
  },
  {
    id: 'selectedFade',
    radius,
    color: SelectedColors.surface,
    stops: createFadeStops(RadialMenuDesign.sectorFadeStart, radius),
  },
];

type SectorHighlightProps = {
  sector: Sector;
  halfSpan: number;
  /** Grows from 0 to 1 until the sector is chosen. */
  progress: Animated.Value;
};

/** The sector below the finger, which fills up from the middle. */
function SectorHighlight({ sector, halfSpan, progress }: SectorHighlightProps) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const id = progress.addListener(({ value: next }) => setValue(next));
    return () => progress.removeListener(id);
  }, [progress]);

  return (
    <>
      <Path
        d={getSectorPath(sector, halfSpan, innerRadius, radius)}
        fill="url(#selectedFade)"
        fillOpacity={RadialMenuDesign.sectorOpacity}
      />

      {value > 0 && (
        <Path
          d={getSectorPath(sector, halfSpan, innerRadius, innerRadius + (radius - innerRadius) * value)}
          fill="url(#selectedFade)"
          fillOpacity={RadialMenuDesign.sectorFillOpacity}
        />
      )}
    </>
  );
}

function SectorLabel({ sector, label }: { sector: Sector; label: string }) {
  const { x, y } = getPointAt(SECTOR_ANGLES[sector], labelRadius);

  return (
    <View style={[styles.label, { left: radius + x - labelWidth / 2, top: radius + y - labelHeight / 2 }]}>
      <ThemedText type="smallBold" style={styles.labelText}>
        {label}
      </ThemedText>
    </View>
  );
}

/** The plus button. Holding or moving it opens a menu around it. */
export function RadialMenu<S extends Sector>({ labels, onSelect }: Props<S>) {
  const { width, height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();

  /** The same place on every screen. The opened menu has to fit below it. */
  const center: Point = {
    x: width / 2,
    y: Math.min(height * 0.8, height - bottom - radius),
  };

  const sectors = Object.keys(labels) as S[];
  const halfSpan = 180 / sectors.length;
  // One line at the end of each sector.
  const separators = sectors.map(sector => {
    const angle = SECTOR_ANGLES[sector] + halfSpan;
    return { id: `separatorFade-${sector}`, from: getPointAt(angle, innerRadius), to: getPointAt(angle, radius) };
  });

  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState<S | null>(null);

  const [drag] = useState(() => new Animated.ValueXY());
  const [progress] = useState(() => new Animated.Value(0));
  const [backdrop] = useState(() => new Animated.Value(0));

  /** Where the finger touched the button. */
  const touchStart = useRef<Point>({ x: 0, y: 0 });
  const pressTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const menuOpened = useRef(false);
  const gestureDone = useRef(false);
  const selectedRef = useRef<S | null>(null);

  function cancelConfirm() {
    progress.stopAnimation();
    progress.setValue(0);
  }

  function fadeBackdrop(toValue: 0 | 1) {
    Animated.timing(backdrop, {
      toValue,
      duration: toValue === 1 ? BackdropDesign.openMs : BackdropDesign.closeMs,
      easing: toValue === 1 ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }

  function resetGesture() {
    clearTimeout(pressTimer.current);
    cancelConfirm();

    selectedRef.current = null;
    menuOpened.current = false;

    setSelected(null);
    setVisible(false);
    fadeBackdrop(0);

    drag.setValue({ x: 0, y: 0 });
  }

  function openMenu() {
    clearTimeout(pressTimer.current);
    if (!sectors.length || menuOpened.current || gestureDone.current) return;

    menuOpened.current = true;
    setVisible(true);
    fadeBackdrop(1);
  }

  function finishGesture(selection: 'tap' | S | null) {
    gestureDone.current = true;
    resetGesture();
    if (selection) onSelect(selection);
  }

  function selectSector(next: S | null) {
    if (selectedRef.current === next) return;

    selectedRef.current = next;
    setSelected(next);
    cancelConfirm();
    if (!next) return;

    Animated.timing(progress, {
      toValue: 1,
      duration: CONFIRM_MS,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished && !gestureDone.current && selectedRef.current === next) finishGesture(next);
    });
  }

  /** How far the finger is away from where it touched the button. */
  function getMovement({ nativeEvent }: GestureResponderEvent) {
    const x = nativeEvent.pageX - touchStart.current.x;
    const y = nativeEvent.pageY - touchStart.current.y;
    return { x, y, distance: Math.hypot(x, y) };
  }

  function handleGrant({ nativeEvent }: GestureResponderEvent) {
    touchStart.current = { x: nativeEvent.pageX, y: nativeEvent.pageY };
    gestureDone.current = false;
    resetGesture();
    pressTimer.current = setTimeout(openMenu, LONG_PRESS_MS);

    // Keeps native views, such as the list below, from taking over the touch.
    return true;
  }

  function handleMove(event: GestureResponderEvent) {
    if (!sectors.length || gestureDone.current) return;

    const { x, y, distance } = getMovement(event);

    if (!menuOpened.current) {
      if (distance <= MOVE_THRESHOLD) return;
      openMenu();
    }

    // The button stays inside the menu.
    const ratio = distance > radius ? radius / distance : 1;
    drag.setValue({ x: x * ratio, y: y * ratio });

    selectSector(distance > innerRadius ? getClosestSector(sectors, { x, y }) : null);
  }

  function handleRelease(event: GestureResponderEvent) {
    if (gestureDone.current) return;

    const { x, y, distance } = getMovement(event);

    if (!menuOpened.current && distance <= MOVE_THRESHOLD) finishGesture('tap');
    else finishGesture(sectors.length && distance > innerRadius ? getClosestSector(sectors, { x, y }) : null);
  }

  useEffect(() => {
    return () => {
      clearTimeout(pressTimer.current);
      progress.stopAnimation();
      backdrop.stopAnimation();
    };
  }, [backdrop, progress]);

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, Appstyles.backdrop, { opacity: backdrop }]}
      />

      {visible && (
        <View pointerEvents="none" style={[styles.menu, { top: center.y - radius, left: center.x - radius }]}>
          {/* The middle of the menu is at (0, 0). */}
          <Svg
            width={2 * surfaceRadius}
            height={2 * surfaceRadius}
            viewBox={`${-surfaceRadius} ${-surfaceRadius} ${2 * surfaceRadius} ${2 * surfaceRadius}`}
            style={styles.canvas}
          >
            <Defs>
              {separators.map(({ id, from, to }) => (
                <LinearGradient
                  key={id}
                  id={id}
                  gradientUnits="userSpaceOnUse"
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                >
                  {RadialMenuDesign.separatorStops.map(({ offset, opacity }) => (
                    <Stop key={offset} offset={offset} stopColor={Colors.text} stopOpacity={opacity} />
                  ))}
                </LinearGradient>
              ))}

              {FADES.map(fade => (
                <RadialGradient
                  key={fade.id}
                  id={fade.id}
                  gradientUnits="userSpaceOnUse"
                  cx={0}
                  cy={0}
                  fx={0}
                  fy={0}
                  r={fade.radius}
                >
                  {fade.stops.map(({ offset, opacity }) => (
                    <Stop key={offset} offset={offset} stopColor={fade.color} stopOpacity={opacity} />
                  ))}
                </RadialGradient>
              ))}
            </Defs>

            <Circle r={surfaceRadius} fill="url(#surfaceFade)" fillOpacity={RadialMenuDesign.surfaceOpacity} />

            {selected && <SectorHighlight sector={selected} halfSpan={halfSpan} progress={progress} />}

            {separators.map(({ id, from, to }) => (
              <Line
                key={id}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={`url(#${id})`}
                strokeWidth={RadialMenuDesign.separatorWidth}
              />
            ))}

            <Circle
              r={innerRadius - RadialMenuDesign.innerStrokeWidth / 2}
              fill={Colors.background}
              stroke={Colors.text}
              strokeOpacity={RadialMenuDesign.innerStrokeOpacity}
              strokeWidth={RadialMenuDesign.innerStrokeWidth}
            />
          </Svg>

          {sectors.map(sector => <SectorLabel key={sector} sector={sector} label={labels[sector]} />)}
        </View>
      )}

      <Animated.View
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={handleGrant}
        onResponderMove={handleMove}
        onResponderRelease={handleRelease}
        onResponderTerminate={resetGesture}
        style={[
          styles.plusButton,
          {
            left: center.x - Sizes.buttonHeight / 2,
            top: center.y - Sizes.buttonHeight / 2,
            transform: [{ translateX: drag.x }, { translateY: drag.y }],
          },
        ]}
      >
        <Plus color={Colors.background} size={Sizes.icon} />
      </Animated.View>
    </View>
  );
}
