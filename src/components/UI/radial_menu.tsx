// path: src/components/UI/radial_menu.tsx
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import {
    Animated,
    Easing,
    type GestureResponderEvent,
    StyleSheet,
    useWindowDimensions,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
    Circle,
    Defs,
    G,
    Line,
    LinearGradient,
    Path,
    RadialGradient,
    Stop,
} from 'react-native-svg';

import {
    Appstyles,
    Colors,
    RadialMenuDesign,
    SelectedColors,
    Sizes,
    radialMenuStyles as styles,
    ThemedText,
} from '@/styles/theme';

// --------------------------------------------------
// Configuration
// --------------------------------------------------

const {
    radius: MENU_RADIUS,
    innerRadius: INNER_RADIUS,
    surfaceRadius: SURFACE_RADIUS,
    labelRadius: LABEL_RADIUS,
    labelWidth: LABEL_WIDTH,
    labelHeight: LABEL_HEIGHT,
} = RadialMenuDesign;

// The drawing is larger than the menu, so the soft edge is not cut off.
const CANVAS_BLEED = SURFACE_RADIUS - MENU_RADIUS;
const CANVAS_SIZE = SURFACE_RADIUS * 2;

// Backdrop (same timing as in BookStatusPicker)
const BACKDROP_OPEN_MS = 60;
const BACKDROP_CLOSE_MS = 150;

// Gesture
const MOVE_THRESHOLD = 8;
const LONG_PRESS_DELAY = 150;
const CONFIRM_DURATION = 700;

// --------------------------------------------------
// Types
// --------------------------------------------------

export type Direction = 'up' | 'right' | 'down' | 'left' | null;

export type RadialMenuSelection =
    | Exclude<Direction, null>
    | 'tap'
    | 'none';

type Sector = Exclude<Direction, null>;

type Position = {
    x: number;
    y: number;
};

/** Two opposite directions share the circle in halves, all four in quarters. */
type Labels =
    | Record<Sector, string>
    | Record<'left' | 'right', string>
    | Record<'up' | 'down', string>;

type Props = {
    /** The text of each direction that can be chosen. */
    labels?: Labels;
    onSelect: (selection: RadialMenuSelection) => void;
};

// --------------------------------------------------
// Sector data
// --------------------------------------------------

const SECTOR_CENTER_ANGLE: Record<Sector, number> = {
    up: -90,
    right: 0,
    down: 90,
    left: 180,
};

const LIBRARY_LABELS: Labels = {
    up: 'New\nlibrary',
    right: 'Add\nentry',
    down: 'Search\nbooks',
    left: 'Add\nISBN',
};

// --------------------------------------------------
// Geometry helpers
// --------------------------------------------------

function polar(angleDegrees: number, radius: number): Position {
    const radians = (angleDegrees * Math.PI) / 180;

    return {
        x: MENU_RADIUS + radius * Math.cos(radians),
        y: MENU_RADIUS + radius * Math.sin(radians),
    };
}

/** The sector whose center is closest to the direction of the movement. */
function getDirection(
    sectors: Sector[],
    dx: number,
    dy: number,
): Sector {
    const angle = Math.atan2(dy, dx) * (180 / Math.PI);

    function distanceTo(sector: Sector) {
        const difference = Math.abs(angle - SECTOR_CENTER_ANGLE[sector]);
        return Math.min(difference, 360 - difference);
    }

    return sectors.reduce((closest, sector) =>
        distanceTo(sector) < distanceTo(closest) ? sector : closest,
    );
}

function createSectorPath(
    direction: Sector,
    halfSpan: number,
    outerRadius: number,
): string {
    if (outerRadius <= INNER_RADIUS) return '';

    const center = SECTOR_CENTER_ANGLE[direction];
    const startAngle = center - halfSpan;
    const endAngle = center + halfSpan;

    const outerStart = polar(startAngle, outerRadius);
    const outerEnd = polar(endAngle, outerRadius);
    const innerEnd = polar(endAngle, INNER_RADIUS);
    const innerStart = polar(startAngle, INNER_RADIUS);

    return [
        `M ${outerStart.x} ${outerStart.y}`,
        `A ${outerRadius} ${outerRadius} 0 0 1 ${outerEnd.x} ${outerEnd.y}`,
        `L ${innerEnd.x} ${innerEnd.y}`,
        `A ${INNER_RADIUS} ${INNER_RADIUS} 0 0 0 ${innerStart.x} ${innerStart.y}`,
        'Z',
    ].join(' ');
}

