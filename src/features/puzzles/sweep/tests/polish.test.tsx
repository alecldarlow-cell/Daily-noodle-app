import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { AppState, StyleSheet, type AppStateStatus } from 'react-native';

import { appStorage } from '@/shared/storage';
import { heldStyle, mockSite, renderWithProviders } from '@/shared/testing';
import { PRESSED, SECONDARY_H, STRIP_H } from '@/shared/ui';

import { SweepScreen } from '../components/SweepScreen';
import { file94 } from './fixtures';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  // players count Android's Back only while on show (usePlayerExit)
  useIsFocused: () => true,
}));
jest.setTimeout(30_000);

const START = 22;
const play = () => fireEvent.press(screen.getByRole('button', { name: 'Play' }));

let appState: ((s: AppStateStatus) => void)[] = [];
const setAppState = (s: AppStateStatus) => appState.forEach((fn) => fn(s));

beforeEach(() => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
  mockSite({});
  appState = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_e, fn) => {
    appState.push(fn as (s: AppStateStatus) => void);
    return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
  });
});
afterEach(async () => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30));
  });
});

describe('GIVEN a Sweep on the board', () => {
  describe('WHEN Dig and Flag are held', () => {
    it('THEN each shows the pressed look', async () => {
      await renderWithProviders(<SweepScreen file={file94} />);
      await play();
      for (const id of ['sweep-mode-dig', 'sweep-mode-flag'])
        expect(await heldStyle(screen.getByTestId(id))).toMatchObject(PRESSED);
    });
  });

  describe('WHEN the app goes to the background mid-round', () => {
    it('THEN the clock stops while away and picks up on return', async () => {
      jest.useFakeTimers();
      await renderWithProviders(<SweepScreen file={file94} />);
      await play();
      await fireEvent.press(screen.getByTestId(`sq-${START}`));
      await act(async () => {
        jest.advanceTimersByTime(4000);
      });
      await act(async () => setAppState('background'));
      await act(async () => {
        jest.advanceTimersByTime(45_000);
      });
      await act(async () => setAppState('active'));
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
      expect(screen.getByTestId('puzzle-clock')).toHaveTextContent('0:05');
    });
  });

  describe('WHEN the board’s slot is short', () => {
    it('THEN the board fits the room it has', async () => {
      await renderWithProviders(<SweepScreen file={file94} />);
      await play();
      await fireEvent(screen.getByTestId('board-slot'), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 366, height: 226 } },
      });
      expect(StyleSheet.flatten(screen.getByTestId('sweep-board').props.style)).toMatchObject({
        width: 226,
        height: 226,
      });
    });
  });
});

describe('GIVEN a Sweep in play, in the shared control strip (#243)', () => {
  it('THEN Dig, Flag (at 44) and the message fill the whole strip, with no action row', async () => {
    await renderWithProviders(<SweepScreen file={file94} />);
    await play();
    expect(StyleSheet.flatten(screen.getByTestId('sweep-strip').props.style).minHeight).toBe(
      STRIP_H,
    );
    const controls = within(screen.getByTestId('sweep-strip-controls'));
    for (const id of ['sweep-mode-dig', 'sweep-mode-flag']) {
      expect(StyleSheet.flatten(controls.getByTestId(id).props.style).minHeight).toBe(SECONDARY_H);
    }
    expect(controls.getByTestId('sweep-msg')).toBeOnTheScreen();
    expect(screen.queryByTestId('sweep-strip-action')).toBeNull();
  });
});
