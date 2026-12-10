/* The year card's Share is counted as stats.html counts it (review of 10 Dec 2026). */
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Share } from 'react-native';

import { appStorage } from '@/shared/storage';
import { mockSite, renderWithProviders } from '@/shared/testing';
import { appRecorder } from '@/shared/track';

import { StatsScreen } from '../components/StatsScreen/StatsScreen';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));

beforeEach(() => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
  mockSite({ 'feed-lite.json': { built: '', today: '2026-12-03', count: 0, items: [] } });
});

describe('GIVEN December with ten results this year', () => {
  beforeAll(() =>
    jest.useFakeTimers({ now: new Date('2026-12-03T12:00:00Z'), advanceTimers: true }),
  );
  afterAll(() => jest.useRealTimers());
  it('WHEN the year card’s Share is tapped THEN share_click {type: year} is recorded on stats.html, and nothing else', async () => {
    const done: Record<string, unknown> = {};
    for (let i = 1; i <= 10; i++)
      done[`DP·MINI·90${i}`] = { s: 50 + i, d: `2026-11-${String(i).padStart(2, '0')}` };
    appStorage.setItem('digi-mini-v1', JSON.stringify({ v: 1, done }));
    const record = jest.spyOn(appRecorder, 'event').mockImplementation(() => undefined);
    jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await renderWithProviders(<StatsScreen />);
    await fireEvent.press(screen.getByTestId('stats-share'));
    await act(async () => undefined);
    expect(record.mock.calls.filter(([ev]) => ev.startsWith('share_'))).toEqual([
      ['share_click', { type: 'year' }, 'stats.html'],
    ]);
    record.mockRestore();
  });
});
