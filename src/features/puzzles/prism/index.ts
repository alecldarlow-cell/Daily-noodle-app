/**
 * Prism, native (Lab, Dec 2026). `enabled` turns it on in the play route, once
 * `node scripts/replay.js --type prism --all` was identical to engines/prism.js on every page
 * (20 Dec 2026: 12/12 runs on the site's 3 pages, and 196/196 on 49 boards in a scratch copy).
 */
export const enabled = true;

export { PrismScreen } from './components/PrismScreen';
export { validate, init, apply, type PrismData, type Move } from './model';
export { moves, scenario, VARIANTS, type Variant } from './oracle';
