/**
 * Rule, native (Lab, Dec 2026). `enabled` turns it on in the play route, once
 * `node scripts/replay.js --type rule --all` was identical to engines/rule.js on every page
 * (20 Dec 2026, with dailynoodle#297: 9/9 runs on the site's 3 pages, and 147/147 on 49 boards
 * in a scratch copy).
 */
export const enabled = true;

export { RuleScreen } from './components/RuleScreen';
export { validate, init, apply, type RuleData, type Move } from './model';
export { moves, scenario, VARIANTS, type Variant } from './oracle';
