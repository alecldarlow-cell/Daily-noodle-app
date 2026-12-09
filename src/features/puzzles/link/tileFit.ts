/**
 * Fitting Link's words to their tiles (#254), as the website's link.js `fitFont` and
 * link.css `.wrap-words` do: measured, not estimated. Every tile shares one size, between
 * 12 and 18 pt times the phone's text size (up to TILE_SCALE), set by the widest word still
 * in play. A word too wide for its tile at that floor loses its letter spacing, then may
 * come as near the tile's edge as the website's tiles do, then breaks onto two lines (three
 * at most), and never shrinks below the floor. Before 3 Dec 2026 it shrank to fit on one
 * line: about 7 pt for PINCUSHION on a 320 pt phone, and at double text every word came
 * out smaller than at normal size. Since 9 Dec 2026 (Alec) the words are Archivo
 * SemiCondensed Bold (FONT.tile) with no letter spacing and 6 pt padding, as the website's
 * link.css: on his 411 pt phone 58% of boards sat at the 12 pt floor; a typical board is now
 * about 14.4 pt, with 1% at the floor.
 */

/** The tile text's largest multiple of the phone's text size (as everywhere on the board). */
export const TILE_SCALE = 1.3;
/**
 * Room kept clear inside a tile's edge, each side: the room link.js `fitFont` measures in
 * (the tile's width less 12 px). Was 8 until 9 Dec 2026, when Alec chose tighter tiles and
 * the semi-condensed face so long words hold the board bigger.
 */
export const TILE_PAD = 6;
/**
 * The least room kept clear, each side, before a word breaks: the website's tile padding
 * (link.css `.tile{padding:2px 5px}`). Measured words keep it (8 Nov 2026: estimated ones
 * touched the edges at 4).
 */
export const TILE_EDGE = 5;
/** The board's smallest and largest tile size at normal text size (link.js searches 12–18). */
export const TILE_MIN = 12;
export const TILE_MAX = 18;
/** A tile word's letter spacing at normal text size: none since 9 Dec 2026 (was 0.3). */
export const TILE_SPACING = 0;
/** The most lines a word may take: tiles are at least 56 pt tall. */
export const MAX_LINES = 3;

/**
 * Archivo SemiCondensed Bold's advance widths in em, as assets/fonts/ArchivoSemiCondensed-Bold.ttf
 * has them (its hmtx table over 1,000 units): the capitals, digits and marks Link's tiles use.
 */
const ADVANCE: Readonly<Record<string, number>> = {
  A: 0.64,
  B: 0.637,
  C: 0.654,
  D: 0.658,
  E: 0.603,
  F: 0.544,
  G: 0.709,
  H: 0.667,
  I: 0.274,
  J: 0.535,
  K: 0.645,
  L: 0.524,
  M: 0.797,
  N: 0.668,
  O: 0.706,
  P: 0.608,
  Q: 0.706,
  R: 0.649,
  S: 0.599,
  T: 0.573,
  U: 0.659,
  V: 0.614,
  W: 0.87,
  X: 0.628,
  Y: 0.623,
  Z: 0.585,
  ' ': 0.172,
  "'": 0.231,
  '’': 0.251,
  '-': 0.302,
  '&': 0.675,
  '.': 0.272,
  ',': 0.272,
  '!': 0.284,
  '?': 0.542,
  '0': 0.532,
  '1': 0.513,
  '2': 0.532,
  '3': 0.533,
  '4': 0.529,
  '5': 0.534,
  '6': 0.533,
  '7': 0.518,
  '8': 0.529,
  '9': 0.532,
};
/** Anything else counts as wide as the face's widest capital (W), so it is never under-measured. */
export const WIDEST = 0.87;

/** A text's width in em, unspaced. */
export function emWidth(text: string): number {
  let em = 0;
  for (const c of text) em += ADVANCE[c] ?? WIDEST;
  return em;
}

/** A line's drawn width in pt at `size` with `spacing` after every character. */
export function lineWidth(text: string, size: number, spacing: number): number {
  return emWidth(text) * size + spacing * [...text].length;
}

/**
 * `size` pt in whole pixels at `density`, rounded down (or by `round`). Android rounds a
 * font size up to a whole pixel, so a size between pixels is drawn bigger than it was
 * measured; this one is a hair under its pixel, so Android draws exactly that pixel. No
 * density, no change.
 */
export function toPixels(size: number, density: number, round = Math.floor): number {
  if (!(density > 0)) return size;
  return (round(size * density + 1e-6) - 0.01) / density;
}

/** The phone's text size as the board applies it: 1 up to TILE_SCALE. */
export function textScale(fontScale: number): number {
  return Math.min(Math.max(fontScale || 1, 1), TILE_SCALE);
}

/**
 * Lines a tile's word may take before the board is measured: one for a single word, two
 * when it has a space to break at. Once measured, `tileFace` decides.
 */
export function tileLines(w: string): 1 | 2 {
  return /\s/.test(w.trim()) ? 2 : 1;
}

