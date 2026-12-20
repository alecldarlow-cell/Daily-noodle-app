import { fireEvent, render, screen } from '@testing-library/react-native';
import { Share } from 'react-native';

import { appStorage, isDisposableKey } from '@/shared/storage';

import { nemesisName, yearSlides } from '../slides';
import { YEAR_BANNER_KEY } from '../useYear';
import { YearBanner } from '../YearBanner';
import { YearStory } from '../YearStory';

const DEC = '2026-12-14';
const pid = (t: string, n: number) => `DP·${t.toUpperCase()}·${String(n).padStart(4, '0')}`;
const put = (key: string, done: Record<string, unknown>) =>
  appStorage.setItem(key, JSON.stringify({ v: 1, done }));

/** Twelve Minis on 2 to 13 Nov, a slow Tally, a lost Sweep and a Link with two mistakes. */
function seed(minis = 12, extras = true) {
  const mini: Record<string, unknown> = {};
  for (let i = 1; i <= minis; i++)
    mini[pid('mini', i)] = { s: 50 + i, d: `2026-11-${String(i + 1).padStart(2, '0')}` };
  put('digi-mini-v1', mini);
  if (!extras) return;
  put('digi-tally-v1', { [pid('tally', 31)]: { s: 402, d: '2026-12-01' } });
  put('digi-sweep-v1', { 'DP·SWEEP·2026-11-03': { o: 'lose', s: 12, d: '2026-11-03' } });
  put('digi-link-v1', { [pid('link', 1)]: { o: 'win', t: '0:52', m: 2, d: '2026-10-05' } });
}
const card = () =>
  screen
    .getAllByTestId(/^year-card-/)
    .map((c) => String(c.props.testID).replace('year-card-', ''))[0];
const tapStage = (pageX: number) =>
  fireEvent.press(screen.getByTestId('year-stage'), { nativeEvent: { pageX } });

beforeEach(() => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
  appStorage.removeItem(YEAR_BANNER_KEY);
  jest.restoreAllMocks();
});

