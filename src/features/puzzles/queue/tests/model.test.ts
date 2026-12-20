import { createSaveStore } from '@noodle/core';

import { commitFinish, finishNote, restoreCur, saveCur, shareQueue } from '../finishing';
import {
  apply,
  clueText,
  gate,
  init,
  ok,
  SAVE_KEY,
  validate,
  WRONG_MSG,
  type Move,
  type QueueState,
} from '../model';
import { moves, scenario, VARIANTS } from '../oracle';
import { memoryKV } from '../simulate';
import { queue1 } from './fixtures';

const DAY = Date.parse('2026-12-16T09:00:00Z');
const run = (ms: Move[], s: QueueState = init(queue1)) => ms.reduce(apply, s);

describe('GIVEN the clues (engines/queue.js ok, clueText)', () => {
  it('THEN the page’s words name people, or point at them by coat', () => {
    expect(queue1.clues.map((c) => clueText(queue1, c))).toEqual([
      'Aisha is next to Callum.',
      'Aisha isn’t next to Jack.',
      'The person in the yellow coat is somewhere between Aisha and Hannah.',
      'Jack is fifth in the queue.',
      'There’s exactly one person between the person in the grey coat and Callum.',
    ]);
  });
  it('THEN exactly one order fits, and the start breaks some clues', () => {
    const g = gate(queue1);
    expect(g.errs).toEqual([]);
    expect(queue1.clues.every((c) => ok(c, g.answer!))).toBe(true);
    expect(queue1.clues.every((c) => ok(c, queue1.start))).toBe(false);
    expect(validate({ ...queue1, clues: queue1.clues.slice(1) }).ok).toBe(false);
  });
});

describe('GIVEN a queue in play', () => {
  it('WHEN a person is picked THEN the page asks who to swap with, and a second tap swaps them', () => {
    let s = run([{ t: 'slot', i: 0 }]);
    expect(s.msg).toBe('Now tap who they swap with.');
    s = apply(s, { t: 'slot', i: 3 });
    expect(s.order).toEqual([4, 1, 0, 2, 3, 5]);
    expect(s.swaps).toBe(1);
    expect(s.msg).toBe('');
  });
  it('WHEN the same person is tapped twice THEN nothing moves', () => {
    const s = run([
      { t: 'slot', i: 2 },
      { t: 'slot', i: 2 },
    ]);
    expect(s.order).toEqual(queue1.start);
    expect(s.swaps).toBe(0);
  });
  it('WHEN checked wrong THEN it says so in red and counts it; clues tick and untick', () => {
    const s = run([{ t: 'clue', i: 1 }, { t: 'clue', i: 3 }, { t: 'clue', i: 1 }, { t: 'check' }]);
    expect(s.ticked).toEqual([3]);
    expect(s.msg).toBe(WRONG_MSG);
    expect(s.bad).toBe(true);
    expect(s.wrong).toBe(1);
  });
  it.each(VARIANTS.map((v) => [v]))(
    'WHEN the replay’s %s play is made THEN the queue is sorted',
    (v) => {
      const sc = scenario(queue1, v, '2026-12-16');
      const start = v === 'resume' ? restoreCur(memoryKV(sc.seed), queue1)!.state : init(queue1);
      expect(
        run(
          sc.steps.map((x) => x.move),
          start,
        ).solved,
      ).toBe(true);
      expect(moves(queue1, v)).toEqual(moves(queue1, v));
    },
  );
});

describe('GIVEN a queue sorted', () => {
  it('THEN the record, streak, share line and note are the page’s, and the kept round goes', () => {
    const kv = memoryKV();
    const saves = createSaveStore(kv, { now: () => DAY });
    const part = run([{ t: 'slot', i: 0 }, { t: 'slot', i: 3 }, { t: 'check' }]);
    saveCur(kv, part, 20, saves, DAY);
    expect(restoreCur(kv, queue1)!.state.order).toEqual(part.order);
    const ans = gate(queue1).answer!;
    const sorted: QueueState = { ...part, order: ans, solved: true, checks: 2 };
    const f = commitFinish(sorted, 75.2, true, saves, kv, DAY);
    expect(saves.getDone(SAVE_KEY, queue1.id)).toMatchObject({ t: '1:15', s: 75, m: 1 });
    expect(f.share).toBe('🚏 Queue #1 — 1:15 · 1 wrong');
    expect(f.note).toBe('1 wrong check, 5 clues. Picked up where you left off.');
    expect(f.detail).toMatchObject({ type: 'logic-queue', outcome: 'solved', secs: 75, checks: 2 });
    expect(
      (JSON.parse(kv.getItem(SAVE_KEY)!) as { rounds?: Record<string, unknown> }).rounds?.[
        queue1.id
      ],
    ).toBeUndefined();
    expect(finishNote(0, 6, false)).toBe('No wrong checks, 6 clues.');
    expect(shareQueue(queue1.id, '0:40', 0, '3')).toBe('🚏 Queue #1 — 0:40 · 🔥3');
  });
});
