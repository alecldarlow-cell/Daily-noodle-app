/* The year story's Share is counted as the website's dn-year.js counts it (#309, 20 Dec 2026):
   share_click {type: 'year'}, no share_done, on the page its year_open used. */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Share } from 'react-native';

import YearRoute from '@/app/year';
import { appStorage } from '@/shared/storage';
import { appRecorder } from '@/shared/track';

import { YearStory } from '../YearStory';

const mockParams: { from?: string } = {};
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => mockParams,
}));

const DEC = '2026-12-14';
function seed() {
  const done: Record<string, unknown> = {};
  for (let i = 1; i <= 12; i++)
    done[`DP·MINI·${String(i).padStart(4, '0')}`] = {
      s: 50 + i,
      d: `2026-11-${String(i + 1).padStart(2, '0')}`,
    };
  appStorage.setItem('digi-mini-v1', JSON.stringify({ v: 1, done }));
}
async function shareFromLastCard() {
  for (let i = 0; i < 12 && !screen.queryByTestId('year-share'); i++)
    await fireEvent.press(screen.getByTestId('year-next'));
  await fireEvent.press(screen.getByTestId('year-share'));
  await act(async () => undefined);
}
const recorded = (record: jest.SpyInstance) =>
  record.mock.calls.filter(([ev]) => ev === 'year_open' || String(ev).startsWith('share_'));

let record: jest.SpyInstance;
beforeEach(() => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
  seed();
  record = jest.spyOn(appRecorder, 'event').mockImplementation(() => undefined);
  jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
});
afterEach(() => jest.restoreAllMocks());

describe('GIVEN December and a year of results', () => {
  it('WHEN Share my year is tapped THEN share_click {type: year} is recorded on the given page, with no share_done and no message', async () => {
    await render(<YearStory onClose={jest.fn()} today={DEC} page="account.html" />);
    await shareFromLastCard();
    expect(Share.share).toHaveBeenCalledTimes(1);
    expect(recorded(record)).toEqual([['share_click', { type: 'year' }, 'account.html']]);
    expect(JSON.stringify(record.mock.calls)).not.toMatch(/My 2026 in Noodle/);
  });

  it('WHEN no page is given THEN the tap is recorded on board.html (the Leagues banner)', async () => {
    await render(<YearStory onClose={jest.fn()} today={DEC} />);
    await shareFromLastCard();
    expect(recorded(record)).toEqual([['share_click', { type: 'year' }, 'board.html']]);
  });

  describe('WHEN the story is opened from the year route', () => {
    beforeAll(() => jest.useFakeTimers({ now: new Date(`${DEC}T12:00:00Z`), advanceTimers: true }));
    afterAll(() => jest.useRealTimers());

    it.each([
      ['account', 'account.html'],
      ['leagues', 'board.html'],
      [undefined, 'board.html'],
    ])('from %s THEN year_open and the Share tap are both recorded on %s', async (from, page) => {
      mockParams.from = from;
      await render(<YearRoute />);
      await shareFromLastCard();
      expect(recorded(record)).toEqual([
        ['year_open', { from: from === 'account' ? 'account' : 'leagues' }, page],
        ['share_click', { type: 'year' }, page],
      ]);
    });
  });
});
