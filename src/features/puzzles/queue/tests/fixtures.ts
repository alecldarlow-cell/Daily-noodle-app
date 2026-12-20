import type { PuzzleFile } from '../../types';
import type { QueueData } from '../model';

/** Queue 1 (16 Dec 2026), the site's first queue: five clues. */
export const queue1: QueueData = {
  type: 'queue',
  id: 'DP·QUEU·0001',
  band: 'medium',
  people: [
    { name: 'Tom', coat: 'yellow' },
    { name: 'Aisha', coat: 'purple' },
    { name: 'Hannah', coat: 'grey' },
    { name: 'Jack', coat: 'blue' },
    { name: 'Callum', coat: 'red' },
    { name: 'Isla', coat: 'green' },
  ],
  clues: [
    { t: 'next', a: 1, b: 4 },
    { t: 'notnext', a: 1, b: 3 },
    { t: 'between', a: 0, b: 1, c: 2, coat: true },
    { t: 'pos', a: 3, k: 4 },
    { t: 'gap1', a: 2, b: 4, coat: true },
  ],
  start: [2, 1, 0, 4, 3, 5],
};

export const file1: PuzzleFile<QueueData> = {
  id: 'DP·QUEU·0001',
  type: 'queue',
  date: '2026-12-16',
  band: 'medium',
  n: 1,
  name: 'Queue 0001',
  headline: 'Queue 0001',
  standfirst: 'Six people at a bus stop.',
  read: '~2 min',
  path: 'reports/2026-12-16-logic-queue-0001.html',
  data: queue1,
};
