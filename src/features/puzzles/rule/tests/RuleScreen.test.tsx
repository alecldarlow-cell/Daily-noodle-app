import { act, fireEvent, screen } from '@testing-library/react-native';

import { onFinish, type PuzzleFinish } from '@/shared/results';
import { appStorage } from '@/shared/storage';
import { mockSite, renderWithProviders } from '@/shared/testing';

import { RULE_LINE, RuleScreen } from '../components/RuleScreen';
import { SAVE_KEY } from '../model';
import { file1 } from './fixtures';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => true) },
  useIsFocused: () => true,
}));
jest.setTimeout(30_000);

const tap = (id: string) => fireEvent.press(screen.getByTestId(id));
let finishes: PuzzleFinish[] = [];
let off = () => {};
beforeEach(() => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
  finishes = [];
  off = onFinish((f) => finishes.push(f));
  mockSite({});
});
afterEach(async () => {
  off();
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30));
  });
});

describe('GIVEN a Rule not yet played', () => {
  it('WHEN tiles are tested, a wrong rule locked in, then the right one THEN it finishes with 5 tests', async () => {
    await renderWithProviders(<RuleScreen file={file1} />);
    expect(screen.getByText(RULE_LINE)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByText('Rule 1')).toBeOnTheScreen();
    await tap('rule-lock');
    expect(screen.getByTestId('rule-msg')).toHaveTextContent('Pick a rule first.');
    for (const i of [0, 1, 2]) await tap(`rule-tile-${i}`);
    expect(screen.getByTestId('rule-tests')).toHaveTextContent('3');
    await tap('rule-x-5');
    await tap('rule-opt-0');
    await tap('rule-lock');
    expect(screen.getByTestId('rule-msg')).toHaveTextContent('Not that one. +2.');
    expect(screen.getByText('wrong guess')).toBeOnTheScreen();
    const kept = JSON.parse(appStorage.getItem(SAVE_KEY)!) as {
      rounds: Record<string, { t: number[]; x: number[]; w: number[] }>;
    };
    expect(kept.rounds['DP·RULE·0001']).toMatchObject({ t: [0, 1, 2], x: [5], w: [0] });
    await tap('rule-opt-3');
    await tap('rule-lock');
    expect(await screen.findByTestId('lab-finish')).toBeOnTheScreen();
    expect(screen.getByText('5 tests')).toBeOnTheScreen();
    expect(finishes).toHaveLength(1);
    expect(finishes[0]!.detail).toMatchObject({ type: 'logic-rule', outcome: 'solved' });
  });
});

describe('GIVEN a Rule already solved', () => {
  it('THEN it opens on its finish with its saved count, and announces nothing', async () => {
    appStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ v: 1, done: { 'DP·RULE·0001': { t: '1:01', s: 61, n: 3, w: 1, sc: 5 } } }),
    );
    await renderWithProviders(<RuleScreen file={file1} />);
    expect(screen.getByTestId('lab-finish')).toBeOnTheScreen();
    expect(screen.getByText('5 tests')).toBeOnTheScreen();
    expect(finishes).toHaveLength(0);
  });
});
