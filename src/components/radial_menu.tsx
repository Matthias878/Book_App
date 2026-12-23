// path: src/components/radial_menu.tsx
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import {
    Animated,
    Easing,
    PanResponder,
    StyleSheet,
    View,
} from 'react-native';
import Svg, {
    Circle,
    Defs,
    G,
    Line,
    LinearGradient,
    Path,
    Stop,
} from 'react-native-svg';

import {
    Colors,
    homeStyles,
    Sizes,
    ThemedText,
} from '@/styles/theme';

// --------------------------------------------------
// Configuration
// --------------------------------------------------

// Selection circle
export const MENU_RADIUS = 150;
export const MENU_SIZE = MENU_RADIUS * 2;

// Inner circle ("none" zone)
export const INNER_RADIUS = 46;
const INNER_STROKE_WIDTH = 2;

// Gesture
const MOVE_THRESHOLD = 8;
const LONG_PRESS_DELAY = 150;
const CONFIRM_DURATION = 700;

// Separators
const SEPARATOR_WIDTH = 2;

// Labels
const LABEL_RADIUS = INNER_RADIUS + (MENU_RADIUS - INNER_RADIUS) * 0.56;
const LABEL_WIDTH = 76;
const LABEL_HEIGHT = 44;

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

type Props = {
    center: Position;
    onSelect: (selection: RadialMenuSelection) => void;
};

// --------------------------------------------------
// Sector data
// --------------------------------------------------

const SECTORS: Sector[] = ['up', 'right', 'down', 'left'];

const SECTOR_CENTER_ANGLE: Record<Sector, number> = {
    up: -90,
    right: 0,
    down: 90,
    left: 180,
};

const SECTOR_HALF_SPAN = 45;

const SEPARATOR_ANGLES = [-135, -45, 45, 135];

