/* The finish sheet's Share is counted as the website's (review of 10 Dec 2026). */
import { londonDay } from '@noodle/core';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Platform, Share, Text } from 'react-native';

import { appStorage } from '@/shared/storage';
import { renderWithProviders } from '@/shared/testing';
import { appRecorder } from '@/shared/track';

import { FinishSheet } from '../FinishSheet';

jest.mock('expo-router', () => ({ router: { dismissTo: jest.fn(), push: jest.fn() } }));

const PATH = 'reports/2026-11-08-logic-sweep-0115.html';
const sheet = (
  <FinishSheet
    type="sweep"
    n="115"
    date={londonDay()}
    title="Swept"
    hero="0:31"
    share="💣 Sweep 115 — 0:31 · 🔥26"
    path={PATH}
    stats={[{ value: 26, label: 'day streak' }]}
    recap={{ title: 'The board', node: <Text>board</Text> }}
    onBack={jest.fn()}
    onNext={jest.fn()}
  />
);
const OS = Platform.OS;

beforeEach(() => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
  jest.clearAllMocks();
});
afterEach(async () => {
  Platform.OS = OS;
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30));
  });
  jest.restoreAllMocks();
});

describe('GIVEN a finished puzzle’s sheet', () => {
  describe('WHEN Share is tapped on an Android phone', () => {
    it('THEN the tap is recorded as share_click {method: native, type} on the puzzle’s page, and no share_done', async () => {
      Platform.OS = 'android';
      const record = jest.spyOn(appRecorder, 'event').mockImplementation(() => undefined);
      jest
        .spyOn(Share, 'share')
        .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
      await renderWithProviders(sheet);
      await fireEvent.press(screen.getByRole('button', { name: 'Share result' }));
      await act(async () => undefined);
      const shares = record.mock.calls.filter(([ev]) => ev.startsWith('share_'));
      expect(shares).toEqual([['share_click', { method: 'native', type: 'sweep' }, PATH]]);
    });
  });
  describe('WHEN Share is tapped on an iPhone and the message goes', () => {
    it('THEN share_done follows share_click', async () => {
      Platform.OS = 'ios';
      const record = jest.spyOn(appRecorder, 'event').mockImplementation(() => undefined);
      jest
        .spyOn(Share, 'share')
        .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
      await renderWithProviders(sheet);
      await fireEvent.press(screen.getByRole('button', { name: 'Share result' }));
      await act(async () => undefined);
      expect(record.mock.calls.filter(([ev]) => ev.startsWith('share_')).map((c) => c[0])).toEqual([
        'share_click',
        'share_done',
      ]);
    });
  });
  describe('WHEN the share sheet can’t open', () => {
    it('THEN the Share pill comes back from its spinner', async () => {
      jest.spyOn(appRecorder, 'event').mockImplementation(() => undefined);
      jest.spyOn(Share, 'share').mockRejectedValue(new Error('no activity'));
      await renderWithProviders(sheet);
      await fireEvent.press(screen.getByRole('button', { name: 'Share result' }));
      await act(async () => undefined);
      expect(screen.queryByTestId('finish-share-button-spinner')).toBeNull();
    });
  });
});
