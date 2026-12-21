import { render, screen } from '@testing-library/react-native';

import { HAT_PLACES, isChristmas, SantaHat } from './SantaHat';

describe('GIVEN a London day', () => {
  it.each([
    ['2026-12-25', true],
    ['2027-12-25', true],
    ['2026-12-24', false],
    ['2026-12-26', false],
    ['2026-11-25', false],
  ])('WHEN the day is %s THEN isChristmas is %s', (day, want) => {
    expect(isChristmas(day)).toBe(want);
  });
});

describe('GIVEN a hat place', () => {
  it.each(['mark', 'tile'] as const)(
    'WHEN a %s hat draws THEN it sits at the site’s size and spot, untappable',
    async (place) => {
      await render(<SantaHat place={place} testID="hat" />);
      const hat = screen.getByTestId('hat');
      const flat = Object.assign({}, ...[hat.props.style].flat(Infinity).filter(Boolean));
      const p = HAT_PLACES[place];
      expect(flat).toMatchObject({
        position: 'absolute',
        width: p.width,
        height: p.height,
        left: p.left,
        top: p.top,
      });
      expect(hat.props.pointerEvents).toBe('none');
      expect(hat.props.accessible).toBe(false);
    },
  );
});
