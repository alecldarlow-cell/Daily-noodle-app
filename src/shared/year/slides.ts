import { puzzleNumber, type YearCard } from '@noodle/core';

import { tokensFor } from '@/shared/theme';

/** The story's cards, in order; `colour` picks the card's ground. */
export type SlideKind =
  | 'intro'
  | 'finished'
  | 'run'
  | 'favourite'
  | 'weekday'
  | 'month'
  | 'bests'
  | 'nemesis'
  | 'share';
export type SlideColour = 'green' | 'gold' | 'ink' | 'blue' | 'paper' | 'red';
export interface Slide {
  kind: SlideKind;
  colour: SlideColour;
}

/**
 * Which cards a year has, as the website's dn-year.js `slides`: a card with nothing to say
 * is left out (no run of two or more days, no bests, no nemesis and no bumps).
 */
export function yearSlides(y: YearCard): Slide[] {
  const out: Slide[] = [
    { kind: 'intro', colour: 'green' },
    { kind: 'finished', colour: 'gold' },
  ];
  if (y.longest >= 2) out.push({ kind: 'run', colour: 'ink' });
  if (y.favourite) out.push({ kind: 'favourite', colour: 'blue' });
  if (y.weekday.n) out.push({ kind: 'weekday', colour: 'gold' });
  if (y.busiest) out.push({ kind: 'month', colour: 'paper' });
  if (y.bests.length) out.push({ kind: 'bests', colour: 'ink' });
  if (y.nemesis || y.booms || y.slips) out.push({ kind: 'nemesis', colour: 'red' });
  out.push({ kind: 'share', colour: 'green' });
  return out;
}

/** "Tally 31", as players know it. Sweep's id ends in its date, so it stays "Sweep". */
export function nemesisName(n: NonNullable<YearCard['nemesis']>): string {
  const num = n.type === 'sweep' ? null : puzzleNumber(n.id);
  return n.label + (num ? ` ${num}` : '');
}

/**
 * The cards' own colours, the same in light and dark (as the website's year.css). The green is
 * the brand green, merged into `accent` (design system 3, #332).
 */
export const GROUND: Record<SlideColour, { bg: string; fg: string; dim: string }> = {
  green: { bg: tokensFor('light').brand, fg: '#FFFFFF', dim: 'rgba(255,255,255,0.32)' },
  gold: { bg: '#FFD54A', fg: '#15171C', dim: 'rgba(21,23,28,0.25)' },
  ink: { bg: '#15171C', fg: '#FFFFFF', dim: 'rgba(255,255,255,0.25)' },
  blue: { bg: '#2E5BFF', fg: '#FFFFFF', dim: 'rgba(255,255,255,0.32)' },
  paper: { bg: '#F4F3EF', fg: '#15171C', dim: 'rgba(21,23,28,0.2)' },
  red: { bg: '#B8324A', fg: '#FFFFFF', dim: 'rgba(255,255,255,0.38)' },
};
