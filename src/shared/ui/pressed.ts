import {
  StyleSheet,
  type PressableStateCallbackType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { motionReduced } from '@/shared/motion/timing';

/**
 * The pressed look (Alec's pick, 29 Nov 2026, #195): the button shrinks to 97% and its
 * fill goes one shade deeper, in place of the old opacity fade. Under reduced motion it
 * keeps the shade but doesn't shrink.
 */
export const PRESS_SCALE = 0.97;

/** What every held control shows (tests look for it): the shrink. */
export const PRESSED: ViewStyle = { transform: [{ scale: PRESS_SCALE }] };

/** One shade deeper for each house fill, light and dark (marigold, white, the greens, the tints). */
const SHADES: Record<string, string> = {
  '#FFD54A': '#F2C531', // marigold Play
  '#FFFFFF': '#ECEBE6', // white card or secondary
  '#F4F3EF': '#E8E7E1', // light canvas
  '#0E7A4B': '#0B6A41', // light accent
  '#E4F4EB': '#D2EBDD', // light accent tint
  '#FBEAE8': '#F5D7D3', // light bad tint
  '#15171C': '#2A2D35', // ink fill
  '#1B1E29': '#262A38', // dark card
  '#11131A': '#1B1E29', // dark canvas
  '#4CC793': '#3EB583', // dark accent
  '#142C24': '#1C3A30', // dark accent tint
  '#3A2024': '#4A2A2F', // dark bad tint
  '#ECEEF4': '#D9DCE5', // light ink fill in dark
};

/** The tint a clear button takes while held. */
export const CLEAR_HELD = 'rgba(120,120,110,0.16)';

function hex(c: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return null;
  const h =
    m[1]!.length === 3
      ? m[1]!
          .split('')
          .map((x) => x + x)
          .join('')
      : m[1]!;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

/**
 * A fill one shade deeper: the house shade where there is one, else 6% towards black
 * (a light fill) or 10% towards white (a dark one). A clear or unknown fill gets a soft tint.
 */
export function deeper(color: unknown): string {
  if (typeof color !== 'string') return CLEAR_HELD;
  const known = SHADES[color.toUpperCase()];
  if (known) return known;
  const rgb = hex(color);
  if (!rgb) return CLEAR_HELD;
  const light = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255 > 0.35;
  const out = rgb.map((v) => Math.round(light ? v * 0.94 : v + (255 - v) * 0.1));
  return (
    '#' +
    out
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/** The held style for a button of this style: the caller's own look, else its fill one shade deeper; and the scale. */
export function pressedLook(base: StyleProp<ViewStyle>, own?: StyleProp<ViewStyle>): ViewStyle[] {
  const shade: StyleProp<ViewStyle> = own ?? {
    backgroundColor: deeper(StyleSheet.flatten(base)?.backgroundColor),
  };
  const out = [StyleSheet.flatten(shade) as ViewStyle];
  if (!motionReduced()) out.push(PRESSED);
  return out;
}

/**
 * A Pressable's `style` that adds the pressed look while it is held, so every button in
 * the players answers a tap the same way. A caller may pass its own held look (the scale
 * still applies), or null for none (a locked control).
 *
 *   <Pressable style={pressable([styles.btn, { borderColor }])} … />
 */
export function pressable(
  base: StyleProp<ViewStyle>,
  pressed?: StyleProp<ViewStyle> | null,
): (state: PressableStateCallbackType) => StyleProp<ViewStyle> {
  return ({ pressed: on }) =>
    on && pressed !== null ? [base, ...pressedLook(base, pressed)] : base;
}
