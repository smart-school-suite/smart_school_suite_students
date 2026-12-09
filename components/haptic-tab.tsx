import type { BottomTabBarButtonProps } from 'expo-router/js-tabs';
import { PlatformPressable } from 'expo-router/react-navigation';
import * as Haptics from 'expo-haptics';
import { StyleSheet, View } from 'react-native';
import { colorPrimitives } from '@/constants/theme';

export function HapticTab(props: BottomTabBarButtonProps) {
  const selected = Boolean(props.accessibilityState?.selected ?? props['aria-selected']);
  return (
    <PlatformPressable
      {...props}
      style={[props.style, styles.button]}
      onPressIn={(ev) => {
        if (process.env.EXPO_OS === 'ios') {
          // Add a soft haptic feedback when pressing down on the tabs.
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        props.onPressIn?.(ev);
      }}
    >
      {props.children}
      {/* Active tab: a short primary bar, rounded on top, under the label. */}
      {selected ? <View style={styles.indicator} pointerEvents="none" /> : null}
    </PlatformPressable>
  );
}

const styles = StyleSheet.create({
  button: { position: 'relative' },
  indicator: {
    position: 'absolute',
    bottom: -3,
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    backgroundColor: colorPrimitives.light.colorPrimary,
  },
});
