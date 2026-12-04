import { useColorScheme, type BoxShadowValue, type ViewStyle } from 'react-native';

/**
 * The soft two-layer card shadow from the light-depth pick (Alec, 29 Nov 2026, #194):
 * `0 1px 2px rgba(21,23,28,.06), 0 2px 8px rgba(21,23,28,.04)`, written as React Native's
 * BoxShadowValue array (New Architecture; Android 9 and later draw it, older phones show
 * the card without it). Light mode only: dark mode is unchanged.
 */
export const CARD_SHADOW: readonly BoxShadowValue[] = [
  { offsetX: 0, offsetY: 1, blurRadius: 2, color: 'rgba(21,23,28,0.06)' },
  { offsetX: 0, offsetY: 2, blurRadius: 8, color: 'rgba(21,23,28,0.04)' },
];

const NONE: ViewStyle = {};
const LIGHT: ViewStyle = { boxShadow: [...CARD_SHADOW] };

/** The card shadow for a scheme: the two layers in light (and unknown), nothing in dark. */
export function cardShadowFor(scheme: string | null | undefined): ViewStyle {
  return scheme === 'dark' ? NONE : LIGHT;
}

/** The card shadow for the phone's current light or dark setting. */
export function useCardShadow(): ViewStyle {
  return cardShadowFor(useColorScheme());
}
