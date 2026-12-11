/**
 * #308: when the site's nightly build runs after the app has opened, today's cards
 * (standfirsts) and the Lab panel fill in without a restart.
 */
import { dayBefore, londonDay } from '@noodle/core';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';

import { LAST_FEED_KEY } from '@/shared/feed';
import { appStorage } from '@/shared/storage';
import { mockSite, renderWithProviders } from '@/shared/testing';

import { TodayScreen } from '../components/TodayScreen/TodayScreen';
import { LAST_TODAY_KEY } from '../hooks/useToday';
import { todayList, yesterdaysList } from './fixtures';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.setTimeout(30_000);

const today = londonDay();
const yesterday = dayBefore(today);
const MIN = 60_000;

/** Yesterday's Mini and Tilt: what feed-lite holds before the build. */
const before = [
  {
    path: `reports/${yesterday}-crossword-mini-0104.html`,
    type: 'mini',
    id: 'DP·MINI·0104',
    date: yesterday,
    headline: 'Mini 104',
    standfirst: 'Yesterday’s Mini',
  },
  {
    path: `reports/${yesterday}-logic-tilt-0024.html`,
    type: 'tilt',
    id: 'DP·TILT·0024',
    date: yesterday,
    headline: 'Tilt 24',
    standfirst: 'Yesterday’s Tilt',
  },
];

/** After the build: today's eight cards and two Lab trials as well. */
const after = [
  ...todayList().items.map((it) => ({
    path: it.path,
    type: it.type,
    id: it.id,
    date: today,
    headline: it.name,
    standfirst: `${it.name} line`,
  })),
  ...before,
  {
    path: `reports/${today}-logic-tilt-0025.html`,
    type: 'tilt',
    id: 'DP·TILT·0025',
    date: today,
    headline: 'Tilt 25',
    standfirst: 'Today’s Tilt',
  },
  {
    path: `reports/${today}-word-tumbler-0036.html`,
    type: 'tumbler',
    id: 'DP·TUMB·0036',
    date: today,
    headline: 'Tumbler 36',
    standfirst: 'Today’s Tumbler',
  },
];

const feed = (items: object[]) => ({ built: 'b', today, count: items.length, items });

/**
 * The site before and after its build. `cardsLag`: feed-lite.json still serves the old
 * cards after puzzles-today.json has moved on (a cache behind the build).
 */
function site({ cardsLag = false } = {}) {
  const s = { built: false };
  const fn = mockSite({
    'puzzles-today.json': () => (s.built ? todayList() : yesterdaysList()),
    'feed-lite.json': () => feed(s.built && !cardsLag ? after : before),
  });
  const feedFetches = () => fn.mock.calls.filter(([u]) => String(u).endsWith('feed-lite.json'));
  return { s, fn, feedFetches };
}

/** Runs the clock on, letting React Query's waits and fetches finish inside act. */
async function run(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(() => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
  jest.clearAllMocks();
});

afterEach(async () => {
  jest.useRealTimers();
  await act(async () => {
    await new Promise((r) => setTimeout(r, 50));
  });
});

