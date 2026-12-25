/**
 * The players' own palette (dailynoodle engines/mini.css and house.css, 24 Oct 2026):
 * the marigold cursor, the pale word highlight, check marks, blocks and cards, in
 * light and dark, so a native board looks like the page's.
 */
import { useColorScheme } from 'react-native';

export interface PuzzleTokens {
  paper: string;
  card: string;
  ink: string;
  inkSoft: string;
  line: string;
  lineSoft: string;
  cellEdge: string;
  block: string;
  active: string;
  activeWord: string;
  /** Letters on the cursor or in the highlighted word. */
  onActive: string;
  onWord: string;
  good: string;
  bad: string;
  /** Link's "One away" (link.css .msg.near) and the verdicts' pills behind it and "Not a group". */
  near: string;
  nearTint: string;
  badTint: string;
  brand: string;
  /** Links on the finish sheet (finish.css --f-actInk): "See today’s board". */
  actInk: string;
  /** The start card and the share line's card (house.css .dn-start-card, finish.css --f-paper). */
  sheet: string;
  /** Rules round the stats and under Next (finish.css --f-line), and between stats (--f-hair). */
  rule: string;
  hair: string;
  /** Text on the brand blue (the Play and Share pills). */
  onBrand: string;
  /** A found word or given number on the finish sheet (finish.css --f-actT). */
  brandTint: string;
  /** The finish sheet's soft ink and its red (finish.css --f-ink2, --f-bad): a shade apart from the boards'. */
  sheetSoft: string;
  sheetBad: string;
  /** A given square on a recap grid (finish.css --f-cellAlt). */
  cellAlt: string;
  /** Tangle's longest word (finish.css --f-gold, --f-goldT, --f-goldInk). */
  gold: string;
  goldTint: string;
  goldInk: string;
}

// Light paper is the house canvas (front.css --canvas), not house.css's cool #EDEEF2: Alec's
// call (26 Oct 2026), so a puzzle sits on the same warm off-white as Today and Archive.
// On the old #FCFCFB, white was too faint to read as a card, so the start card and share
// card (`sheet`) took a warm #F1F0EC a step darker. Light depth (Alec, 29 Nov 2026, #194):
// the canvas deepened to #F4F3EF, where #F1F0EC would all but vanish, so the sheet is white
// like every other card, lifted by the card shadow (theme/shadow.ts). The boards' white
// `card` cells keep their ruled edges.
// Design system 3 (#332, dailynoodle design/mapping.md): near-duplicate shades merged into the
// house ones. Ink #141726 → `ink` #15171C (ink, line, block, onActive, onWord); the right-answer
// green #157A52 → `accent` #0E7A4B; inkSoft takes the sheet's #545A6E; the gold star's tint
// takes the word highlight (#FFF0B8 light, #4A4220 dark); the sheet's red takes `bad` #B3261E.
// The boards' own red (`bad`) stays: it marks a wrong answer, `sheetBad` is for text.
const light: PuzzleTokens = {
  paper: '#F4F3EF',
  card: '#FFFFFF',
  ink: '#15171C',
  inkSoft: '#545A6E',
  line: '#15171C',
  lineSoft: '#D3D6E0',
  cellEdge: '#CFD3DC',
  block: '#15171C',
  active: '#FFD54A',
  activeWord: '#FFF0B8',
  onActive: '#15171C',
  onWord: '#15171C',
  good: '#0E7A4B',
  bad: '#E4483B',
  near: '#A85A00',
  nearTint: 'rgba(255,166,0,0.18)',
  badTint: 'rgba(228,72,59,0.12)',
  brand: '#2E5BFF',
  actInk: '#1B3B9E',
  sheet: '#FFFFFF',
  rule: '#C6CAD6',
  hair: '#DCDFE7',
  onBrand: '#FFFFFF',
  brandTint: '#DCE4FF',
  gold: '#E0A100',
  goldTint: '#FFF0B8',
  goldInk: '#5C4300',
  sheetSoft: '#545A6E',
  sheetBad: '#B3261E',
  cellAlt: '#DCDFE7',
};

const dark: PuzzleTokens = {
  paper: '#11131A',
  card: '#2E3344',
  ink: '#ECEEF4',
  inkSoft: '#A6ABBD',
  line: '#4A5066',
  lineSoft: '#3A3F52',
  cellEdge: '#1C1F2A',
  block: '#050608',
  active: '#FFD54A',
  activeWord: '#4A4220',
  onActive: '#15171C',
  onWord: '#ECEEF4',
  good: '#4CC793',
  bad: '#FF7A6E',
  near: '#FFB547',
  nearTint: 'rgba(255,181,71,0.16)',
  badTint: 'rgba(255,122,110,0.16)',
  brand: '#3D63FF',
  actInk: '#A9BBFF',
  sheet: '#1B1E29',
  rule: '#3A3F52',
  hair: '#2A2E3C',
  onBrand: '#FFFFFF',
  brandTint: '#25305C',
  gold: '#F2BE2E',
  goldTint: '#4A4220',
  goldInk: '#FFE08A',
  sheetSoft: '#A6ABBD',
  sheetBad: '#FF7A6E',
  cellAlt: '#1E2230',
};

export function puzzleTokensFor(scheme: string | null | undefined): PuzzleTokens {
  return scheme === 'dark' ? dark : light;
}

export function usePuzzleTokens(): PuzzleTokens {
  return puzzleTokensFor(useColorScheme());
}
