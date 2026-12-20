import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { QueryProvider } from '@/shared/query';
import { createCachedStorage } from '@/shared/storage';
import { mockSite, testQueryClient } from '@/shared/testing';

import {
  BadFeedError,
  LAST_FEED_KEY,
  parseFeedLite,
  useFeedLite,
  type FeedItem,
} from '../feedLite';

const good: FeedItem = {
  path: 'reports/2026-10-24-crossword-mini-0105.html',
  type: 'mini',
  id: 'DP·MINI·0105',
  date: '2026-10-24',
  headline: 'Mini 105',
  standfirst: 'A Bramley or a Cox.',
  read: '~3 min',
  mask: '.....',
  json: 'reports/2026-10-24-crossword-mini-0105.json',
};
const sweep = {
  path: 'reports/2026-10-24-logic-sweep.html',
  type: 'sweep',
  id: 'DP·SWEEP·2026-10-24',
  date: '2026-10-24',
  headline: 'Sweep 100',
};

/** Every way a card can be unusable. */
const JUNK: unknown[] = [
  null,
  'Mini 104',
  { ...good, path: undefined },
  { ...good, path: 'https://elsewhere.example/x.html' },
  { ...good, type: 'crossword' },
  { ...good, path: 'reports/a.html', type: 'sweep' }, // id says Mini
  { ...good, path: 'reports/b.html', id: 42 },
  { ...good, path: 'reports/c.html', date: '24 Oct' },
  { ...good, path: 'reports/d.html', headline: null },
  { ...good }, // the same page twice
];

const store = () =>
  createCachedStorage({
    getAllKeys: async () => [],
    multiGet: async () => [],
    setItem: async () => {},
  });

describe('GIVEN the site’s card list', () => {
  describe('WHEN some cards are malformed or mismatched', () => {
    it('THEN they are dropped and the rest kept, with missing text filled in empty', () => {
      const lite = parseFeedLite({
        built: 'b',
        today: '2026-10-24',
        count: 99,
        items: [good, ...JUNK, sweep],
      });
      expect(lite.items).toEqual([
        good,
        { ...sweep, standfirst: '', read: '', mask: '', json: null },
      ]);
      expect(lite).toMatchObject({ built: 'b', today: '2026-10-24', count: 2 });
      expect(parseFeedLite({ items: [] })).toEqual({
        built: '',
        today: '',
        count: 0,
        items: [],
        lab: [],
      });
    });
  });

  describe('WHEN the list holds Lab cards (11 Nov 2026)', () => {
    const redact = {
      path: 'reports/2026-11-11-word-redact-0025.html',
      type: 'redact',
      id: 'DP·REDA·0025',
      date: '2026-11-11',
      headline: 'Redact 0025',
      standfirst: 'A crossword hiding in here.',
      json: 'reports/2026-11-11-word-redact-0025.json',
    };
    it('THEN they are kept apart from the dailies, and a mismatched one dropped', () => {
      const lite = parseFeedLite({
        items: [good, redact, { ...redact, path: 'reports/x.html', id: 'DP·TILT·0001' }],
      });
      expect(lite.items).toEqual([good]);
      expect(lite.count).toBe(1);
      expect(lite.lab).toEqual([{ ...redact, read: '', mask: '' }]);
    });
    it('THEN a Prism, Queue or Rule card (Lab, Dec 2026) is a Lab card too', () => {
      const cards = [
        ['prism', 'PRSM'],
        ['queue', 'QUEU'],
        ['rule', 'RULE'],
      ].map(([type, id]) => ({
        path: `reports/2026-12-16-logic-${type}-0001.html`,
        type,
        id: `DP·${id}·0001`,
        date: '2026-12-16',
        headline: `${type} 0001`,
        json: null,
      }));
      const lite = parseFeedLite({ items: [good, ...cards] });
      expect(lite.items).toEqual([good]);
      expect(lite.lab.map((c) => c.type)).toEqual(['prism', 'queue', 'rule']);
    });
    it('THEN a kept copy (Lab under `lab`) reads back the same', () => {
      const lite = parseFeedLite({ items: [good, redact] });
      expect(parseFeedLite(JSON.parse(JSON.stringify(lite)))).toEqual(lite);
    });
  });

  describe('WHEN the answer is not a card list at all', () => {
    it.each([null, 'x', [], { items: 'none' }, {}])('THEN %p is refused', (x) => {
      expect(() => parseFeedLite(x)).toThrow(BadFeedError);
    });
  });
});

describe('GIVEN a last good copy of the list on the phone', () => {
  const wrap = () => {
    const client = testQueryClient();
    return function Wrapper({ children }: { children: ReactNode }) {
      return <QueryProvider client={client}>{children}</QueryProvider>;
    };
  };

  describe('WHEN the site sends something that isn’t a list', () => {
    it('THEN the good copy is still shown and still kept', async () => {
      const s = store();
      const kept = JSON.stringify({ built: 'b', today: '2026-10-23', count: 1, items: [good] });
      s.setItem(LAST_FEED_KEY, kept);
      const site = mockSite({ 'feed-lite.json': { error: 'oops' } });
      const { result } = await renderHook(() => useFeedLite(s), { wrapper: wrap() });
      await waitFor(() => expect(site).toHaveBeenCalled());
      await waitFor(() => expect(result.current.isFetching).toBe(false));
      expect(result.current.data?.items).toEqual([good]);
      expect(s.getItem(LAST_FEED_KEY)).toBe(kept);
    });
  });

  describe('WHEN the site sends a list with bad cards', () => {
    it('THEN only the good cards are shown and kept', async () => {
      const s = store();
      mockSite({
        'feed-lite.json': { built: 'c', today: '2026-10-24', count: 3, items: [good, ...JUNK] },
      });
      const { result } = await renderHook(() => useFeedLite(s), { wrapper: wrap() });
      await waitFor(() => expect(result.current.data?.built).toBe('c'));
      expect(result.current.data?.items).toEqual([good]);
      expect(JSON.parse(s.getItem(LAST_FEED_KEY)!).items).toEqual([good]);
      await act(async () => undefined);
    });
  });

  describe('WHEN the kept copy itself is malformed (an older app kept it)', () => {
    it('THEN its bad cards are dropped before it is shown', async () => {
      const s = store();
      s.setItem(LAST_FEED_KEY, JSON.stringify({ items: [good, ...JUNK] }));
      mockSite({ 'feed-lite.json': new TypeError('Network request failed') });
      const { result } = await renderHook(() => useFeedLite(s), { wrapper: wrap() });
      expect(result.current.data?.items).toEqual([good]);
      await act(async () => undefined);
    });
  });
});
