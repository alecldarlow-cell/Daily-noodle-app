/** Tally's own colours (engines/tally.css): the pale tints and the blue of the signs. */
import { puzzleTokensFor } from '@/shared/theme';

const LIGHT = puzzleTokensFor('light');

export interface TallyColors {
  cell: string;
  peer: string;
  cage: string;
  /** Keypad and tool borders. */
  lineSoft: string;
  /**
   * The board's lines (Alec, 8 Dec 2026, option B, after a player misread a ÷ as +): cage walls
   * in `wall`, the lines inside a cage in the fainter `gridSoft`. In dark mode the house line
   * (#4A5066) was barely brighter than the old inner line (#3A3F52), so cages were hard to trace.
   */
  wall: string;
  gridSoft: string;
  sign: string;
  same: string;
}

const light: TallyColors = {
  cell: '#FFFFFF',
  peer: '#F3F5FA',
  cage: '#E9EDFB',
  lineSoft: '#D3D6E0',
  wall: LIGHT.ink,
  gridSoft: '#E2E5EC',
  sign: '#1B3B9E',
  same: '#2E5BFF',
};
const dark: TallyColors = {
  cell: '#1E2230',
  peer: '#242939',
  cage: '#2A3250',
  lineSoft: '#3A3F52',
  wall: '#D5D9E6',
  gridSoft: '#2E3346',
  sign: '#8EA6FF',
  same: '#8EA6FF',
};

export const tallyColors = (isDark: boolean) => (isDark ? dark : light);

/** The selected square stays yellow in dark mode, so what sits on it keeps dark ink. */
export const ON_YELLOW = { ink: LIGHT.onActive, sign: '#1B3B9E', bad: '#A81E14', good: '#0B6B46' };
