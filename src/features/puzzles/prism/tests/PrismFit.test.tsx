import { act, fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { appStorage } from '@/shared/storage';
import { mockSite, renderWithProviders } from '@/shared/testing';

import { PrismScreen } from '../components/PrismScreen';
import { file1 } from './fixtures';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => true) },
  useIsFocused: () => true,
}));

const side = () => StyleSheet.flatten(screen.getByTestId('prism-box').props.style).width as number;

beforeEach(() => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
  mockSite({});
});

describe('GIVEN the Prism board in its scrolling page', () => {
  it('WHEN the board slot is laid out again and again (as tall as the board it holds) THEN the board keeps its size', async () => {
    await renderWithProviders(<PrismScreen file={file1} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Play' }));
    const slot = screen.getByTestId('board-slot');
    // Inside a ScrollView the slot is as tall as its content: the board itself.
    for (let i = 0; i < 10; i++) {
      const s = side();
      await act(async () => {
        fireEvent(slot, 'layout', {
          nativeEvent: { layout: { x: 0, y: 0, width: 380, height: s } },
        });
      });
    }
    const settled = side();
    expect(settled).toBeGreaterThan(300);
    await act(async () => {
      fireEvent(slot, 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 380, height: settled } },
      });
    });
    expect(side()).toBe(settled);
  });
});
