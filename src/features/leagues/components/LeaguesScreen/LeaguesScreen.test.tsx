import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { appStorage } from '@/shared/storage';
import { renderWithProviders } from '@/shared/testing';

import { LeaguesScreen } from './LeaguesScreen';

// WP5: the screen now reads its route parameters and asks the server (mocked) for leagues.
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useLocalSearchParams: () => ({}),
  useNavigation: () => ({ setParams: jest.fn() }),
}));
jest.mock('../../api/board');

describe('GIVEN the Leagues tab', () => {
  describe('WHEN it opens', () => {
    it('THEN it shows its title', async () => {
      await renderWithProviders(<LeaguesScreen />);
      expect(screen.getByRole('header', { name: 'Leagues' })).toBeOnTheScreen();
      expect(screen.getByTestId('leagues-screen')).toBeOnTheScreen();
    });
  });
});

// Your year in Noodle (13 Dec 2026): the banner over Leagues, 1 Dec to 31 Jan, from 10 results.
describe('GIVEN December and ten finished puzzles', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-12-14T12:00:00Z'), advanceTimers: true });
    const done: Record<string, unknown> = {};
    for (let i = 1; i <= 10; i++)
      done[`DP·MINI·00${10 + i}`] = { s: 60, d: `2026-11-${String(i).padStart(2, '0')}` };
    appStorage.setItem('digi-mini-v1', JSON.stringify({ v: 1, done }));
  });
  afterEach(async () => {
    jest.useRealTimers();
    await act(async () => {
      appStorage.setItem('digi-mini-v1', 'null');
      appStorage.removeItem('noodle-year-banner');
    });
  });

  describe('WHEN Leagues opens', () => {
    it('THEN the year banner sits above it and opens the story', async () => {
      await renderWithProviders(<LeaguesScreen />);
      await fireEvent.press(screen.getByRole('button', { name: 'Your 2026 in Noodle' }));
      expect(router.push).toHaveBeenCalledWith('/year?from=leagues');
    });

    it('THEN once hidden it is gone, and Leagues is as before', async () => {
      await renderWithProviders(<LeaguesScreen />);
      await fireEvent.press(screen.getByRole('button', { name: 'Hide Your 2026 in Noodle' }));
      expect(screen.queryByTestId('year-banner')).toBeNull();
      expect(screen.getByRole('header', { name: 'Leagues' })).toBeOnTheScreen();
    });
  });
});

describe('GIVEN no finished puzzles', () => {
  it('THEN Leagues has no year banner', async () => {
    await renderWithProviders(<LeaguesScreen />);
    expect(screen.queryByTestId('year-banner')).toBeNull();
  });
});
