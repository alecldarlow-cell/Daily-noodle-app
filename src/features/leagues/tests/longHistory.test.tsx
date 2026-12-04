/**
 * #176: the Board's full history copy for a long history. board_backfill ignores a call
 * with more than 1,500 rows (toolchain/sql/2026-10-18-leaderboards.sql), so the copy goes
 * in pages (`backfillCalls`, 5 Nov 2026) and is recorded as sent only once every page has
 * gone through. The stand-in server below takes a call the way the SQL does.
 */
import { backfillPlan, type BackfillRow, type FeedPath } from '@noodle/core';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { appStorage } from '@/shared/storage';
import { testQueryClient } from '@/shared/testing';

import * as api from '../api/board';
import { runBackfill, useBackfill } from '../hooks/useResults';
import { board, clearStore, FAMILY, PID, setBoard } from './helpers';

jest.mock('../api/board');
const m = jest.mocked(api);

/** board_backfill's limit on saved rows per call, as the SQL has it. */
const SERVER_CAP = 1500;
/** About six months of all nine dailies: past the cap in one call. */
const DAYS = 190;

/** Each daily's save (in the order the copy reads them), its page's type, and a finished record. */
const TYPES = [
  { key: 'digi-mini-v1', tv: 'crossword-mini', rec: { s: 80 } },
  { key: 'digi-doku-v1', tv: 'logic-doku', rec: { s: 95 } },
  { key: 'digi-path-v1', tv: 'logic-path', rec: { t: '1:05' } },
  { key: 'digi-link-v1', tv: 'word-link', rec: { o: 'win', t: '0:50', m: 1 } },
  { key: 'digi-sweep-v1', tv: 'logic-sweep', rec: { o: 'win', s: 40 } },
  { key: 'digi-tangle-v1', tv: 'word-tangle', rec: { s: 42 } },
  { key: 'digi-borders-v1', tv: 'geo-borders', rec: { p: 6, secs: 31 } },
  { key: 'digi-reckon-v1', tv: 'quiz-reckon', rec: { p: 7, secs: 22 } },
  { key: 'digi-tally-v1', tv: 'logic-tally', rec: { s: 51 } },
];

const dayOf = (i: number) => new Date(Date.UTC(2026, 4, 1) + i * 864e5).toISOString().slice(0, 10);
const num = (i: number) => String(i + 1).padStart(4, '0');

/** Saves every daily for DAYS days, and returns the feed that lists their pages. */
function longHistory(): FeedPath[] {
  const feed: FeedPath[] = [];
  for (const T of TYPES) {
    const done: Record<string, unknown> = {};
    for (let i = 0; i < DAYS; i++) {
      done[`DP·${T.tv.toUpperCase()}·${num(i)}`] = T.rec;
      feed.push({ path: `reports/${dayOf(i)}-${T.tv}-${num(i)}.html`, kind: 'puzzle' });
    }
    appStorage.setItem(T.key, JSON.stringify({ v: 1, done }));
  }
  return feed;
}

/** What the database took: board_backfill's rows, all or none, by its cap. */
let landed: string[] = [];
function serverAsTheSql() {
  m.boardBackfill.mockImplementation(async (_pid, _aid, rows: BackfillRow[]) => {
    if (rows.length > SERVER_CAP) return 0;
    landed.push(...rows.map((r) => r.path));
    return rows.length;
  });
}

/** The test client, with no mutation clean-up timer left running once a test ends. */
function quietClient() {
  const c = testQueryClient();
  const d = c.getDefaultOptions();
  c.setDefaultOptions({ ...d, mutations: { ...d.mutations, gcTime: Infinity } });
  return c;
}
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={quietClient()}>{children}</QueryClientProvider>
);

beforeEach(() => {
  clearStore();
  jest.clearAllMocks();
  landed = [];
});

describe('GIVEN a league player of all nine with about six months of finished puzzles', () => {
  const ROWS = TYPES.length * DAYS;

  it('THEN the history is longer than board_backfill takes in one call', () => {
    expect(ROWS).toBeGreaterThan(SERVER_CAP);
  });

  describe('WHEN the Board copies the history in', () => {
    it('THEN every call is within the limit, every result lands once, and the fill counts them all', async () => {
      setBoard({ pid: PID, leagues: [FAMILY], cur: FAMILY.code, fill: { n: 0, aids: [] } });
      const feed = longHistory();
      serverAsTheSql();

      const { result } = await renderHook(() => useBackfill(true, feed, PID), { wrapper });
      await waitFor(() => expect(board().fill).toEqual({ n: ROWS, aids: [] }));
      await waitFor(() => expect(result.current.filling).toBe(false));

      const sizes = m.boardBackfill.mock.calls.map((c) => c[2].length);
      expect(sizes.length).toBeGreaterThan(1);
      expect(Math.max(...sizes)).toBeLessThanOrEqual(SERVER_CAP);
      expect(landed).toHaveLength(ROWS);
      expect(new Set(landed).size).toBe(ROWS);
      expect(landed).toEqual(feed.map((f) => f.path));
      expect(m.boardBackfill.mock.calls.every((c) => c[0] === PID)).toBe(true);
    });

    it('THEN the next open has nothing more to copy', async () => {
      setBoard({ pid: PID, leagues: [FAMILY], cur: FAMILY.code, fill: { n: 0, aids: [] } });
      const feed = longHistory();
      serverAsTheSql();
      const { result } = await renderHook(() => useBackfill(true, feed, PID), { wrapper });
      await waitFor(() => expect(result.current.filling).toBe(false));
      await waitFor(() => expect(board().fill?.n).toBe(ROWS));
      expect(backfillPlan(appStorage, feed)).toBeNull();
    });
  });

  describe('WHEN a tracker id is also unread', () => {
    it('THEN the id goes with the first page only, and the rest follow without it', async () => {
      setBoard({ pid: PID, leagues: [FAMILY], cur: FAMILY.code, fill: { n: 0, aids: [] } });
      const aid = '00000000-0000-4000-8000-0000000000a1';
      appStorage.setItem('digi.aid', aid);
      const feed = longHistory();
      serverAsTheSql();

      const plan = backfillPlan(appStorage, feed)!;
      await expect(runBackfill(plan)).resolves.toBe(ROWS);

      const aids = m.boardBackfill.mock.calls.map((c) => c[1]);
      expect(aids[0]).toBe(aid);
      expect(aids.slice(1).every((a) => a === null)).toBe(true);
      expect(landed).toHaveLength(ROWS);
      expect(board().fill).toEqual({ n: ROWS, aids: [aid] });
    });
  });

  describe('WHEN a later page fails (signal lost part-way)', () => {
    it('THEN nothing is recorded as sent, and the whole history is still due next time', async () => {
      setBoard({ pid: PID, leagues: [FAMILY], cur: FAMILY.code, fill: { n: 0, aids: [] } });
      const feed = longHistory();
      serverAsTheSql();
      m.boardBackfill
        .mockImplementationOnce(async (_p, _a, rows: BackfillRow[]) => rows.length)
        .mockRejectedValueOnce(new Error('no signal'));

      const plan = backfillPlan(appStorage, feed)!;
      await expect(runBackfill(plan)).rejects.toThrow('no signal');

      expect(board().fill).toEqual({ n: 0, aids: [] });
      const again = backfillPlan(appStorage, feed);
      expect(again?.rows).toHaveLength(ROWS);
    });
  });
});
