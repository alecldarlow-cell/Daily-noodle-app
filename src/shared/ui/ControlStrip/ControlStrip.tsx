/* One control strip for every player (Alec's pick, 29 Nov 2026, #196; built with Reckon, #239). */
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { PRIMARY_H } from '../Button/Button';

/**
 * The strip's height. It sits at the foot of every player, so its top edge is the same
 * line on every puzzle; the board is centred in what's left above. Large text may make
 * it taller (it grows upwards, never clips).
 */
export const STRIP_H = 168;

/**
 * A player's controls, at the shared height: `children` at the top (a slider, a letter
 * bank, a keyboard) and, when the puzzle has one, its main action as the bottom 52.
 * A player with no main action gives the whole strip to its controls.
 */
export function ControlStrip({
  children,
  action,
  style,
  testID = 'control-strip',
}: {
  children: ReactNode;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  return (
    <View style={[styles.strip, style]} testID={testID}>
      <View style={[styles.controls, !action && styles.whole]} testID={`${testID}-controls`}>
        {children}
      </View>
      {action ? (
        <View style={styles.action} testID={`${testID}-action`}>
          {action}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    minHeight: STRIP_H,
    paddingTop: 8,
    paddingBottom: 10,
    justifyContent: 'space-between',
    gap: 8,
  },
  controls: { justifyContent: 'center' },
  // Grow to fill the strip, never shrink below the controls (flex: 1 let a tall bank or
  // keyboard spill over the board instead of making the strip taller).
  whole: { flexGrow: 1 },
  action: { minHeight: PRIMARY_H, justifyContent: 'center' },
});
