import { act, screen, waitFor } from '@testing-library/react-native';

import { mockSite, renderWithProviders } from '@/shared/testing';
import { appStorage } from '@/shared/storage';

import { TodayScreen } from '../components/TodayScreen/TodayScreen';
import { todayList } from './fixtures';

// Christmas Day hats (Alec, 21 Dec 2026; site SITE.md › Christmas Day hats). The London day
// is pinned here; the list itself keeps the real day, so Today still shows it.
let mockDay = '2026-12-25';
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/shared/time', () => ({
  ...jest.requireActual('@/shared/time'),
  useLondonDay: () => mockDay,
}));

beforeEach(() => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
  mockSite({ 'puzzles-today.json': todayList() });
});
afterEach(async () => {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 50));
  });
});

describe('GIVEN it is 25 December in London', () => {
  beforeEach(() => {
    mockDay = '2026-12-25';
  });
  it('WHEN Today opens THEN the noodle mark and every daily card wear a Santa hat', async () => {
    await renderWithProviders(<TodayScreen />);
    await waitFor(() => expect(screen.getByTestId('today-reckon')).toBeOnTheScreen());
    expect(screen.getByTestId('masthead-hat')).toBeOnTheScreen();
    for (const type of ['mini', 'doku', 'sweep', 'path', 'link', 'tangle', 'borders', 'reckon'])
      expect(screen.getByTestId(`today-${type}-hat`)).toBeOnTheScreen();
  });
});

describe.each(['2026-12-24', '2026-12-26', '2027-01-01'])('GIVEN it is %s in London', (day) => {
  beforeEach(() => {
    mockDay = day;
  });
  it('WHEN Today opens THEN there are no hats', async () => {
    await renderWithProviders(<TodayScreen />);
    await waitFor(() => expect(screen.getByTestId('today-reckon')).toBeOnTheScreen());
    expect(screen.queryByTestId('masthead-hat')).toBeNull();
    expect(screen.queryByTestId('today-mini-hat')).toBeNull();
  });
});
