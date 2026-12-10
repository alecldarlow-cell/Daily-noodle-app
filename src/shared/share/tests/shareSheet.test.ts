/* Shares and invites are counted as the website counts them (review of 10 Dec 2026). */
import { Share } from 'react-native';

import { appRecorder } from '@/shared/track';

import { resultShare, shareSheet, type ShareLog } from '../shareSheet';

const LOG: ShareLog = {
  ev: 'share_click',
  done: 'share_done',
  props: { method: 'native', type: 'mini' },
  path: 'reports/2026-12-10-crossword-mini-0152.html',
};
const SHARED = { action: Share.sharedAction, activityType: undefined };
const DISMISSED = { action: Share.dismissedAction, activityType: undefined };

afterEach(() => jest.restoreAllMocks());

describe('GIVEN a share with something to record', () => {
  describe('WHEN the share sheet is asked for', () => {
    it('THEN the tap is recorded at once, before the sheet answers, and the sheet gets the message', async () => {
      let answer!: (r: typeof SHARED) => void;
      const sheet = jest.spyOn(Share, 'share').mockReturnValue(
        new Promise((r) => {
          answer = r;
        }),
      );
      const record = jest.fn();
      const going = shareSheet('✏️ Mini #152 — 1:27', LOG, record, 'android');
      expect(sheet).toHaveBeenCalledWith({ message: '✏️ Mini #152 — 1:27' });
      expect(record.mock.calls).toEqual([['share_click', LOG.props, LOG.path]]);
      answer(SHARED);
      await going;
    });
    it('THEN nothing recorded carries the message itself', async () => {
      jest.spyOn(Share, 'share').mockResolvedValue(SHARED);
      const record = jest.fn();
      await shareSheet('Join Hendersons on Daily Noodle', LOG, record, 'ios');
      expect(JSON.stringify(record.mock.calls)).not.toMatch(/Hendersons/);
    });
  });

  describe('WHEN an Android phone answers (it always says "shared", even when nothing was sent)', () => {
    it('THEN only the tap is counted, never a share that went through', async () => {
      jest.spyOn(Share, 'share').mockResolvedValue(SHARED);
      const record = jest.fn();
      await shareSheet('line', LOG, record, 'android');
      expect(record.mock.calls.map((c) => c[0])).toEqual(['share_click']);
    });
  });

  describe('WHEN an iPhone says the message was shared', () => {
    it('THEN the share that went through is recorded too, with the same details', async () => {
      jest.spyOn(Share, 'share').mockResolvedValue(SHARED);
      const record = jest.fn();
      await shareSheet('line', LOG, record, 'ios');
      expect(record.mock.calls).toEqual([
        ['share_click', LOG.props, LOG.path],
        ['share_done', LOG.props, LOG.path],
      ]);
    });
  });

  describe('WHEN an iPhone says the sheet was closed', () => {
    it('THEN only the tap is counted', async () => {
      jest.spyOn(Share, 'share').mockResolvedValue(DISMISSED);
      const record = jest.fn();
      await shareSheet('line', LOG, record, 'ios');
      expect(record.mock.calls.map((c) => c[0])).toEqual(['share_click']);
    });
  });

  describe('WHEN the event has no "went through" partner (a league board, an invite, the year card)', () => {
    it('THEN an iPhone’s "shared" adds nothing', async () => {
      jest.spyOn(Share, 'share').mockResolvedValue(SHARED);
      const record = jest.fn();
      await shareSheet(
        'line',
        { ev: 'board_invite', props: {}, path: 'board.html' },
        record,
        'ios',
      );
      expect(record.mock.calls).toEqual([['board_invite', {}, 'board.html']]);
    });
  });

  describe('WHEN the share sheet can’t open', () => {
    it('THEN the tap still counts and nothing is thrown', async () => {
      jest.spyOn(Share, 'share').mockRejectedValue(new Error('no activity'));
      const record = jest.fn();
      await expect(shareSheet('line', LOG, record, 'ios')).resolves.toBeUndefined();
      expect(record.mock.calls.map((c) => c[0])).toEqual(['share_click']);
    });
  });

  describe('WHEN recording fails', () => {
    it('THEN the share sheet still opens', async () => {
      const sheet = jest.spyOn(Share, 'share').mockResolvedValue(SHARED);
      const record = jest.fn(() => {
        throw new Error('storage full');
      });
      await expect(shareSheet('line', LOG, record, 'ios')).resolves.toBeUndefined();
      expect(sheet).toHaveBeenCalledTimes(1);
    });
  });
});

describe('GIVEN a share with nothing to record', () => {
  it('THEN the sheet opens and no event is sent', async () => {
    const sheet = jest.spyOn(Share, 'share').mockResolvedValue(SHARED);
    const record = jest.spyOn(appRecorder, 'event').mockImplementation(() => undefined);
    await shareSheet('line');
    expect(sheet).toHaveBeenCalledWith({ message: 'line' });
    expect(record).not.toHaveBeenCalled();
  });
});

describe('GIVEN a finished puzzle’s share', () => {
  it('THEN it is the website’s pair: share_click then share_done, {method: native, type}, on the puzzle’s page', () => {
    expect(resultShare('tally', 'reports/x-logic-tally-0041.html')).toEqual({
      ev: 'share_click',
      done: 'share_done',
      props: { method: 'native', type: 'tally' },
      path: 'reports/x-logic-tally-0041.html',
    });
  });
  it('THEN by default it goes to the app’s own recorder', async () => {
    jest.spyOn(Share, 'share').mockResolvedValue(SHARED);
    const record = jest.spyOn(appRecorder, 'event').mockImplementation(() => undefined);
    await shareSheet('line', resultShare('mini', 'reports/p.html'));
    expect(record).toHaveBeenCalledWith(
      'share_click',
      { method: 'native', type: 'mini' },
      'reports/p.html',
    );
  });
});
