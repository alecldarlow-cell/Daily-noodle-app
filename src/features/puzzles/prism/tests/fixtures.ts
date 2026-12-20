import type { PuzzleFile } from '../../types';
import type { PrismData } from '../model';

/** Prism 1 (16 Dec 2026), the site's first board: three prisms, our solver needed 9 beams. */
export const prism1: PrismData = {
  type: 'prism',
  id: 'DP·PRSM·0001',
  band: 'medium',
  n: 6,
  k: 3,
  p: [
    [7, 1],
    [19, 0],
    [31, 2],
  ],
  bot: 9,
};

export const file1: PuzzleFile<PrismData> = {
  id: 'DP·PRSM·0001',
  type: 'prism',
  date: '2026-12-16',
  band: 'medium',
  n: 1,
  name: 'Prism 0001',
  headline: 'Prism 0001',
  standfirst: 'Three prisms are hidden in the box.',
  read: '~3 min',
  path: 'reports/2026-12-16-logic-prism-0001.html',
  data: prism1,
};
