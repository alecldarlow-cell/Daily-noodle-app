import { acceptToday, readToday } from '../today';

const NOW = Date.parse('2026-10-24T09:00:00Z');
const item = { type: 'mini', id: 'DP·MINI·0105', name: 'Mini 105', path: 'reports/x.html' };

describe('GIVEN a list of today’s puzzles', () => {
  describe('WHEN it is dated today in London with items', () => {
    it('THEN it is accepted', () => {
      expect(acceptToday({ today: '2026-10-24', items: [item] }, NOW)).toBe(true);
    });
  });

  describe('WHEN it is 00:30 BST on 25 Oct (still 24 Oct in UTC)', () => {
    const halfPastMidnight = Date.parse('2026-10-24T23:30:00Z');
    it('THEN the 24th’s list is refused as yesterday’s', () => {
      expect(acceptToday({ today: '2026-10-24', items: [item] }, halfPastMidnight)).toBe(false);
    });
    it('THEN the 25th’s list is accepted', () => {
      expect(acceptToday({ today: '2026-10-25', items: [item] }, halfPastMidnight)).toBe(true);
    });
  });

  describe('WHEN it is empty, malformed or names an unknown type', () => {
    it.each([
      null,
      'x',
      { today: '2026-10-24', items: [] },
      { today: '2026-10-24' },
      { today: '2026-10-24', items: [{ ...item, type: 'lexi' }] },
      { today: '2026-10-24', items: [null] },
      { today: '2026-10-24', items: [{ ...item, path: 3 }] },
    ])('THEN %p is refused', (list) => {
      expect(acceptToday(list, NOW)).toBe(false);
    });
  });
});

// 21 Dec 2026: Tumbler's first day as a daily. Builds to 0.6.0 refused the whole list for its one
// unknown type and showed "Nearly ready" all day; the site now puts later dailies in `added`.
describe('GIVEN today’s list as the app reads it (readToday)', () => {
  const tumbler = {
    type: 'tumbler',
    id: 'DP·TUMB·0065',
    name: 'Tumbler 65',
    path: 'reports/t.html',
  };
  const doku = { ...item, type: 'doku', id: 'DP·LEXI·0161' };
  describe('WHEN the site lists the nine in items and Tumbler in added', () => {
    it('THEN all of them are today’s, Tumbler after the nine', () => {
      expect(
        readToday({ today: '2026-10-24', items: [item, doku], added: [tumbler] }, NOW)?.items,
      ).toEqual([item, doku, tumbler]);
    });
  });
  describe('WHEN Tumbler is in items, as the site listed it on the morning of 21 Dec', () => {
    it('THEN it is read just the same', () => {
      expect(readToday({ today: '2026-10-24', items: [item, tumbler] }, NOW)?.items).toEqual([
        item,
        tumbler,
      ]);
    });
  });
  describe('WHEN one puzzle is of a type this build doesn’t know', () => {
    it('THEN only that puzzle is left out, not the day', () => {
      const list = {
        today: '2026-10-24',
        items: [item, { ...item, type: 'lexi' }, null],
        added: [{ ...tumbler, type: 'later' }],
      };
      expect(readToday(list, NOW)).toEqual({ today: '2026-10-24', items: [item] });
    });
  });
  describe('WHEN it is yesterday’s, malformed, or has nothing this build can play', () => {
    it.each([
      null,
      'x',
      { today: '2026-10-23', items: [item] },
      { today: '2026-10-24' },
      { today: '2026-10-24', items: [], added: [] },
      { today: '2026-10-24', items: [{ ...item, type: 'lexi' }] },
    ])('THEN %p gives no list, so Today says Nearly ready', (list) => {
      expect(readToday(list, NOW)).toBeUndefined();
    });
  });
});
