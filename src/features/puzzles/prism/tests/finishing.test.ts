import { createSaveStore } from '@noodle/core';

import {
  commitFinish,
  finishNote,
  reopenInfo,
  restoreCur,
  saveCur,
  sharePrism,
  timeNote,
} from '../finishing';
import { apply, init, SAVE_KEY, STREAK_KEY, type Move } from '../model';
import { memoryKV } from '../simulate';
import { prism1 } from './fixtures';

const DAY = Date.parse('2026-12-16T09:00:00Z');
const place = (cell: number, o: number): Move[] =>
  Array.from({ length: o + 1 }, () => ({ t: 'cell', cell }) as Move);
const solved = (extra: Move[] = []) =>
  [
    { t: 'port', port: 'T0' } as Move,
    ...extra,
    ...place(7, 1),
    ...place(19, 0),
    ...place(31, 2),
    { t: 'check' } as Move,
  ].reduce(apply, init(prism1));

describe('GIVEN a board solved', () => {
  it('WHEN the result is kept THEN it is the page’s record, the streak starts, and the share line reads as the page’s', () => {
    const kv = memoryKV();
    const saves = createSaveStore(kv, { now: () => DAY });
    const f = commitFinish(solved(), 65.4, false, 0, saves, kv, DAY);
    expect(saves.getDone(SAVE_KEY, prism1.id)).toMatchObject({
      t: '1:05',
      s: 65,
      b: 1,
      w: 0,
      h: 0,
    });
    expect(saves.getDone(SAVE_KEY, prism1.id)).not.toHaveProperty('sc');
    expect(JSON.parse(kv.getItem(STREAK_KEY)!)).toMatchObject({ streak: 1, last: '2026-12-16' });
    expect(f.share).toBe('🌈 Prism #1 — 1:05');
    expect(f.hero).toBe('1:05');
    expect(f.note).toBe('Just 1 beam, fewer than our solver needed.');
    expect(f.detail).toEqual({
      type: 'logic-prism',
      tv: 3,
      outcome: 'solved',
      secs: 65,
      checks: 1,
      reveals: 0,
      hints: 0,
    });
    expect(f.first).toBe(true);
  });
  it('THEN the note praises few beams, never remarks on many, and a fresh resumed finish says so', () => {
    expect(timeNote(9, 0, prism1, false)).toBe('Just 9 beams, as few as our solver needed.');
    expect(timeNote(14, 0, prism1, false)).toBe('All 3 prisms found at the first check.');
    expect(timeNote(14, 2, prism1, true)).toBe(
      'All 3 prisms found. 2 wrong checks. Picked up where you left off.',
    );
    expect(sharePrism(prism1.id, false, null, '2:01', '4')).toBe('🌈 Prism #1 — 2:01 · 🔥4');
  });
  it('THEN a result scored in points before 22 Dec 2026 keeps them when it reopens', () => {
    const kv = memoryKV();
    const r = reopenInfo(prism1, { t: '1:20', s: 80, b: 7, w: 1, h: 0, sc: 12 }, kv, DAY);
    expect(r.hero).toBe('12 points');
    expect(r.note).toBe('7 beams + 5 each for 1 wrong check. Our solver needed 9.');
    expect(r.share).toBe('🌈 Prism #1 — 12 points · 1:20');
    expect(finishNote(7, 2, 1, 9)).toBe(
      '7 beams + 5 each for 2 wrong checks and 1 prism shown. Our solver needed 9.',
    );
    expect(sharePrism(prism1.id, false, 12, '2:01', '4')).toBe(
      '🌈 Prism #1 — 12 points · 2:01 · 🔥4',
    );
  });
});

describe('GIVEN a board revealed', () => {
  it('THEN its record says so, the streak is left alone, and the share line names no score', () => {
    const kv = memoryKV({
      [STREAK_KEY]: { last: '2026-12-15', streak: 3, best: 5, dates: [], tz: 'L' },
    });
    const saves = createSaveStore(kv, { now: () => DAY });
    const s = [
      { t: 'port', port: 'T0' } as Move,
      { t: 'reveal' } as Move,
      { t: 'reveal' } as Move,
    ].reduce(apply, init(prism1));
    const f = commitFinish(s, 12, false, 3, saves, kv, DAY);
    expect(saves.getDone(SAVE_KEY, prism1.id)).toMatchObject({ s: 12, b: 1, r: 1 });
    expect(JSON.parse(kv.getItem(STREAK_KEY)!).streak).toBe(3);
    expect(f.share).toBe('🌈 Prism #1 — revealed');
    expect(f.title).toBe('Revealed');
    expect(f.note).toBe('Revealed after 1 beam.');
    expect(f.detail.reveals).toBe(2);
    const r = reopenInfo(prism1, saves.getDone(SAVE_KEY, prism1.id)!, kv, DAY);
    expect(r.hero).toBe('Revealed');
  });
});

describe('GIVEN a board left part-played', () => {
  it('WHEN kept and reopened THEN its beams, prisms, shown prism, wrong checks and time come back', () => {
    const kv = memoryKV();
    const saves = createSaveStore(kv, { now: () => DAY });
    const ms: Move[] = [
      { t: 'port', port: 'T0' },
      { t: 'port', port: 'L2' },
      ...place(7, 1),
      { t: 'hint' },
    ];
    const s = ms.reduce(apply, init(prism1));
    saveCur(kv, s, 42.4, saves, DAY);
    const back = restoreCur(kv, prism1)!;
    expect(back.secs).toBe(42);
    expect(back.state.fired).toEqual(['T0', 'L2']);
    expect([...back.state.guess]).toEqual([...s.guess]);
    expect([...back.state.hinted]).toEqual([...s.hinted]);
    expect(back.state.msg).toBe('Carrying on where you left off.');
  });
  it('WHEN nothing has been done THEN nothing is kept', () => {
    const kv = memoryKV();
    saveCur(kv, init(prism1), 3, createSaveStore(kv), DAY);
    expect(kv.getItem(SAVE_KEY)).toBeNull();
  });
  it('WHEN it is then solved THEN the kept round is dropped', () => {
    const kv = memoryKV();
    const saves = createSaveStore(kv, { now: () => DAY });
    saveCur(kv, apply(init(prism1), { t: 'port', port: 'T0' }), 5, saves, DAY);
    commitFinish(solved(), 30, true, 0, saves, kv, DAY);
    const doc = JSON.parse(kv.getItem(SAVE_KEY)!) as {
      rounds?: Record<string, unknown>;
      cur?: unknown;
    };
    expect(doc.rounds?.[prism1.id]).toBeUndefined();
    expect(doc.cur).toBeUndefined();
  });
});