/**
 * THE ONE tile font size (link.css --tf, link.js fitFont), as drawn, in pt: every tile on
 * the board shares it, set so the widest word still in play fits its tile on one line,
 * between TILE_MIN and TILE_MAX pt, both times the phone's text size `fontScale` (capped at
 * TILE_SCALE). A word with a space only needs its widest part to fit (it may break at the
 * space). So large text makes the words bigger, never smaller; a word too wide at the
 * floor breaks (`tileFace`) rather than shrinking. With a `density` it is whole pixels: a
 * fitted size rounded down (it still fits), the floor to the nearest pixel. Before
 * the board is measured, 15 pt times the text size. Ragged per-word sizing reads as a bug.
 */
export function tileSize(
  words: readonly string[],
  tileW: number,
  fontScale = 1,
  density = 0,
): number {
  const s = textScale(fontScale);
  if (!(tileW > 0) || !words.length) return 15 * s;
  const room = tileW - 2 * TILE_PAD;
  const fits = words
    .flatMap((w) => w.trim().split(/\s+/))
    .map((p) => (room - TILE_SPACING * s * [...p].length) / emWidth(p));
  const fit = toPixels(Math.min(...fits), density);
  const min = toPixels(TILE_MIN * s, density, Math.round);
  return Math.min(Math.max(fit, min), toPixels(TILE_MAX * s, density));
}

/** `tileSize` before the text size is applied (the board draws it times `textScale`). */
export function boardFont(words: readonly string[], tileW: number, scale = 1): number {
  return tileSize(words, tileW, scale) / textScale(scale);
}

/** How a word is drawn on its tile: its lines (joined by newlines), spacing and padding. */
export interface TileFace {
  text: string;
  lines: number;
  spacing: number;
  pad: number;
}

/**
 * A word's tile face at the board's drawn `size` on a tile `tileW` pt wide. One line if it
 * fits inside TILE_PAD; else with no letter spacing; else as near the edge as TILE_EDGE;
 * only then two lines, then three, tried the same three ways. A break at a space or after a
 * hyphen comes before one inside a word (even if the spacing or the edge has to go for
 * it); past that the lines are as even as can be (link.css `text-wrap: balance`). Wider
 * even than three lines (no word in the stock is): the most even three at TILE_EDGE,
 * unspaced, and the tile's own fit does the rest.
 */
export function tileFace(word: string, size: number, tileW: number, spacing: number): TileFace {
  const w = word.trim().replace(/\s+/g, ' ');
  const tries: [number, number][] = [
    [spacing, TILE_PAD],
    [0, TILE_PAD],
    [0, TILE_EDGE],
  ];
  for (let k = 1; k <= MAX_LINES; k++) {
    let pick: TileFace | null = null;
    let fewest = Infinity;
    for (const [sp, pad] of tries) {
      const b = breakInto(w, k, size, sp, tileW - 2 * pad);
      if (b && b.inside < fewest) {
        fewest = b.inside;
        pick = { text: b.lines.join('\n'), lines: b.lines.length, spacing: sp, pad };
      }
    }
    if (pick) return pick;
  }
  const lines = breakInto(w, MAX_LINES, size, 0, Infinity)?.lines ?? [w];
  return { text: lines.join('\n'), lines: lines.length, spacing: 0, pad: TILE_EDGE };
}

interface Broken {
  lines: string[];
  /** Breaks inside a word: not at a space, not after a hyphen. */
  inside: number;
  widest: number;
}

/**
 * The best way to set `w` on exactly `k` lines that each fit `room`, or null. Breaks fall
 * between characters; a space at a break is dropped. Fewest breaks inside a word first,
 * then the narrowest widest line.
 */
function breakInto(
  w: string,
  k: number,
  size: number,
  spacing: number,
  room: number,
): Broken | null {
  const chars = [...w];
  const n = chars.length;
  if (k === 1) {
    const widest = lineWidth(w, size, spacing);
    return widest <= room ? { lines: [w], inside: 0, widest } : null;
  }
  if (n < k) return null;
  let best: Broken | null = null;
  const visit = (cuts: number[]) => {
    const at = [0, ...cuts, n];
    const lines = at.slice(1).map((end, i) => chars.slice(at[i], end).join('').trim());
    if (lines.some((l) => !l)) return;
    const widths = lines.map((l) => lineWidth(l, size, spacing));
    const widest = Math.max(...widths);
    if (widest > room) return;
    const inside = cuts.filter(
      (c) => chars[c - 1] !== ' ' && chars[c] !== ' ' && chars[c - 1] !== '-',
    ).length;
    if (!best || inside < best.inside || (inside === best.inside && widest < best.widest))
      best = { lines, inside, widest };
  };
  const choose = (from: number, cuts: number[]) => {
    if (cuts.length === k - 1) return visit(cuts);
    for (let c = from; c < n; c++) choose(c + 1, [...cuts, c]);
  };
  choose(1, []);
  return best as Broken | null;
}