// --------------------------------------------------
// Separators
// --------------------------------------------------

/** One line at the end of each sector. */
function createSeparators(sectors: Sector[], halfSpan: number) {
    return sectors.map((sector) => {
        const angle = SECTOR_CENTER_ANGLE[sector] + halfSpan;

        return {
            id: `separatorFade-${sector}`,
            from: polar(angle, INNER_RADIUS),
            to: polar(angle, MENU_RADIUS),
        };
    });
}

// --------------------------------------------------
// Soft edge
// --------------------------------------------------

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
        radius: SURFACE_RADIUS,
        color: RadialMenuDesign.surfaceColor,
        stops: createFadeStops(RadialMenuDesign.surfaceFadeStart, SURFACE_RADIUS),
    },
    {
        id: 'selectedFade',
        radius: MENU_RADIUS,
        color: SelectedColors.surface,
        stops: createFadeStops(RadialMenuDesign.sectorFadeStart, MENU_RADIUS),
    },
];

// --------------------------------------------------
// Highlighted sector with 700 ms progress fill
// --------------------------------------------------

function SectorHighlight({
    direction,
    halfSpan,
    progress,
}: {
    direction: Sector;
    halfSpan: number;
    progress: Animated.Value;
}) {
    const [value, setValue] = useState(0);

    useEffect(() => {
        const id = progress.addListener(({ value: next }) => {
            setValue(next);
        });

        return () => {
            progress.removeListener(id);
        };
    }, [progress]);

    const fillRadius =
        INNER_RADIUS + (MENU_RADIUS - INNER_RADIUS) * value;

    return (
        <G>
            <Path
                d={createSectorPath(direction, halfSpan, MENU_RADIUS)}
                fill="url(#selectedFade)"
                fillOpacity={RadialMenuDesign.sectorOpacity}
            />

            {value > 0 && (
                <Path
                    d={createSectorPath(direction, halfSpan, fillRadius)}
                    fill="url(#selectedFade)"
                    fillOpacity={RadialMenuDesign.sectorFillOpacity}
                />
            )}
        </G>
    );
}

// --------------------------------------------------
// Label
// --------------------------------------------------

function SectorLabel({ direction, label }: { direction: Sector; label: string }) {
    const point = polar(SECTOR_CENTER_ANGLE[direction], LABEL_RADIUS);

    return (
        <View
            pointerEvents="none"
            style={[
                styles.label,
                {
                    left: point.x - LABEL_WIDTH / 2,
                    top: point.y - LABEL_HEIGHT / 2,
                },
            ]}
        >
            <ThemedText
                type="smallBold"
                themeColor="text"
                style={styles.labelText}
            >
                {label}
            </ThemedText>
        </View>
    );
}

// --------------------------------------------------
// Radial menu
// --------------------------------------------------

