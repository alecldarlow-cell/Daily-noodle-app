/**
 * Queue, native (Lab, Dec 2026). `enabled` turns it on in the play route, once
 * `node scripts/replay.js --type queue --all` was identical to engines/queue.js on every page
 * (20 Dec 2026: 9/9 runs on the site's 3 pages, and 147/147 on 49 queues in a scratch copy).
 */
export const enabled = true;

export { QueueScreen } from './components/QueueScreen';
export { validate, init, apply, type QueueData, type Move } from './model';
export { moves, scenario, VARIANTS, type Variant } from './oracle';
