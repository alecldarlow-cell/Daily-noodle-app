import { render, screen } from '@testing-library/react-native';
import * as RN from 'react-native';
import { StyleSheet } from 'react-native';

import { StartLayout } from '@/shared/start-card/StartLayout';

import { CARD_SHADOW, cardShadowFor } from '../shadow';

const layout = (
  <StartLayout
    testID="start-card"
    title="Mini"
    dateLine="No. 105, Saturday 24 October"
    head="Ready to play"
    status="Ten clues, across and down."
    button={{ label: 'Play', onPress: () => {} }}
    stats={[
      [3, 'Mini streak'],
      [6, 'best streak'],
      [12, 'Minis played'],
    ]}
    how={['Fill the grid.']}
    onBack={() => {}}
  />
);

describe('GIVEN the card shadow (light depth, Alec, 29 Nov 2026, #194)', () => {
  afterEach(() => jest.restoreAllMocks());

  describe('WHEN it is written out', () => {
    it('THEN it is the pick’s two layers: 0 1px 2px at 6% and 0 2px 8px at 4%, in ink', () => {
      expect(CARD_SHADOW).toEqual([
        { offsetX: 0, offsetY: 1, blurRadius: 2, color: 'rgba(21,23,28,0.06)' },
        { offsetX: 0, offsetY: 2, blurRadius: 8, color: 'rgba(21,23,28,0.04)' },
      ]);
    });
  });

  describe('WHEN the scheme is light, unknown or dark', () => {
    it('THEN light and unknown get the shadow and dark gets none', () => {
      expect(cardShadowFor('light').boxShadow).toEqual(CARD_SHADOW);
      expect(cardShadowFor(null).boxShadow).toEqual(CARD_SHADOW);
      expect(cardShadowFor(undefined)).toBe(cardShadowFor('light'));
      expect(cardShadowFor('dark')).toEqual({});
    });
  });

  describe('WHEN a start card is shown in light mode', () => {
    it('THEN the white card carries the shadow on the deeper paper', async () => {
      jest.spyOn(RN, 'useColorScheme').mockReturnValue('light');
      await render(layout);
      const card = StyleSheet.flatten(screen.getByTestId('start-card-card').props.style);
      expect(card.backgroundColor).toBe('#FFFFFF');
      expect(card.boxShadow).toEqual(CARD_SHADOW);
      const page = StyleSheet.flatten(screen.getByTestId('start-card').props.style);
      expect(page.backgroundColor).toBe('#F4F3EF');
    });
  });

  describe('WHEN a start card is shown in dark mode', () => {
    it('THEN it is as before: the dark sheet on the dark paper, no shadow', async () => {
      jest.spyOn(RN, 'useColorScheme').mockReturnValue('dark');
      await render(layout);
      const card = StyleSheet.flatten(screen.getByTestId('start-card-card').props.style);
      expect(card.backgroundColor).toBe('#1B1E29');
      expect(card.boxShadow).toBeUndefined();
      const page = StyleSheet.flatten(screen.getByTestId('start-card').props.style);
      expect(page.backgroundColor).toBe('#11131A');
    });
  });
});