describe('GIVEN the app open with yesterday’s lists (the build hasn’t run)', () => {
  beforeEach(() => jest.useFakeTimers());

  describe('WHEN today’s puzzles-today.json arrives on the one-minute retry', () => {
    it('THEN today’s cards show their standfirsts without a remount', async () => {
      const { s, feedFetches } = site();
      await renderWithProviders(<TodayScreen />);
      await waitFor(() => expect(screen.getByTestId('today-nearly')).toBeOnTheScreen());
      await run(1_000);
      expect(feedFetches()).toHaveLength(1);

      s.built = true;
      await run(MIN);
      await waitFor(() => expect(screen.getByText('Mini 105 line')).toBeOnTheScreen());
      for (const it of todayList().items)
        expect(screen.getByTestId(`today-${it.type}-detail`)).toHaveTextContent(`${it.name} line`);
      expect(screen.queryByTestId('today-nearly')).toBeNull();
      expect(feedFetches()).toHaveLength(2);
    });

    it('THEN the Lab panel shows today’s trials, not yesterday’s', async () => {
      const { s } = site();
      await renderWithProviders(<TodayScreen />);
      await waitFor(() => expect(screen.getByTestId('today-nearly')).toBeOnTheScreen());
      await run(1_000);

      s.built = true;
      await run(MIN);
      await waitFor(() => expect(screen.getByText('Today’s Tilt')).toBeOnTheScreen());
      const panel = screen.getByTestId('lab-panel');
      expect(within(panel).getByTestId('lab-row-tumbler')).toBeOnTheScreen();
      expect(within(panel).getByText('Today’s Tumbler')).toBeOnTheScreen();
      expect(within(panel).queryByText('Yesterday’s Tilt')).toBeNull();
    });
  });

  describe('WHEN feed-lite still lacks today’s cards after the list arrives', () => {
    it('THEN it is asked once more, the names show, and no refetch loop starts', async () => {
      const { s, feedFetches } = site({ cardsLag: true });
      await renderWithProviders(<TodayScreen />);
      await waitFor(() => expect(screen.getByTestId('today-nearly')).toBeOnTheScreen());
      await run(1_000);

      s.built = true;
      await run(MIN);
      await waitFor(() => expect(screen.getByTestId('today-reckon')).toBeOnTheScreen());
      await run(1_000);
      expect(feedFetches()).toHaveLength(2);
      expect(screen.getByRole('button', { name: 'Mini 105, Today' })).toBeOnTheScreen();
      expect(screen.queryByText('Mini 105 line')).toBeNull();

      // Twenty minutes on (inside feed-lite's half hour): still the one extra fetch.
      await run(20 * MIN);
      expect(feedFetches()).toHaveLength(2);
    });
  });
});

describe('GIVEN the app open before the build, real clock', () => {
  describe('WHEN the player taps Try again after the build', () => {
    it('THEN the cards fill in at once', async () => {
      const { s, feedFetches } = site();
      await renderWithProviders(<TodayScreen />);
      await waitFor(() => expect(screen.getByTestId('today-nearly')).toBeOnTheScreen());
      await waitFor(() => expect(feedFetches()).toHaveLength(1));

      s.built = true;
      await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
      await waitFor(() => expect(screen.getByText('Doku 103 line')).toBeOnTheScreen());
      expect(feedFetches()).toHaveLength(2);
    });
  });
});

describe('GIVEN the build has run before the app opens', () => {
  describe('WHEN Today opens with an old kept card list', () => {
    it('THEN feed-lite is fetched once, not twice, and the cards show', async () => {
      appStorage.setItem(LAST_FEED_KEY, JSON.stringify(feed(before)));
      const { s, feedFetches } = site();
      s.built = true;
      await renderWithProviders(<TodayScreen />);
      await waitFor(() => expect(screen.getByText('Path 98 line')).toBeOnTheScreen());
      await act(async () => {
        await new Promise((r) => setTimeout(r, 200));
      });
      expect(feedFetches()).toHaveLength(1);
    });
  });

  describe('WHEN today’s list was kept earlier today and the cards were not', () => {
    it('THEN the fetch already on its way is waited for, not doubled', async () => {
      appStorage.setItem(LAST_TODAY_KEY, JSON.stringify(todayList()));
      appStorage.setItem(LAST_FEED_KEY, JSON.stringify(feed(before)));
      const { s, feedFetches } = site();
      s.built = true;
      await renderWithProviders(<TodayScreen />);
      expect(screen.getByTestId('today-mini')).toBeOnTheScreen();
      await waitFor(() => expect(screen.getByText('Link 77 line')).toBeOnTheScreen());
      await act(async () => {
        await new Promise((r) => setTimeout(r, 200));
      });
      expect(feedFetches()).toHaveLength(1);
    });
  });
});
