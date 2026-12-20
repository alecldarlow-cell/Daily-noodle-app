import type { PuzzleFile } from '../../types';
import type { RuleData } from '../model';

/** Rule 1 (16 Dec 2026), the site's first board: par 3, the rule "has 2 or more and isn’t yellow". */
export const rule1: RuleData = {
  type: 'rule',
  id: 'DP·RULE·0001',
  band: 'medium',
  tiles: [
    { s: 0, k: 1, n: 1 },
    { s: 1, k: 1, n: 2 },
    { s: 2, k: 0, n: 3 },
    { s: 0, k: 2, n: 1 },
    { s: 1, k: 0, n: 3 },
    { s: 0, k: 1, n: 2 },
    { s: 0, k: 1, n: 3 },
    { s: 1, k: 1, n: 3 },
    { s: 0, k: 0, n: 3 },
    { s: 0, k: 0, n: 2 },
    { s: 1, k: 1, n: 1 },
    { s: 2, k: 2, n: 3 },
    { s: 1, k: 2, n: 1 },
    { s: 2, k: 2, n: 1 },
    { s: 1, k: 0, n: 2 },
    { s: 2, k: 1, n: 1 },
  ],
  options: [
    ['or', ['nge', 2], ['s', 0]],
    ['or', ['k', 1], ['nge', 2]],
    ['and', ['k', 1], ['nge', 2]],
    ['and', ['nge', 2], ['not', ['k', 2]]],
    ['and', ['not', ['k', 2]], ['not', ['s', 2]]],
    ['or', ['k', 0], ['nge', 2]],
  ],
  a: 3,
  par: 3,
};

export const file1: PuzzleFile<RuleData> = {
  id: 'DP·RULE·0001',
  type: 'rule',
  date: '2026-12-16',
  band: 'medium',
  n: 1,
  name: 'Rule 0001',
  headline: 'Rule 0001',
  standfirst: 'A hidden rule lights up some tiles.',
  read: '~2 min',
  path: 'reports/2026-12-16-logic-rule-0001.html',
  data: rule1,
};
