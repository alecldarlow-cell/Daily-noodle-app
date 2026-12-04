import { render, screen } from '@testing-library/react-native';
import type { GridStreakType } from '@noodle/core';

import { StartCard } from '../StartCard';
import { HOUSE_LINE, houseLine, ruleFor, TEACH } from '../copy';

/*
 * #288 (4 Dec 2026, a draft for Alec): each start card that needs one gets a teaching line under
 * its house line, word for word as dailynoodle engines/house.js (TEACH) and borders.js (#playTeach).
 */
const stats = { streak: 0, best: 0, played: 0 };
const noop = () => {};
const card = (type: GridStreakType, extra: Partial<Parameters<typeof StartCard>[0]> = {}) => (
  <StartCard
    type={type}
    n={100}
    date="2026-10-25"
    rule={ruleFor(type, {})}
    stats={stats}
    onPlay={noop}
    onBack={noop}
    {...extra}
  />
);

describe('GIVEN each type’s teaching line', () => {
  it('THEN it is the site’s, word for word, and Mini, Sweep, Tangle and Reckon have none', () => {
    expect(TEACH).toEqual({
      doku: 'Sudoku with letters, not numbers.',
      path: 'Tap the 1 or the 36 to grow from either end.',
      link: 'Three right gets a ‘one away’. Guessing the same four twice costs nothing.',
      tally: 'Each cage must make its number: 12× means multiply to 12.',
      borders: 'Stuck? Show on map for half points.',
    });
  });
});

describe.each(['doku', 'path', 'tally'] as const)('GIVEN a %s not yet played', (type) => {
  describe('WHEN its start card shows', () => {
    it('THEN the teaching line sits under the house line, before Play', async () => {
      await render(card(type));
      const line = screen.getByText(HOUSE_LINE[type]);
      const teach = screen.getByTestId('start-card-teach');
      expect(teach).toHaveTextContent(TEACH[type]!);
      const all = screen.getAllByText(/./).map((n) => n.props.children);
      const at = [line, teach, screen.getByText('Play')].map((n) => all.indexOf(n.props.children));
      expect(at[0]).toBeLessThan(at[1]!);
      expect(at[1]).toBeLessThan(at[2]!);
    });
  });
});

describe.each(['mini', 'sweep'] as const)('GIVEN a %s not yet played', (type) => {
  describe('WHEN its start card shows', () => {
    it('THEN it has the house line and no teaching line', async () => {
      await render(card(type));
      expect(screen.getByText(HOUSE_LINE[type])).toBeOnTheScreen();
      expect(screen.queryByTestId('start-card-teach')).toBeNull();
    });
  });
});

describe('GIVEN a Link', () => {
  describe('WHEN it is not yet played, with two traps', () => {
    it('THEN the teaching line follows the line with the trap count', async () => {
      await render(card('link', { line: houseLine('link', { traps: [{}, {}] }) }));
      expect(screen.getByText(/Today, two tiles are bluffing\.$/)).toBeOnTheScreen();
      expect(screen.getByTestId('start-card-teach')).toHaveTextContent(
        'Three right gets a ‘one away’. Guessing the same four twice costs nothing.',
      );
    });
  });

  describe('WHEN it is part-played', () => {
    it('THEN the progress line replaces the house line and the teaching line stays, as on the site', async () => {
      await render(
        card('link', {
          resume: { head: 'Part-played', status: 'Paused at 1:02. One group found so far.' },
        }),
      );
      expect(screen.getByText('Paused at 1:02. One group found so far.')).toBeOnTheScreen();
      expect(screen.getByTestId('start-card-teach')).toHaveTextContent(TEACH.link!);
    });
  });
});