describe('GIVEN December and a year of results', () => {
  beforeEach(() => seed());

  describe('WHEN the story opens', () => {
    it('THEN its cards run in order, each reached by Next, and the last has Share and Done', async () => {
      const onClose = jest.fn();
      await render(<YearStory onClose={onClose} today={DEC} />);
      const seen = [card()];
      while (screen.queryByTestId('year-next')) {
        // Every card carries the noodle mark, so a screenshot of any one is branded.
        expect(screen.getByTestId('year-logo')).toBeOnTheScreen();
        await fireEvent.press(screen.getByTestId('year-next'));
        seen.push(card());
      }
      expect(seen).toEqual([
        'intro',
        'finished',
        'run',
        'favourite',
        'weekday',
        'month',
        'bests',
        'nemesis',
        'share',
      ]);
      expect(screen.getByText('9 of 9')).toBeOnTheScreen();
      expect(screen.getByTestId('year-share')).toBeOnTheScreen();
      await fireEvent.press(screen.getByTestId('year-done'));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('THEN a tap on the right goes on, a tap on the left third goes back, and Previous is off on the first', async () => {
      await render(<YearStory onClose={jest.fn()} today={DEC} />);
      expect(screen.getByTestId('year-prev')).toBeDisabled();
      await tapStage(600);
      expect(card()).toBe('finished');
      expect(screen.getByText('15')).toBeOnTheScreen();
      expect(screen.getByText('14')).toBeOnTheScreen();
      await tapStage(10);
      expect(card()).toBe('intro');
      await tapStage(10);
      expect(card()).toBe('intro');
    });

    it('THEN the nemesis card names the longest solve and the bumps', async () => {
      await render(<YearStory onClose={jest.fn()} today={DEC} />);
      for (let i = 0; i < 7; i++) await fireEvent.press(screen.getByTestId('year-next'));
      expect(card()).toBe('nemesis');
      expect(screen.getByText('Tally 31')).toBeOnTheScreen();
      expect(screen.getByText('1 December')).toBeOnTheScreen();
      expect(screen.getByText('6:42')).toBeOnTheScreen();
      expect(screen.getByTestId('year-bumps')).toHaveTextContent(/1time blown up in Sweep/);
      expect(screen.getByTestId('year-bumps')).toHaveTextContent(/2wrong guesses in Link/);
    });

    it('THEN the weekday and month cards draw a bar for each day and month', async () => {
      await render(<YearStory onClose={jest.fn()} today={DEC} />);
      for (let i = 0; i < 4; i++) await fireEvent.press(screen.getByTestId('year-next'));
      expect(card()).toBe('weekday');
      // Mon 2 Nov + Mon 9 Nov + the Link on Mon 5 Oct = 3; Tuesdays: 2 Minis, the Sweep, the Tally = 4.
      expect(screen.getByText('Tuesday')).toBeOnTheScreen();
      expect(screen.getByTestId('year-bars').props.accessibilityLabel).toBe(
        'Puzzles by weekday, Monday to Sunday: 3, 4, 2, 2, 2, 1, 1',
      );
      await fireEvent.press(screen.getByTestId('year-next'));
      expect(screen.getByText('November')).toBeOnTheScreen();
      expect(screen.getByTestId('year-bars').props.accessibilityLabel).toBe(
        'Puzzles by month, January to December: 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 13, 1',
      );
    });

    it('THEN Share sends the one line, with no link, and X closes', async () => {
      const spy = jest
        .spyOn(Share, 'share')
        .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
      const onClose = jest.fn();
      await render(<YearStory onClose={onClose} today={DEC} />);
      for (let i = 0; i < 8; i++) await fireEvent.press(screen.getByTestId('year-next'));
      await fireEvent.press(screen.getByTestId('year-share'));
      const sent = (spy.mock.calls[0]?.[0] as { message: string }).message;
      expect(sent).toBe('🍜 My 2026 in Noodle — 15 puzzles · 14 days · 🔥12 best run · Mini most');
      expect(sent).not.toMatch(/https?:|\.co\.uk/);
      await fireEvent.press(screen.getByTestId('year-close'));
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('WHEN the Leagues banner shows', () => {
    it('THEN it opens the story, and its X hides it for the year and keeps it hidden', async () => {
      const onOpen = jest.fn();
      const view = await render(<YearBanner onOpen={onOpen} today={DEC} />);
      await fireEvent.press(screen.getByRole('button', { name: 'Your 2026 in Noodle' }));
      expect(onOpen).toHaveBeenCalledTimes(1);
      await fireEvent.press(screen.getByRole('button', { name: 'Hide Your 2026 in Noodle' }));
      expect(screen.queryByTestId('year-banner')).toBeNull();
      expect(appStorage.getItem(YEAR_BANNER_KEY)).toBe('2026');
      await view.unmount();
      await render(<YearBanner onOpen={onOpen} today="2026-12-20" />);
      expect(screen.queryByTestId('year-banner')).toBeNull();
      // Next December's banner is a new one.
      expect(isDisposableKey(YEAR_BANNER_KEY)).toBe(true);
    });
  });
});

describe('GIVEN a year with little to say', () => {
  it('THEN cards with nothing on them are left out', () => {
    const base = {
      year: 2026,
      finished: 10,
      days: 1,
      longest: 1,
      favourite: { type: 'borders' as const, label: 'Borders', n: 10 },
      busiest: '2026-11',
      bests: [],
      months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 10, 0],
      weekday: { day: 0, n: 10, counts: [10, 0, 0, 0, 0, 0, 0] },
      nemesis: null,
      booms: 0,
      slips: 0,
    };
    expect(yearSlides(base).map((x) => x.kind)).toEqual([
      'intro',
      'finished',
      'favourite',
      'weekday',
      'month',
      'share',
    ]);
    expect(yearSlides({ ...base, booms: 2 }).map((x) => x.kind)).toContain('nemesis');
  });

  it('THEN bumps stand alone when there is no timed solve', async () => {
    const b: Record<string, unknown> = {};
    for (let i = 1; i <= 10; i++) b[pid('borders', i)] = { p: 500, c: 5, d: '2026-11-02' };
    put('digi-borders-v1', b);
    put('digi-sweep-v1', { 'DP·SWEEP·2026-11-03': { o: 'lose', s: 12, d: '2026-11-03' } });
    await render(<YearStory onClose={jest.fn()} today={DEC} />);
    while (card() !== 'nemesis') await fireEvent.press(screen.getByTestId('year-next'));
    expect(screen.queryByText('Your nemesis')).toBeNull();
    expect(screen.getByRole('header', { name: 'Bumps along the way' })).toBeOnTheScreen();
  });

  it('THEN a Sweep nemesis has no number (its id ends in a date)', () => {
    expect(
      nemesisName({
        type: 'sweep',
        label: 'Sweep',
        id: 'DP·SWEEP·2026-11-03',
        secs: 90,
        day: '2026-11-03',
      }),
    ).toBe('Sweep');
    expect(
      nemesisName({ type: 'mini', label: 'Mini', id: 'DP·MINI·0105', secs: 90, day: '2026-11-03' }),
    ).toBe('Mini 105');
  });
});

describe('GIVEN too few results, or a day outside 1 Dec to 31 Jan', () => {
  it('THEN there is no banner, and the story says when it appears', async () => {
    seed(5, false);
    const onClose = jest.fn();
    const a = await render(<YearBanner onOpen={jest.fn()} today={DEC} />);
    expect(screen.queryByTestId('year-banner')).toBeNull();
    await a.unmount();
    seed(12);
    const b = await render(<YearBanner onOpen={jest.fn()} today="2026-11-30" />);
    expect(screen.queryByTestId('year-banner')).toBeNull();
    await b.unmount();
    const c = await render(<YearBanner onOpen={jest.fn()} today="2027-01-31" />);
    expect(screen.getByRole('button', { name: 'Your 2026 in Noodle' })).toBeOnTheScreen();
    await c.unmount();
    await render(<YearStory onClose={onClose} today="2027-02-01" />);
    expect(screen.getByTestId('year-none')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('year-none-close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