const LABELS: Record<Sector, string> = {
    up: 'New\nlibrary',
    right: 'Add\nentry',
    down: 'New\nshelf',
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

export function getDirection(
    dx: number,
    dy: number,
): Sector {
    const angle = Math.atan2(dy, dx) * (180 / Math.PI);

    if (angle >= -135 && angle < -45) {
        return 'up';
    }

    if (angle >= -45 && angle < 45) {
        return 'right';
    }

    if (angle >= 45 && angle < 135) {
        return 'down';
    }

    return 'left';
}

function createSectorPath(
    direction: Sector,
    outerRadius: number,
): string {
    if (outerRadius <= INNER_RADIUS) return '';

    const center = SECTOR_CENTER_ANGLE[direction];
    const startAngle = center - SECTOR_HALF_SPAN;
    const endAngle = center + SECTOR_HALF_SPAN;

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

const SEPARATORS = SEPARATOR_ANGLES.map((angle, index) => ({
    id: `separatorFade${index}`,
    from: polar(angle, INNER_RADIUS),
    to: polar(angle, MENU_RADIUS),
}));

const SEPARATOR_STOPS = [
    { offset: 0, opacity: 0.9 },
    { offset: 0.3, opacity: 0.7 },
    { offset: 0.6, opacity: 0.4 },
    { offset: 0.85, opacity: 0.12 },
    { offset: 1, opacity: 0 },
];

// --------------------------------------------------
// Highlighted sector with 700 ms progress fill
// --------------------------------------------------

function SectorHighlight({
    direction,
    progress,
}: {
    direction: Sector;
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
                d={createSectorPath(direction, MENU_RADIUS)}
                fill={Colors.dark.selected}
                fillOpacity={0.3}
            />

            {value > 0 && (
                <Path
                    d={createSectorPath(direction, fillRadius)}
                    fill={Colors.dark.selected}
                    fillOpacity={0.9}
                />
            )}
        </G>
    );
}

// --------------------------------------------------
// Label
// --------------------------------------------------

function SectorLabel({ direction }: { direction: Sector }) {
    const point = polar(SECTOR_CENTER_ANGLE[direction], LABEL_RADIUS);

    return (
        <View
            pointerEvents="none"
            style={{
                position: 'absolute',
                left: point.x - LABEL_WIDTH / 2,
                top: point.y - LABEL_HEIGHT / 2,
                width: LABEL_WIDTH,
                height: LABEL_HEIGHT,
                alignItems: 'center',
                justifyContent: 'center',
            }}
        >
            <ThemedText
                type="smallBold"
                themeColor="text"
                style={{ textAlign: 'center' }}
            >
                {LABELS[direction]}
            </ThemedText>
        </View>
    );
}

// --------------------------------------------------
// Radial menu
// --------------------------------------------------

export function RadialMenu({
    center,
    onSelect,
}: Props) {
    const [visible, setVisible] = useState(false);
    const [direction, setDirection] = useState<Direction>(null);

    const drag = useRef(new Animated.ValueXY()).current;
    const progress = useRef(new Animated.Value(0)).current;

    const onSelectRef = useRef(onSelect);
    onSelectRef.current = onSelect;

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

    function resetGesture() {
        clearPressTimer();
        cancelConfirm();

        directionRef.current = null;
        menuOpened.current = false;

        setDirection(null);
        setVisible(false);

        drag.setValue({ x: 0, y: 0 });
    }

    function openMenu() {
        clearPressTimer();

        if (menuOpened.current || gestureDone.current) return;

        menuOpened.current = true;
        setVisible(true);
    }

    function confirmSector(sector: Sector) {
        if (gestureDone.current) return;
        if (directionRef.current !== sector) return;

        gestureDone.current = true;

        resetGesture();
        onSelectRef.current(sector);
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
            distance > INNER_RADIUS ? getDirection(dx, dy) : null,
        );
    }

    // ------------------------------------------------
    // Gesture handling
    // ------------------------------------------------

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,

            onPanResponderTerminationRequest: () => false,

            onPanResponderGrant: () => {
                gestureDone.current = false;
                resetGesture();

                pressTimer.current = setTimeout(() => {
                    pressTimer.current = null;
                    openMenu();
                }, LONG_PRESS_DELAY);
            },

            onPanResponderMove: (_, gesture) => {
                handleMovement(gesture.dx, gesture.dy);
            },

            onPanResponderRelease: (_, gesture) => {
                if (gestureDone.current) return;

                const distance = Math.hypot(gesture.dx, gesture.dy);

                let selection: RadialMenuSelection;

                if (
                    !menuOpened.current &&
                    distance <= MOVE_THRESHOLD
                ) {
                    selection = 'tap';
                } else if (distance <= INNER_RADIUS) {
                    selection = 'none';
                } else {
                    selection = getDirection(gesture.dx, gesture.dy);
                }

                gestureDone.current = true;

                resetGesture();
                onSelectRef.current(selection);
            },

            onPanResponderTerminate: () => {
                resetGesture();
            },
        }),
    ).current;

    // ------------------------------------------------
    // Cleanup
    // ------------------------------------------------

    useEffect(() => {
        return () => {
            clearPressTimer();
            progress.stopAnimation();
        };
    }, []);

    // ------------------------------------------------
    // Render
    // ------------------------------------------------

    return (
        <View
            pointerEvents="box-none"
            style={StyleSheet.absoluteFill}
        >
            {/* Selection circle, separators, inner circle, labels */}
            {visible && (
                <View
                    pointerEvents="none"
                    style={{
                        position: 'absolute',
                        top: center.y - MENU_RADIUS,
                        left: center.x - MENU_RADIUS,
                        width: MENU_SIZE,
                        height: MENU_SIZE,
                        zIndex: 10,
                    }}
                >
                    <Svg
                        width={MENU_SIZE}
                        height={MENU_SIZE}
                        viewBox={`0 0 ${MENU_SIZE} ${MENU_SIZE}`}
                    >
                        <Defs>
                            {SEPARATORS.map((separator) => (
                                <LinearGradient
                                    key={separator.id}
                                    id={separator.id}
                                    gradientUnits="userSpaceOnUse"
                                    x1={separator.from.x}
                                    y1={separator.from.y}
                                    x2={separator.to.x}
                                    y2={separator.to.y}
                                >
                                    {SEPARATOR_STOPS.map((stop) => (
                                        <Stop
                                            key={stop.offset}
                                            offset={stop.offset}
                                            stopColor={Colors.dark.text}
                                            stopOpacity={stop.opacity}
                                        />
                                    ))}
                                </LinearGradient>
                            ))}
                        </Defs>

                        {/* Selection circle */}
                        <Circle
                            cx={MENU_RADIUS}
                            cy={MENU_RADIUS}
                            r={MENU_RADIUS}
                            fill={Colors.dark.backgroundShifted}
                            fillOpacity={1}
                        />

                        {/* Highlighted sector */}
                        {direction && (
                            <SectorHighlight
                                direction={direction}
                                progress={progress}
                            />
                        )}

                        {/* Separators */}
                        {SEPARATORS.map((separator) => (
                            <Line
                                key={separator.id}
                                x1={separator.from.x}
                                y1={separator.from.y}
                                x2={separator.to.x}
                                y2={separator.to.y}
                                stroke={`url(#${separator.id})`}
                                strokeWidth={SEPARATOR_WIDTH}
                            />
                        ))}

                        {/* Inner circle */}
                        <Circle
                            cx={MENU_RADIUS}
                            cy={MENU_RADIUS}
                            r={INNER_RADIUS - INNER_STROKE_WIDTH / 2}
                            fill={Colors.dark.background}
                            fillOpacity={1}
                            stroke={Colors.dark.text}
                            strokeOpacity={0.9}
                            strokeWidth={INNER_STROKE_WIDTH}
                        />
                    </Svg>

                    {/* Labels */}
                    {SECTORS.map((sector) => (
                        <SectorLabel key={sector} direction={sector} />
                    ))}
                </View>
            )}

            {/* Interactive plus button */}
            <Animated.View
                {...panResponder.panHandlers}
                style={{
                    position: 'absolute',
                    left: center.x - Sizes.buttonHeight / 2,
                    top: center.y - Sizes.buttonHeight / 2,
                    width: Sizes.buttonHeight,
                    height: Sizes.buttonHeight,
                    zIndex: 20,
                    transform: [
                        { translateX: drag.x },
                        { translateY: drag.y },
                        { scale: visible ? 1.1 : 1 },
                    ],
                }}
            >
                <View style={homeStyles.plusButton}>
                    <SymbolView
                        name={{
                            ios: 'plus',
                            android: 'add',
                            web: 'add',
                        }}
                        tintColor={Colors.dark.background}
                        size={Sizes.icon}
                    />
                </View>
            </Animated.View>
        </View>
    );
}
