/**
 * House colour tokens, copied from the site's front.css (dailynoodle, 24 Oct 2026)
 * so native screens match the web pages in both light and dark.
 *
 * Light depth (Alec's pick, 29 Nov 2026, #194): the canvas is a deeper warm off-white
 * (#FCFCFB → #F4F3EF) so white cards and sheets stand off it, the hairline is firmer
 * (#E6E6E2 → #DCDBD5), and `faint` is darker (#6E737B → #63686F) to keep 4.5:1 on the
 * new canvas. Dark is unchanged. The website follows separately.
 */
export type Scheme = 'light' | 'dark';

export interface Tokens {
  canvas: string;
  paper: string;
  ink: string;
  muted: string;
  faint: string;
  hair: string;
  accent: string;
  accentSoft: string;
  play: string;
  onPlay: string;
  bad: string;
  /** A soft tint of `bad`: the fill of a tonal destructive button. */
  badSoft: string;
  /**
   * The Daily Noodle mark (the launcher icon's green tile): the same in both
   * schemes, as the icon is. Merged into the light `accent` (#0F7A4E → #0E7A4B, design
   * system 3, #332); the launcher icon's own picture is unchanged.
   */
  brand: string;
  onBrand: string;
  startedInk: string;
  /** Text and marks on an accent fill (the played tick). */
  onAccent: string;
  /** Puzzle preview tiles: frame and blocks, an open cell, a pre-set cell. */
  tileFrame: string;
  tileCell: string;
  tileLock: string;
  /**
   * A switch's off track (Alec, 7 Nov 2026: hair was too faint): at least 3:1 against
   * paper in both schemes, under a white thumb.
   */
  switchOff: string;
  /** The Lab's panel and badges: the website's Lab pink (15 Nov 2026; was marigold, 11 Nov), its ink and its rules. */
  labSoft: string;
  labInk: string;
  labLine: string;
}

const light: Tokens = {
  canvas: '#F4F3EF',
  paper: '#FFFFFF',
  ink: '#15171C',
  muted: '#5F636B',
  faint: '#63686F',
  hair: '#DCDBD5',
  accent: '#0E7A4B',
  accentSoft: '#E4F4EB',
  play: '#FFD54A',
  onPlay: '#15171C',
  bad: '#B3261E',
  badSoft: '#FBEAE8',
  brand: '#0E7A4B',
  onBrand: '#FFFFFF',
  startedInk: '#7A5A00',
  onAccent: '#FFFFFF',
  tileFrame: '#15171C',
  tileCell: '#FFFFFF',
  tileLock: '#ECF0FC',
  switchOff: '#80858F',
  labSoft: '#FBEAF1',
  labInk: '#C2185B',
  labLine: '#F2CFDD',
};

const dark: Tokens = {
  canvas: '#11131A',
  paper: '#1B1E29',
  ink: '#ECEEF4',
  muted: '#A6ABBD',
  faint: '#80869A',
  hair: '#2E3344',
  accent: '#4CC793',
  accentSoft: '#142C24',
  play: '#FFD54A',
  onPlay: '#15171C',
  bad: '#FF7A6E',
  badSoft: '#3A2024',
  brand: '#0E7A4B',
  onBrand: '#FFFFFF',
  startedInk: '#FFD54A',
  onAccent: '#0B0D12',
  tileFrame: '#050608',
  tileCell: '#2E3344',
  tileLock: '#3A4466',
  switchOff: '#6B7186',
  labSoft: '#2A1621',
  labInk: '#F48FB8',
  labLine: '#45283A',
};

/** Tokens for a colour scheme; anything other than 'dark' gets the light set, as the site does. */
export function tokensFor(scheme: string | null | undefined): Tokens {
  return scheme === 'dark' ? dark : light;
}
