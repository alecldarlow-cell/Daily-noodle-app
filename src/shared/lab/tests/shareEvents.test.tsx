/* A Lab finish's Share is counted as the website's (review of 10 Dec 2026). */
import { londonDay } from '@noodle/core';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Platform, Share } from 'react-native';

import { appStorage } from '@/shared/storage';
import { renderWithProviders } from '@/shared/testing';
import { appRecorder } from '@/shared/track';

import { LabFinishSheet } from '../LabFinishSheet';

const PATH = 'reports/x-word-redact-0035.html';
const OS = Platform.OS;

beforeEach(() => {
  for (const k of appStorage.keys()) appStorage.setItem(k, 'null');
});
afterEach(() => {
  Platform.OS = OS;
  jest.restoreAllMocks();
});

describe('GIVEN a Lab puzzle finished', () => {
  it('WHEN Share is tapped THEN share_click {method: native, type: the Lab type} is recorded on its page', async () => {
    Platform.OS = 'android';
    const record = jest.spyOn(appRecorder, 'event').mockImplementation(() => undefined);
    jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await renderWithProviders(
      <LabFinishSheet
        type="redact"
        n={35}
        date={londonDay()}
        path={PATH}
        title="Solved"
        hero="2:48"
        share="⬛ Redact #35 — 2:48"
        next={null}
        onBack={jest.fn()}
        onNext={jest.fn()}
      />,
    );
    await fireEvent.press(screen.getByTestId('lab-share'));
    await act(async () => undefined);
    expect(record.mock.calls.filter(([ev]) => ev.startsWith('share_'))).toEqual([
      ['share_click', { method: 'native', type: 'redact' }, PATH],
    ]);
  });
});
