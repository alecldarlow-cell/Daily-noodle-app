/**
 * The league offer against the site's own code (queue #263): dn-board.js section 4, vendored
 * verbatim, run in the leagues sandbox on the same storage, clock and finishes as the app's
 * rules (../hooks/leagueOffer.ts). Both must ask on the same finishes, keep the same
 * `noodle-leagueoffer-v1`, send the same event props and use the same words. Seeded cases.
 */
import { BOARD_KEY } from '@noodle/core';

import { loadBoard, WebStorage } from '../../../../packages/core/src/tests/boardSite';
import { rng, type Rng } from '../../../../packages/core/src/tests/gen';
import {
  MONTH_MS,
  OFFER_KEY,
  offerCopy,
  offerDue,
  playDays,
  readOffer,
  recordAsk,
  recordTap,
} from '../hooks/leagueOffer';

const CASES = 400;
const DAY = 86_400_000;
const START = Date.parse('2026-12-04T12:00:00Z');
const PAGE = '/reports/2026-12-04-crossword-mini-0101.html';

/** A control on the card: its words and its click. */
interface El {
  textContent: string;
  addEventListener(t: string, fn: () => void): void;
  click(): void;
}
function el(): El {
  const fns: (() => void)[] = [];
  return {
    textContent: '',
    addEventListener: (_t, fn) => void fns.push(fn),
    click: () => fns.forEach((fn) => fn()),
  };
}
interface Card {
  className: string;
  innerHTML: string;
  setAttribute(k: string, v: string): void;
  querySelector(s: string): El;
  remove(): void;
}

/** The shared finish sheet as section 4 reaches it: a board slot holding the small line. */
function finishSheet() {
  const line = { hidden: false };
  let card: Card | null = null;
  const parts: Record<string, El> = {};
  const slot = {
    querySelector: (s: string) => (s === '.nn-board-wrap' ? line : s === '.nn-offer' ? card : null),
    appendChild: (c: Card) => void (card = c),
  };
  const box = { querySelector: (s: string) => (s === '.fin-board-slot' ? slot : null) };
  const createElement = (): Card => {
    const c: Card = {
      className: '',
      innerHTML: '',
      setAttribute: () => {},
      querySelector: (s) => (parts[s] ||= el()),
      remove: () => void (card === c && (card = null)),
    };
    return c;
  };
  return { box, line, createElement, card: () => card, part: (s: string) => parts[s] };
}

/** The app's storage over the same Map, with keys() as playDays reads them. */
const kvOf = (s: WebStorage) => ({
  getItem: (k: string) => s.getItem(k),
  setItem: (k: string, v: string) => s.setItem(k, v),
  keys: () => [...s.m.keys()],
});

/** Puzzle saves carrying ISO dates (some repeated across puzzles), and keys that don't count. */
function saves(g: Rng, now: number): Record<string, string> {
  const pool = Array.from({ length: g.int(0, 12) }, (_, i) =>
    new Date(now - i * DAY).toISOString().slice(0, 10),
  );
  const pickDays = () => pool.filter(() => g.chance(0.5));
  const out: Record<string, string> = {};
  for (const t of ['mini', 'doku', 'sweep', 'path', 'link', 'tangle', 'borders', 'tally', 'tilt']) {
    if (!g.chance(0.5)) continue;
    const done: Record<string, unknown> = {};
    for (const d of pickDays()) done[`DP·${t.toUpperCase()}·${d}`] = { o: 'win', s: 80, d };
    out[`digi-${t}-v1`] = JSON.stringify({ v: 1, done });
  }
  // Dates under keys that aren't puzzle saves, and date-like text that isn't ISO.
  if (g.chance(0.3)) out['digi-mini-streak'] = JSON.stringify({ last: pickDays()[0] ?? '' });
  if (g.chance(0.3)) out['digi-lab-tilt-v1'] = JSON.stringify(pickDays());
  if (g.chance(0.3)) out['Digi-sweep-v1'] = JSON.stringify(pickDays());
  if (g.chance(0.3)) out['digi-path-v1'] = `{"v":1,"note":"1999-12-31 2026-1-05"}`;
  return out;
}

/** The kept offer: the shapes both write, and junk both read as never asked. */
function offerState(g: Rng, now: number): string | undefined {
  const ago = () =>
    now - g.pick([0, 1, DAY, 10 * DAY, MONTH_MS - 1, MONTH_MS, MONTH_MS + 1, 45 * DAY]);
  return g.pick([
    undefined,
    undefined,
    JSON.stringify({ a: [ago()] }),
    JSON.stringify({ a: [ago()] }),
    JSON.stringify({ a: [ago(), ago()] }),
    JSON.stringify({ a: [ago()], t: ago() }),
    JSON.stringify({ t: ago() }),
    JSON.stringify({ a: [] }),
    'not json',
    'null',
    '5',
    '"x"',
    '{"a":"x"}',
    '{}',
  ]);
}

