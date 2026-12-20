import { act, fireEvent, screen } from '@testing-library/react-native';

import { onFinish, type PuzzleFinish } from '@/shared/results';
import { appStorage } from '@/shared/storage';
import { mockSite, renderWithProviders } from '@/shared/testing';

import { QUEUE_LINE, QueueScreen } from '../components/QueueScreen';
import { gate, SAVE_KEY } from '../model';
import { file1, queue1 } from './fixtures';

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

describe('GIVEN a Queue not yet played', () => {
  it('WHEN played wrong, then sorted THEN it counts the wrong check and finishes on the Lab sheet', async () => {
    await renderWithProviders(<QueueScreen file={file1} />);
    expect(screen.getByText(QUEUE_LINE)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByText('Queue 1')).toBeOnTheScreen();
    await tap('queue-clue-0');
    await tap('queue-check');
    expect(screen.getByTestId('queue-msg')).toHaveTextContent(
      'Not quite: at least one clue isn’t met yet.',
    );
    const saved = JSON.parse(appStorage.getItem(SAVE_KEY)!) as {
      rounds: Record<string, { m: number; k: number[] }>;
    };
    expect(saved.rounds['DP·QUEU·0001']).toMatchObject({ m: 1, k: [0] });
    // sort it a swap at a time, as a player would
    const ans = gate(queue1).answer!;
    const order = queue1.start.slice();
    for (let i = 0; i < order.length; i++) {
      if (order[i] === ans[i]) continue;
      const j = order.indexOf(ans[i]!);
      await tap(`queue-slot-${i}`);
      expect(screen.getByTestId('queue-msg')).toHaveTextContent('Now tap who they swap with.');
      await tap(`queue-slot-${j}`);
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    await tap('queue-check');
    expect(await screen.findByTestId('lab-finish')).toBeOnTheScreen();
    expect(screen.getByText('Sorted')).toBeOnTheScreen();
    expect(finishes).toHaveLength(1);
    expect(finishes[0]!.detail).toMatchObject({ type: 'logic-queue', checks: 2 });
  });
});

describe('GIVEN a Queue already sorted', () => {
  it('THEN it opens on its finish, with no second finish announced', async () => {
    appStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ v: 1, done: { 'DP·QUEU·0001': { t: '1:05', s: 65, m: 0 } } }),
    );
    await renderWithProviders(<QueueScreen file={file1} />);
    expect(screen.getByTestId('lab-finish')).toBeOnTheScreen();
    expect(screen.getByText('1:05')).toBeOnTheScreen();
    expect(finishes).toHaveLength(0);
  });
});
