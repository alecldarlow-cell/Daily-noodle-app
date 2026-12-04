/* A primary or secondary button's press, animated (#195): the shared pressed look, eased in over MOTION.press. */
import { useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { MOTION, useReduceMotion } from '@/shared/motion';

import { deeper, PRESS_SCALE } from './pressed';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type PressProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** The held fill, when one shade deeper of the button's own fill isn't right. */
  heldColor?: string;
};

/**
 * A Pressable that shrinks to 97% and takes a fill one shade deeper while held, easing
 * both over 150 ms (ease-out). Under reduced motion the shade still changes and the
 * button doesn't shrink. Used for the house buttons and each screen's main action; other
 * controls use pressable(), which shows the same look without the easing.
 */
export function Press({ style, heldColor, onPressIn, onPressOut, disabled, ...rest }: PressProps) {
  const reduced = useReduceMotion() === true;
  const [scale] = useState(() => new Animated.Value(1));
  const [held, setHeld] = useState(false);
  const go = (to: number) =>
    Animated.timing(scale, {
      toValue: to,
      duration: MOTION.press,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  const fill = held ? (heldColor ?? deeper(StyleSheet.flatten(style)?.backgroundColor)) : null;
  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(e: GestureResponderEvent) => {
        setHeld(true);
        if (!reduced) go(PRESS_SCALE);
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        setHeld(false);
        go(1);
        onPressOut?.(e);
      }}
      style={[style, fill ? { backgroundColor: fill } : null, { transform: [{ scale }] }]}
    />
  );
}
