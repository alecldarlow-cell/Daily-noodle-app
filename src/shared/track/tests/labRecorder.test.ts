/** A Lab trial's plays (11 Nov 2026): recorded like the website's, never sent to a league. */
import { submitArgs } from '@noodle/core';

import { announceFinish, announceVisit } from '@/shared/results';

import { createRecorder } from '../recorder';

// Cryptic: still a Lab trial (Tumbler, the trial this used, went daily on 21 Dec 2026)
const PATH = 'reports/2026-11-25-word-cryptic-0005.html';

describe('GIVEN a Lab puzzle played natively', () => {
  it('WHEN it opens, starts and finishes THEN the events carry its own slug', () => {
    const tracker = { track: jest.fn(), pageView: jest.fn(), flush: jest.fn(), pending: () => 0 };
    let n = 0;
    const off = createRecorder(tracker, () => `id-${++n}`).listen();
    try {
      announceVisit({ ev: 'open', path: PATH, type: null, slug: 'word-cryptic' });
      announceVisit({ ev: 'start', path: PATH, type: null, slug: 'word-cryptic' });
      const detail = { type: 'word-cryptic', tv: 3, outcome: 'solved', secs: 40 };
      announceFinish({ path: PATH, type: null, detail });
      expect(tracker.pageView).toHaveBeenCalledWith(PATH, expect.any(String), 'puzzle');
      expect(tracker.track.mock.calls.map((c) => [c[0], c[1].type])).toEqual([
        ['puzzle_start', 'word-cryptic'],
        ['puzzle_end', 'word-cryptic'],
      ]);
    } finally {
      off();
    }
  });
  it('THEN its finish is never a league result', () => {
    expect(submitArgs('p', PATH, { type: 'word-cryptic', outcome: 'solved', secs: 40 })).toBeNull();
  });
  it('WHEN it is Tumbler, a daily from 21 Dec 2026 THEN its finish goes to the league (the board refuses its Lab days)', () => {
    const daily = 'reports/2026-12-21-word-tumbler-0065.html';
    expect(
      submitArgs('p', daily, { type: 'word-tumbler', outcome: 'solved', secs: 40 }),
    ).toMatchObject({
      p_path: daily,
      p_outcome: 'solved',
      p_secs: 40,
    });
  });
});
