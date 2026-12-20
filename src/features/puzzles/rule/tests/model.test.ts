import { createSaveStore } from '@noodle/core';

import { commitFinish, reopenInfo, restoreCur, saveCur, shareRule } from '../finishing';
import {
  apply,
  init,
  par,
  paint,
  restoreDone,
  SAVE_KEY,
  score,
  text,
  validate,
  type Move,
  type RuleState,
} from '../model';
import { moves, scenario, VARIANTS } from '../oracle';
import { memoryKV } from '../simulate';
import { rule1 } from './fixtures';

const DAY = Date.parse('2026-12-16T09:00:00Z');
const run = (ms: Move[], s: RuleState = init(rule1)) => ms.reduce(apply, s);

describe('GIVEN the rules (engines/rule.js ruleOk, text, par)', () => {
  it('THEN each reads as the page reads it, and the board’s par is the fewest sure tests', () => {
    expect(text(rule1.options[3]!)).toBe('has 2 or more and isn’t yellow');
    expect(text(rule1.options[4]!)).toBe('isn’t yellow and isn’t a triangle');
    expect(par(rule1)).toBe(3);
    expect(validate(rule1).ok).toBe(true);
    expect(validate({ ...rule1, par: 2 }).checks).toContain('par is wrong');
    expect(
      validate({ ...rule1, options: [...rule1.options.slice(0, 5), rule1.options[0]!] }).checks,
    ).toContain('two rules light the same tiles');
  });
});

describe('GIVEN a board in play', () => {
  it('WHEN a tile is tested THEN it says Lit or Not lit, counts 1, and a second tap does nothing', () => {
    const s = run([{ t: 'tile', i: 1 }]);
    expect(s.msg).toBe('Lit.');
    expect(score(s)).toBe(1);
    expect(apply(s, { t: 'tile', i: 1 })).toBe(s);
    expect(run([{ t: 'tile', i: 0 }]).msg).toBe('Not lit.');
  });
  it('WHEN Lock in is pressed with nothing picked, then a wrong rule THEN each says so, and the wrong one costs 2', () => {
    let s = run([{ t: 'lock' }]);
    expect(s.msg).toBe('Pick a rule first.');
    s = run([{ t: 'opt', i: 0 }, { t: 'lock' }], s);
    expect(s.msg).toBe('Not that one. +2.');
    expect(score(s)).toBe(2);
    expect(paint(s).opts[0]).toEqual({ cls: 'wrong', xb: null });
    expect(apply(s, { t: 'opt', i: 0 })).toBe(s); // a wrong rule can't be picked again
  });
  it('WHEN a rule is crossed out THEN its ✕ is pressed and picking it brings it back', () => {
    let s = run([
      { t: 'opt', i: 2 },
      { t: 'x', i: 2 },
    ]);
    expect(paint(s).opts[2]).toEqual({ cls: 'crossed', xb: true });
    expect(s.sel).toBe(-1);
    s = apply(s, { t: 'opt', i: 2 });
    expect(paint(s).opts[2]).toEqual({ cls: 'sel', xb: false });
  });
  it.each(VARIANTS.map((v) => [v]))(
    'WHEN the replay’s %s play is made THEN the board is solved',
    (v) => {
      const sc = scenario(rule1, v, '2026-12-16');
      const start = v === 'resume' ? restoreCur(memoryKV(sc.seed), rule1)!.state : init(rule1);
      expect(
        run(
          sc.steps.map((x) => x.move),
          start,
        ).solved,
      ).toBe(true);
      expect(moves(rule1, v)).toEqual(moves(rule1, v));
    },
  );
});

describe('GIVEN a board solved with tests and a wrong rule', () => {
  it('THEN the record, share line and note are the page’s, and reopened it keeps its counts (dailynoodle#297)', () => {
    const kv = memoryKV();
    const saves = createSaveStore(kv, { now: () => DAY });
    const s = run([
      { t: 'tile', i: 0 },
      { t: 'tile', i: 1 },
      { t: 'tile', i: 2 },
      { t: 'opt', i: 0 },
      { t: 'lock' },
    ]);
    saveCur(kv, s, 20, saves, DAY);
    expect(restoreCur(kv, rule1)!.state.wrong).toEqual([0]);
    const f = commitFinish(run([{ t: 'opt', i: 3 }, { t: 'lock' }], s), 61, false, saves, kv, DAY);
    expect(saves.getDone(SAVE_KEY, rule1.id)).toMatchObject({
      t: '1:01',
      s: 61,
      n: 3,
      w: 1,
      sc: 5,
    });
    expect(f.hero).toBe('5 tests');
    expect(f.share).toBe('💡 Rule #1 — 5 tests · par 3');
    expect(f.note).toBe('3 tests + 2 each for 1 wrong rule · par 3 · 1:01');
    expect(f.detail).toMatchObject({ type: 'logic-rule', outcome: 'solved', checks: 0 });
    const rec = saves.getDone(SAVE_KEY, rule1.id)!;
    const r = reopenInfo(rule1, rec, kv, DAY);
    expect(r.share).toBe('💡 Rule #1 — 5 tests · par 3'); // a 1-day streak shows no flame
    expect(r.note).toBe(f.note);
    expect(score(restoreDone(rule1, rec))).toBe(5);
    expect(shareRule(rule1.id, 3, 3, '4')).toBe('💡 Rule #1 — 3 tests · par 3 · 🔥4');
  });
});
