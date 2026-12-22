import { act, fireEvent, screen } from '@testing-library/react-native';

import { onFinish, onVisit, type PuzzleFinish, type PuzzleVisit } from '@/shared/results';
import { appStorage } from '@/shared/storage';
import { mockSite, renderWithProviders } from '@/shared/testing';

import { PRISM_HOW, PRISM_LINE, PrismScreen } from '../components/PrismScreen';
import { SAVE_KEY } from '../model';
import { file1 } from './fixtures';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => true) },
  useIsFocused: () => true,
}));
jest.setTimeout(30_000);

const play = () => fireEvent.press(screen.getByRole('button', { name: 'Play' }));
const tap = (id: string) => fireEvent.press(screen.getByTestId(id));
const place = async (cell: number, o: number) => {
  for (let i = 0; i <= o; i++) await tap(`prism-cell-${cell}`);
};
const save = () => JSON.parse(appStorage.getItem(SAVE_KEY) || 'null') as Record<string, unknown>;

let finishes: PuzzleFinish[] = [];
let visits: PuzzleVisit[] = [];
let offs: (() => void)[] = [];
beforeEach(() => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
  jest.clearAllMocks();
  finishes = [];
  visits = [];
  offs = [onFinish((f) => finishes.push(f)), onVisit((v) => visits.push(v))];
  mockSite({});
});
afterEach(async () => {
  offs.forEach((o) => o());
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30));
  });
});

describe('GIVEN a Prism not yet played', () => {
  it('THEN the Lab start card says the page’s line, and Play shows the box with its arrows', async () => {
    await renderWithProviders(<PrismScreen file={file1} />);
    expect(screen.getByTestId('lab-start')).toBeOnTheScreen();
    expect(screen.getByText(PRISM_LINE)).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('How to play'));
    expect(screen.getByText(PRISM_HOW[0]!)).toBeOnTheScreen();
    await play();
    expect(screen.getByTestId('prism-box')).toBeOnTheScreen();
    expect(screen.getByText('Prism 1')).toBeOnTheScreen();
    expect(screen.getByTestId('prism-port-T0')).toBeOnTheScreen();
    expect(screen.getByTestId('prism-placed')).toHaveTextContent('0/3');
    // first board ever: the teaching boards are open under the box
    expect(screen.getByText('Straight through.')).toBeOnTheScreen();
    expect(visits.map((v) => v.ev)).toEqual(['open', 'start']);
  });

  it('WHEN a beam is shone and a prism placed THEN the beam counts, the arrow becomes a marker and the board is kept', async () => {
    await renderWithProviders(<PrismScreen file={file1} />);
    await play();
    await tap('prism-port-T0');
    expect(screen.getByTestId('prism-beams')).toHaveTextContent('1');
    expect(screen.queryByTestId('prism-port-T0')).toBeNull();
    expect(screen.getByTestId('prism-mark-T0')).toBeOnTheScreen();
    await tap('prism-cell-0');
    expect(screen.getByTestId('prism-placed')).toHaveTextContent('1/3');
    const r = (save().rounds as Record<string, { f: string[]; g: number[][] }>)['DP·PRSM·0001']!;
    expect(r.f).toEqual(['T0']);
    expect(r.g).toEqual([[0, 0]]);
  });

  it('WHEN checked wrong, then right THEN it says how many are right, then the Lab finish with the time and the tracker’s detail', async () => {
    await renderWithProviders(<PrismScreen file={file1} />);
    await play();
    await tap('prism-check');
    expect(screen.getByTestId('prism-msg')).toHaveTextContent('Place 3 prisms first.');
    await place(7, 0);
    await place(19, 0);
    await place(31, 2);
    await tap('prism-check');
    expect(screen.getByTestId('prism-msg')).toHaveTextContent(
      '2 of 3 right. Every beam so far fits, so shine more.',
    );
    expect(screen.getByTestId('prism-beams')).toHaveTextContent('0');
    await tap('prism-cell-7');
    await tap('prism-check');
    expect(await screen.findByTestId('lab-finish')).toBeOnTheScreen();
    expect(screen.getAllByText(/^0:0\d$/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/point/)).toBeNull();
    expect(save().done).toHaveProperty(['DP·PRSM·0001']);
    expect(finishes).toHaveLength(1);
    expect(finishes[0]!.detail).toMatchObject({
      type: 'logic-prism',
      outcome: 'solved',
      checks: 3,
    });
  });

  it('WHEN Reveal is tapped twice THEN the finish says Revealed and no score', async () => {
    await renderWithProviders(<PrismScreen file={file1} />);
    await play();
    await tap('prism-reveal');
    expect(screen.getByText('Tap again')).toBeOnTheScreen();
    await tap('prism-reveal');
    expect(await screen.findByTestId('lab-finish')).toBeOnTheScreen();
    expect(screen.getAllByText('Revealed').length).toBeGreaterThan(0);
    expect(save().done).toHaveProperty(['DP·PRSM·0001', 'r'], 1);
  });
});

describe('GIVEN a Prism already solved', () => {
  it('THEN it opens on its finish, with no second finish announced', async () => {
    appStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        v: 1,
        done: { 'DP·PRSM·0001': { t: '1:05', s: 65, b: 9, w: 0, h: 0, sc: 9 } },
      }),
    );
    await renderWithProviders(<PrismScreen file={file1} />);
    expect(screen.getByTestId('lab-finish')).toBeOnTheScreen();
    expect(screen.getByText('9 points')).toBeOnTheScreen();
    expect(finishes).toHaveLength(0);
  });
});