export function RadialMenu({
    labels = LIBRARY_LABELS,
    onSelect,
}: Props) {
    const { width, height } = useWindowDimensions();
    const { bottom } = useSafeAreaInsets();

    /** The same place on every screen. The opened menu has to fit below it. */
    const center: Position = {
        x: width / 2,
        y: Math.min(height * 0.8, height - bottom - MENU_RADIUS),
    };

    const sectors = Object.keys(labels) as Sector[];
    const halfSpan = 180 / sectors.length;
    const separators = createSeparators(sectors, halfSpan);

    const [visible, setVisible] = useState(false);
    const [direction, setDirection] = useState<Direction>(null);

    const [drag] = useState(() => new Animated.ValueXY());
    const [progress] = useState(() => new Animated.Value(0));
    const [backdrop] = useState(() => new Animated.Value(0));

    /** Where the finger touched the button. */
    const touchStart = useRef<Position>({ x: 0, y: 0 });
    const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const menuOpened = useRef(false);
    const gestureDone = useRef(false);
    const directionRef = useRef<Direction>(null);

    // ------------------------------------------------
    // Helpers
    // ------------------------------------------------

    function clearPressTimer() {
        if (pressTimer.current !== null) {
            clearTimeout(pressTimer.current);
            pressTimer.current = null;
        }
    }

    function cancelConfirm() {
        progress.stopAnimation();
        progress.setValue(0);
    }

    function fadeBackdrop(toValue: 0 | 1) {
        Animated.timing(backdrop, {
            toValue,
            duration: toValue === 1 ? BACKDROP_OPEN_MS : BACKDROP_CLOSE_MS,
            easing: toValue === 1
                ? Easing.out(Easing.cubic)
                : Easing.in(Easing.cubic),
            useNativeDriver: true,
        }).start();
    }

    function resetGesture() {
        clearPressTimer();
        cancelConfirm();

        directionRef.current = null;
        menuOpened.current = false;

        setDirection(null);
        setVisible(false);
        fadeBackdrop(0);

        drag.setValue({ x: 0, y: 0 });
    }

    function openMenu() {
        clearPressTimer();

        if (menuOpened.current || gestureDone.current) return;

        menuOpened.current = true;
        setVisible(true);
        fadeBackdrop(1);
    }

    function confirmSector(sector: Sector) {
        if (gestureDone.current) return;
        if (directionRef.current !== sector) return;

        gestureDone.current = true;

        resetGesture();
        onSelect(sector);
    }

    function startConfirm(sector: Sector) {
        cancelConfirm();

        Animated.timing(progress, {
            toValue: 1,
            duration: CONFIRM_DURATION,
            easing: Easing.linear,
            useNativeDriver: false,
        }).start(({ finished }) => {
            if (finished) confirmSector(sector);
        });
    }

    function updateDirection(next: Direction) {
        if (directionRef.current === next) return;

        directionRef.current = next;
        setDirection(next);

        if (next !== null) {
            startConfirm(next);
        } else {
            cancelConfirm();
        }
    }

    // ------------------------------------------------
    // Movement
    // ------------------------------------------------

    function handleMovement(dx: number, dy: number) {
        if (gestureDone.current) return;

        const distance = Math.hypot(dx, dy);

        if (!menuOpened.current) {
            if (distance <= MOVE_THRESHOLD) return;
            openMenu();
        }

        const limitedDistance = Math.min(distance, MENU_RADIUS);
        const ratio = distance > 0 ? limitedDistance / distance : 0;

        drag.setValue({
            x: dx * ratio,
            y: dy * ratio,
        });

        updateDirection(
            distance > INNER_RADIUS ? getDirection(sectors, dx, dy) : null,
        );
    }

    // ------------------------------------------------
    // Gesture handling
    // ------------------------------------------------

    function getMovement({ nativeEvent }: GestureResponderEvent) {
        return {
            dx: nativeEvent.pageX - touchStart.current.x,
            dy: nativeEvent.pageY - touchStart.current.y,
        };
    }

    function handleGrant({ nativeEvent }: GestureResponderEvent) {
        touchStart.current = { x: nativeEvent.pageX, y: nativeEvent.pageY };
        gestureDone.current = false;
        resetGesture();

        pressTimer.current = setTimeout(() => {
            pressTimer.current = null;
            openMenu();
        }, LONG_PRESS_DELAY);

        // Keeps native views, such as the list below, from taking over the touch.
        return true;
    }

    function handleMove(event: GestureResponderEvent) {
        const { dx, dy } = getMovement(event);
        handleMovement(dx, dy);
    }

    function handleRelease(event: GestureResponderEvent) {
        if (gestureDone.current) return;

        const { dx, dy } = getMovement(event);
        const distance = Math.hypot(dx, dy);

        let selection: RadialMenuSelection;

        if (
            !menuOpened.current &&
            distance <= MOVE_THRESHOLD
        ) {
            selection = 'tap';
        } else if (distance <= INNER_RADIUS) {
            selection = 'none';
        } else {
            selection = getDirection(sectors, dx, dy);
        }

        gestureDone.current = true;

        resetGesture();
        onSelect(selection);
    }

    // ------------------------------------------------
    // Cleanup
    // ------------------------------------------------

    useEffect(() => {
        return () => {
            clearPressTimer();
            progress.stopAnimation();
            backdrop.stopAnimation();
        };
    }, [backdrop, progress]);

    // ------------------------------------------------
    // Render
    // ------------------------------------------------

    return (
        <View
            pointerEvents="box-none"
            style={StyleSheet.absoluteFill}
        >
            {/* Darkens the rest of the screen while the menu is open */}
            <Animated.View
                pointerEvents="none"
                style={[
                    StyleSheet.absoluteFill,
                    Appstyles.backdrop,
                    { opacity: backdrop },
                ]}
            />

            {/* Selection circle, separators, inner circle, labels */}
            {visible && (
                <View
                    pointerEvents="none"
                    style={[
                        styles.menu,
                        {
                            top: center.y - MENU_RADIUS,
                            left: center.x - MENU_RADIUS,
                        },
                    ]}
                >
                    <Svg
                        width={CANVAS_SIZE}
                        height={CANVAS_SIZE}
                        viewBox={`${-CANVAS_BLEED} ${-CANVAS_BLEED} ${CANVAS_SIZE} ${CANVAS_SIZE}`}
                        style={styles.canvas}
                    >
                        <Defs>
                            {separators.map((separator) => (
                                <LinearGradient
                                    key={separator.id}
                                    id={separator.id}
                                    gradientUnits="userSpaceOnUse"
                                    x1={separator.from.x}
                                    y1={separator.from.y}
                                    x2={separator.to.x}
                                    y2={separator.to.y}
                                >
                                    {RadialMenuDesign.separatorStops.map((stop) => (
                                        <Stop
                                            key={stop.offset}
                                            offset={stop.offset}
                                            stopColor={Colors.text}
                                            stopOpacity={stop.opacity}
                                        />
                                    ))}
                                </LinearGradient>
                            ))}

                            {FADES.map((fade) => (
                                <RadialGradient
                                    key={fade.id}
                                    id={fade.id}
                                    gradientUnits="userSpaceOnUse"
                                    cx={MENU_RADIUS}
                                    cy={MENU_RADIUS}
                                    fx={MENU_RADIUS}
                                    fy={MENU_RADIUS}
                                    r={fade.radius}
                                >
                                    {fade.stops.map((stop) => (
                                        <Stop
                                            key={stop.offset}
                                            offset={stop.offset}
                                            stopColor={fade.color}
                                            stopOpacity={stop.opacity}
                                        />
                                    ))}
                                </RadialGradient>
                            ))}
                        </Defs>

                        {/* Menu area */}
                        <Circle
                            cx={MENU_RADIUS}
                            cy={MENU_RADIUS}
                            r={SURFACE_RADIUS}
                            fill="url(#surfaceFade)"
                            fillOpacity={RadialMenuDesign.surfaceOpacity}
                        />

                        {/* Highlighted sector */}
                        {direction && (
                            <SectorHighlight
                                direction={direction}
                                halfSpan={halfSpan}
                                progress={progress}
                            />
                        )}

                        {/* Separators */}
                        {separators.map((separator) => (
                            <Line
                                key={separator.id}
                                x1={separator.from.x}
                                y1={separator.from.y}
                                x2={separator.to.x}
                                y2={separator.to.y}
                                stroke={`url(#${separator.id})`}
                                strokeWidth={RadialMenuDesign.separatorWidth}
                            />
                        ))}

                        {/* Inner circle */}
                        <Circle
                            cx={MENU_RADIUS}
                            cy={MENU_RADIUS}
                            r={INNER_RADIUS - RadialMenuDesign.innerStrokeWidth / 2}
                            fill={Colors.background}
                            fillOpacity={1}
                            stroke={Colors.text}
                            strokeOpacity={RadialMenuDesign.innerStrokeOpacity}
                            strokeWidth={RadialMenuDesign.innerStrokeWidth}
                        />
                    </Svg>

                    {/* Labels */}
                    {Object.entries(labels).map(([sector, label]) => (
                        <SectorLabel
                            key={sector}
                            direction={sector as Sector}
                            label={label}
                        />
                    ))}
                </View>
            )}

            {/* Interactive plus button */}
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
                        transform: [
                            { translateX: drag.x },
                            { translateY: drag.y },
                        ],
                    },
                ]}
            >
                <SymbolView
                    name={{
                        ios: 'plus',
                        android: 'add',
                        web: 'add',
                    }}
                    tintColor={Colors.background}
                    size={Sizes.icon}
                />
            </Animated.View>
        </View>
    );
}