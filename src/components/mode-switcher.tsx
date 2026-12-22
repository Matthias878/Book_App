import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { BookOpenText, MessagesSquare } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTilt } from '@/hooks/use-tilt';
import { Colors, Radius, Spacing, ThemedText } from '@/styles/theme';

const MODES = [
  { route: '(track)', label: 'Track', Icon: BookOpenText },
  { route: '(social)', label: 'Social', Icon: MessagesSquare },
] as const;

type ModeRoute = (typeof MODES)[number]['route'];

/**
 * Switches between Track and Social: tilt left for Track, right for Social.
 * The buttons do the same for devices without a motion sensor.
 */
export function ModeSwitcher({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const activeRoute = state.routes[state.index]?.name;

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  function switchTo(route: ModeRoute) {
    const target = state.routes.find(({ name }) => name === route);
    if (!target || route === activeRoute) return;

    Keyboard.dismiss();
    navigateToTab(target.key);
  }

  useTilt(direction => switchTo(direction === 'right' ? '(social)' : '(track)'));

  if (keyboardVisible) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { bottom: Math.max(insets.bottom, Spacing.two) }]}
    >
      <View style={styles.pill} accessibilityRole="tablist">
        {MODES.map(({ route, label, Icon }) => {
          const selected = route === activeRoute;

          return (
            <Pressable
              key={route}
              accessibilityRole="tab"
              aria-selected={selected}
              hitSlop={Spacing.one}
              onPress={() => switchTo(route)}
              style={[styles.mode, selected && styles.modeSelected]}
            >
              <Icon
                size={16}
                color={selected ? Colors.dark.text : Colors.dark.textSecondary}
              />
              <ThemedText type="smallBold" themeColor={selected ? 'text' : 'textSecondary'}>
                {label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    padding: Spacing.one,
    borderRadius: Radius.round,
    backgroundColor: Colors.dark.backgroundShifted,
  },
  mode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.round,
  },
  modeSelected: {
    backgroundColor: Colors.dark.selected,
  },
});