type Act = 'start' | 'join' | 'not now' | 'none';

/** One fresh finish on the website: whether it asked, what it kept, sent and said. */
function siteFinish(store: WebStorage, now: number, act: Act) {
  const sheet = finishSheet();
  const sent: [string, unknown][] = [];
  const digi = { track: (ev: string, x: unknown) => void sent.push([ev, x]), flush: () => {} };
  const site = loadBoard(store, () => null, PAGE, {
    now,
    globals: { digi },
    document: {
      getElementById: (id: string) => (id === 'winModal' ? sheet.box : null),
      createElement: sheet.createElement,
    },
  });
  site.end({ type: 'crossword-mini', outcome: 'solved', secs: 40 });
  const asked = sheet.card() !== null;
  const words = asked
    ? { title: sheet.part('h2')!.textContent, body: sheet.part('p')!.textContent }
    : null;
  if (asked && act !== 'none')
    sheet
      .part({ start: '.nn-offer-go', join: '.nn-offer-join', 'not now': '.nn-offer-no' }[act])!
      .click();
  return {
    asked,
    words,
    sent,
    lineBack: !sheet.line.hidden,
    store: store.dump(),
  };
}

/** The same finish in the app (LeagueOffer.tsx's calls to the rules). */
function appFinish(store: WebStorage, now: number, act: Act, inLeague: boolean) {
  const kv = kvOf(store);
  const sent: [string, unknown][] = [];
  const days = playDays(kv);
  const asked = offerDue(readOffer(kv), days, now, inLeague);
  let words = null;
  if (asked) {
    const props = recordAsk(kv, days, now);
    sent.push(['league_offer_view', props]);
    words = offerCopy(days);
    if (act === 'start' || act === 'join') {
      recordTap(kv, now);
      sent.push(['league_offer_tap', { act, ...props }]);
    } else if (act === 'not now') sent.push(['league_offer_dismiss', props]);
  }
  return {
    asked,
    words,
    sent,
    lineBack: !asked || act === 'not now',
    store: store.dump(),
  };
}

describe('GIVEN players with puzzle saves, a kept offer and maybe a league', () => {
  describe('WHEN they finish puzzles over the following weeks, on the website and in the app', () => {
    it('THEN both ask on the same finishes, keep the same state, send the same props and words', () => {
      const g = rng(263);
      let asks = 0;
      let long = 0;
      for (let i = 0; i < CASES; i++) {
        let now = START + g.int(0, DAY - 1);
        const init = saves(g, now);
        const kept = offerState(g, now);
        if (kept !== undefined) init[OFFER_KEY] = kept;
        const inLeague = g.chance(0.15);
        if (inLeague)
          init[BOARD_KEY] = JSON.stringify({ pid: 'p1', leagues: [{ code: 'FAM1', name: 'Fam' }] });
        else if (g.chance(0.3)) init[BOARD_KEY] = JSON.stringify({ pid: 'p1', leagues: [] });
        const web = new WebStorage(init);
        const app = new WebStorage(init);
        for (let f = g.int(1, 4); f > 0; f--) {
          const act = g.pick<Act>(['start', 'join', 'not now', 'none', 'none']);
          const site = siteFinish(web, now, act);
          const ours = appFinish(app, now, act, inLeague);
          expect(JSON.stringify(ours)).toBe(JSON.stringify(site));
          if (site.asked) asks++;
          if (site.asked && site.words!.title.includes('days of puzzles')) long++;
          now += g.pick([0, DAY, 29 * DAY, MONTH_MS - 1, MONTH_MS, 31 * DAY]);
        }
      }
      // The cases reach both wordings and plenty of asks, not only the quiet line.
      expect(asks).toBeGreaterThan(100);
      expect(long).toBeGreaterThan(20);
    });
  });
});

describe('GIVEN the sandboxed site page', () => {
  it('WHEN no finish sheet is open THEN a finish asks nothing and keeps nothing', () => {
    const store = new WebStorage({
      'digi-sweep-v1': '{"d":["2026-12-01","2026-12-02","2026-12-03"]}',
    });
    loadBoard(store, () => null, PAGE, { now: START }).end({ type: 'crossword-mini' });
    expect(store.getItem(OFFER_KEY)).toBeNull();
  });

  it('WHEN a finish is due THEN the site asks, as the app does for the same saves', () => {
    const init = { 'digi-sweep-v1': '{"d":["2026-12-01","2026-12-02","2026-12-03"]}' };
    const site = siteFinish(new WebStorage(init), START, 'none');
    expect(site.asked).toBe(true);
    expect(site.words?.title).toBe('Play with your family?');
    expect(JSON.parse(site.store[OFFER_KEY]!)).toEqual({ a: [START] });
    expect(appFinish(new WebStorage(init), START, 'none', false)).toEqual(site);
  });
});
