import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { BackHandler, Linking, Platform, StyleSheet } from 'react-native';

import { buildLine } from '@/shared/build';
import { APP_SETTINGS_KEY, DEFAULT_SETTINGS, readSettings, saveSettings } from '@/shared/settings';
import { appStorage } from '@/shared/storage';
import { tokensFor } from '@/shared/theme';

import { fakeClient, memoryStorage } from '../../tests/fakeClient';
import { SWITCH_THUMB } from '../SettingsCard/SettingsCard';
import {
  AccountScreen,
  CONTACT_EMAIL,
  PLAY_APP_URL,
  PLAY_WEB_URL,
  deletionRequestUrl,
  openRating,
  ratingUrls,
} from './AccountScreen';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));

const flush = () => act(async () => {});
const light = tokensFor('light');
const flat = (el: { props: { style?: unknown } }) =>
  StyleSheet.flatten(el.props.style as never) as Record<string, unknown>;

beforeEach(() => {
  jest.clearAllMocks();
  saveSettings(DEFAULT_SETTINGS);
});

describe('GIVEN the Account tab in a build without sign-in', () => {
  describe('WHEN it opens', () => {
    it('THEN it shows Settings and Help & privacy, then the version: no sign-in, no Leagues card', async () => {
      await render(<AccountScreen client={null} />);
      expect(screen.getByRole('header', { name: 'Account' })).toBeOnTheScreen();
      expect(screen.queryByTestId('sync-card')).toBeNull();
      expect(screen.queryByRole('header', { name: 'Your account' })).toBeNull();
      for (const name of ['Settings', 'Help & privacy'])
        expect(screen.getByRole('header', { name })).toBeOnTheScreen();
      // Alec, 7 Nov 2026: joining a league is on Leagues only.
      expect(screen.queryByRole('header', { name: 'Leagues' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Join with a code' })).toBeNull();
      // Nothing synced, no account: no delete row.
      expect(screen.queryByTestId('account-delete')).toBeNull();
      expect(screen.getByTestId('account-build')).toHaveTextContent(buildLine());
    });

    it('THEN Help & privacy is one card: How to play, Privacy, Contact us, Open-source licences, in that order', async () => {
      await render(<AccountScreen client={null} />);
      const card = screen.getByTestId('account-help-card');
      const links = within(card)
        .getAllByRole('link')
        .map((l) => l.props.accessibilityLabel);
      expect(links).toEqual(['How to play', 'Privacy', 'Contact us', 'Open-source licences']);
    });
  });

  describe('WHEN the player taps How to play', () => {
    it('THEN the guide opens inside the app, at the top', async () => {
      await render(<AccountScreen client={null} />);
      await fireEvent.press(screen.getByRole('link', { name: 'How to play' }));
      expect(router.navigate).toHaveBeenCalledWith('/how-to-play');
    });
  });

  describe('WHEN the player taps the privacy row (AF-001)', () => {
    it('THEN it reads just “Privacy” (Alec, 7 Nov 2026), and the privacy page opens inside the app', async () => {
      await render(<AccountScreen client={null} />);
      const row = screen.getByRole('link', { name: 'Privacy' });
      expect(row.props.accessibilityHint).toBeUndefined();
      expect(screen.queryByText(/What’s recorded/)).toBeNull();
      await fireEvent.press(row);
      expect(router.navigate).toHaveBeenCalledWith('/privacy');
      expect(screen.queryByText(/how to stop it/)).toBeNull();
    });
  });

  describe('WHEN the player taps Open-source licences (copyright audit, 8 Nov 2026; #192)', () => {
    it('THEN the licences open inside the app, not in the browser', async () => {
      const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
      await render(<AccountScreen client={null} />);
      await fireEvent.press(screen.getByRole('link', { name: 'Open-source licences' }));
      expect(router.navigate).toHaveBeenCalledWith('/licences');
      expect(open).not.toHaveBeenCalled();
      open.mockRestore();
    });
  });

  describe('WHEN the version line shows at the foot (#192)', () => {
    it('THEN it is a quiet footer: small, faint and centred', async () => {
      await render(<AccountScreen client={null} />);
      const style = flat(screen.getByTestId('account-build'));
      expect(style.fontSize).toBe(12);
      expect(style.textAlign).toBe('center');
      expect(style.color).toBe(light.faint);
    });
  });

  describe('WHEN the player taps Contact us', () => {
    it('THEN an email to us opens', async () => {
      const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
      await render(<AccountScreen client={null} />);
      await act(async () => fireEvent.press(screen.getByRole('link', { name: 'Contact us' })));
      expect(open).toHaveBeenCalledWith(`mailto:${CONTACT_EMAIL}`);
      expect(screen.queryByTestId('account-mail-failed')).toBeNull();
    });

    it('THEN with no email app, it gives the address instead', async () => {
      jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no handler'));
      await render(<AccountScreen client={null} />);
      await act(async () => fireEvent.press(screen.getByRole('link', { name: 'Contact us' })));
      await flush();
      expect(screen.getByTestId('account-mail-failed')).toHaveTextContent(CONTACT_EMAIL, {
        exact: false,
      });
    });
  });
});

describe('GIVEN the settings switches (Alec, 7 Nov 2026: they lacked contrast)', () => {
  const ratio = (a: string, b: string) => {
    const lum = (h: string) => {
      const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
      const l = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
      return 0.2126 * l[0]! + 0.7152 * l[1]! + 0.0722 * l[2]!;
    };
    const [x, y] = [lum(a), lum(b)];
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };

  it('THEN the thumb is white and the off track stands out from the card (3:1) in both schemes', async () => {
    await render(<AccountScreen client={null} />);
    const sw = screen.getByLabelText('Vibration');
    expect(sw.props.thumbTintColor ?? sw.props.thumbColor).toBe(SWITCH_THUMB);
    expect(SWITCH_THUMB).toBe('#FFFFFF');
    for (const s of ['light', 'dark'] as const) {
      const t = tokensFor(s);
      expect(ratio(t.switchOff, t.paper)).toBeGreaterThanOrEqual(3);
      expect(t.switchOff).not.toBe(t.hair);
    }
  });
});

describe('GIVEN the app-wide settings on Account (AF-012)', () => {
  describe('WHEN the player switches Vibration off, then on', () => {
    it('THEN it is on by default, and each change is saved under the app’s new key', async () => {
      await render(<AccountScreen client={null} />);
      const sw = screen.getByLabelText('Vibration');
      expect(sw.props.value).toBe(true);
      await act(async () => fireEvent(sw, 'valueChange', false));
      expect(readSettings().vibration).toBe(false);
      expect(JSON.parse(appStorage.getItem(APP_SETTINGS_KEY)!)).toMatchObject({
        vibration: false,
      });
      expect(screen.getByLabelText('Vibration').props.value).toBe(false);
      await act(async () => fireEvent(screen.getByLabelText('Vibration'), 'valueChange', true));
      expect(readSettings().vibration).toBe(true);
    });
  });

  describe('WHEN the player switches Animations off, then on', () => {
    it('THEN it is a plain switch: on follows the phone, off is reduced, and each is saved', async () => {
      await render(<AccountScreen client={null} />);
      const sw = screen.getByLabelText('Animations');
      expect(sw.props.value).toBe(true);
      expect(screen.queryByRole('radio')).toBeNull();
      await act(async () => fireEvent(sw, 'valueChange', false));
      expect(readSettings().motion).toBe('reduced');
      expect(JSON.parse(appStorage.getItem(APP_SETTINGS_KEY)!)).toMatchObject({
        motion: 'reduced',
      });
      expect(screen.getByLabelText('Animations').props.value).toBe(false);
      await act(async () => fireEvent(screen.getByLabelText('Animations'), 'valueChange', true));
      expect(readSettings().motion).toBe('phone');
    });
  });

  describe('WHEN the settings show', () => {
    it('THEN they are three switches, Vibration, Sound and Animations, with no descriptions', async () => {
      await render(<AccountScreen client={null} />);
      const card = screen.getByTestId('settings-card');
      expect(
        within(card)
          .getAllByRole('switch')
          .map((s) => s.props.accessibilityLabel),
      ).toEqual(['Vibration', 'Sound', 'Animations']);
      expect(card).toHaveTextContent(/^VibrationSoundAnimations$/);
    });
  });

  describe('WHEN the player switches Sound off, then on (AF-012, AF-013)', () => {
    it('THEN it is on by default, saved under the same key, and Vibration is left alone', async () => {
      await render(<AccountScreen client={null} />);
      const sw = screen.getByLabelText('Sound');
      expect(sw.props.value).toBe(true);
      await act(async () => fireEvent(sw, 'valueChange', false));
      expect(readSettings()).toMatchObject({ sound: false, vibration: true });
      expect(JSON.parse(appStorage.getItem(APP_SETTINGS_KEY)!)).toMatchObject({ sound: false });
      expect(screen.getByLabelText('Sound').props.value).toBe(false);
      await act(async () => fireEvent(screen.getByLabelText('Sound'), 'valueChange', true));
      expect(readSettings().sound).toBe(true);
    });
  });
});

describe('GIVEN a signed-out player in a build with sign-in', () => {
  it('THEN the sign-in card sits under a “Your account” section label, as Settings and Help & privacy do', async () => {
    const { client } = fakeClient();
    await render(<AccountScreen client={client} store={memoryStorage()} />);
    await flush();
    expect(screen.getByRole('header', { name: 'Your account' })).toBeOnTheScreen();
    expect(screen.getByTestId('sync-card')).toBeOnTheScreen();
  });

  it('THEN Delete my data offers only the account request: there is no saved copy to delete', async () => {
    const { client } = fakeClient();
    await render(<AccountScreen client={client} store={memoryStorage()} />);
    await flush();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Delete my data' })));
    expect(screen.getByRole('header', { name: 'Delete your account' })).toBeOnTheScreen();
    expect(screen.queryByTestId('delete-confirm')).toBeNull();
    expect(screen.getByTestId('account-request-deletion')).toBeOnTheScreen();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Cancel' })));
    expect(screen.getByRole('header', { name: 'Settings' })).toBeOnTheScreen();
  });
});

describe('GIVEN a delete page open on Account (Android Back, Alec 29 Nov 2026)', () => {
  /** Catches the Back listeners the screen adds, so a test can press Back. */
  const backs = () => {
    type Fn = Parameters<typeof BackHandler.addEventListener>[1];
    const live = new Set<Fn>();
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_e, fn) => {
      live.add(fn);
      return { remove: () => live.delete(fn) };
    });
    return {
      press: () => [...live].map((fn) => (fn as unknown as () => unknown)()),
      count: () => live.size,
    };
  };
  afterEach(() => jest.restoreAllMocks());

  it('THEN Back returns to Account, as Cancel does, and is taken by the screen', async () => {
    const back = backs();
    const { client } = fakeClient();
    await render(<AccountScreen client={client} store={memoryStorage()} />);
    await flush();
    expect(back.count()).toBe(0);
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Delete my data' })));
    expect(screen.getByRole('header', { name: 'Delete your account' })).toBeOnTheScreen();
    let taken: unknown[] = [];
    await act(async () => {
      taken = back.press();
    });
    expect(taken).toEqual([true]);
    expect(screen.getByRole('header', { name: 'Settings' })).toBeOnTheScreen();
    expect(back.count()).toBe(0);
  });

  it('THEN nothing is taken while the Account tab is out of view', async () => {
    const back = backs();
    const { client } = fakeClient();
    await render(<AccountScreen client={client} store={memoryStorage()} focused={false} />);
    await flush();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Delete my data' })));
    expect(back.count()).toBe(0);
  });
});

describe('GIVEN a signed-out player asking for their account to be deleted (G2)', () => {
  const open = async () => {
    const { client } = fakeClient();
    await render(<AccountScreen client={client} store={memoryStorage()} />);
    await flush();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Delete my data' })));
  };
  describe('WHEN they tap “Request account deletion”', () => {
    it('THEN an email to the privacy page’s contact opens, asking for the account to go', async () => {
      const spy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
      await open();
      await act(async () =>
        fireEvent.press(screen.getByRole('button', { name: 'Request account deletion' })),
      );
      const url = spy.mock.calls[0]![0];
      expect(url).toBe(deletionRequestUrl(null));
      expect(url.startsWith(`mailto:${CONTACT_EMAIL}?subject=`)).toBe(true);
      expect(CONTACT_EMAIL).toBe('contact@dailynoodle.co.uk');
      expect(decodeURIComponent(url)).toMatch(/Delete my Daily Noodle account/);
      expect(screen.queryByTestId('account-mail-failed')).toBeNull();
    });

    it('THEN with no email app, it says where to write instead', async () => {
      jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no handler'));
      await open();
      await act(async () =>
        fireEvent.press(screen.getByRole('button', { name: 'Request account deletion' })),
      );
      await flush();
      expect(screen.getByTestId('account-mail-failed')).toHaveTextContent(CONTACT_EMAIL, {
        exact: false,
      });
    });
  });

  it('THEN there is no Delete my account row: it needs a sign-in', async () => {
    const { client } = fakeClient();
    await render(<AccountScreen client={client} store={memoryStorage()} />);
    await flush();
    expect(screen.queryByTestId('account-delete-account')).toBeNull();
  });
});

describe('GIVEN a signed-in player', () => {
  const signedIn = async (opts: { fail?: string } = {}) => {
    const r = fakeClient({ email: 'alec@example.com', remote: { 'digi-mini-v1': { v: 1 } } });
    const fail = opts.fail;
    if (fail) {
      const ok = r.raw.rpc.getMockImplementation()!;
      r.raw.rpc.mockImplementation(async (fn: string, args: Record<string, unknown>) =>
        fn === 'sync_forget' ? { data: null, error: { message: fail } } : ok(fn, args),
      );
    }
    await render(<AccountScreen client={r.client} store={memoryStorage()} />);
    await flush();
    return r;
  };

  describe('WHEN they open “Delete my data”', () => {
    it('THEN it is a plain row, and the confirm screen says what goes and what stays', async () => {
      await signedIn();
      const row = screen.getByRole('button', { name: 'Delete my data' });
      // A plain row in ink, not a red control.
      expect(flat(within(row).getByText('Delete my data')).color).toBe(light.ink);
      await act(async () => fireEvent.press(row));
      expect(screen.getByRole('header', { name: 'Delete your saved data?' })).toBeOnTheScreen();
      expect(screen.getByTestId('delete-goes')).toHaveTextContent(/kept for alec@example\.com/);
      expect(screen.getByTestId('delete-goes')).toHaveTextContent(/signed out/);
      expect(screen.getByTestId('delete-stays')).toHaveTextContent(/Everything on this phone/);
      // Both kinds of deleting, each saying what it does.
      expect(screen.getByRole('header', { name: 'Delete your account' })).toBeOnTheScreen();
      expect(screen.getByTestId('delete-account-says')).toHaveTextContent(/sign-in email/);
      const del = screen.getByRole('button', { name: 'Delete' });
      // Red, and never the filled accent.
      expect(flat(del).backgroundColor).toBe(light.badSoft);
      expect(flat(del).backgroundColor).not.toBe(light.accent);
      expect(flat(within(del).getByText('Delete')).color).toBe(light.bad);
    });

    it('THEN Cancel goes back and deletes nothing', async () => {
      const { remote } = await signedIn();
      await act(async () =>
        fireEvent.press(screen.getByRole('button', { name: 'Delete my data' })),
      );
      await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Cancel' })));
      expect(screen.getByRole('header', { name: 'Settings' })).toBeOnTheScreen();
      expect(remote).toEqual({ 'digi-mini-v1': { v: 1 } });
    });

    it('THEN Delete removes the synced copy, signs out, and says what happened', async () => {
      const { remote, raw } = await signedIn();
      await act(async () =>
        fireEvent.press(screen.getByRole('button', { name: 'Delete my data' })),
      );
      await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Delete' })));
      await flush();
      expect(remote).toEqual({});
      expect(raw.auth.signOut).toHaveBeenCalled();
      expect(screen.getByTestId('account-notice')).toHaveTextContent(
        'Your saved copy was deleted. This phone keeps its results.',
      );
      expect(screen.getByTestId('sync-email')).toBeOnTheScreen();
    });

    it('THEN a double tap on Delete sends one request (#252)', async () => {
      const { raw } = await signedIn();
      await act(async () =>
        fireEvent.press(screen.getByRole('button', { name: 'Delete my data' })),
      );
      const del = screen.getByRole('button', { name: 'Delete' });
      await act(async () => {
        fireEvent.press(del);
        fireEvent.press(del);
      });
      await flush();
      const forgets = raw.rpc.mock.calls.filter((c: unknown[]) => c[0] === 'sync_forget');
      expect(forgets).toHaveLength(1);
    });

    it('THEN a failure stays on the confirm screen and says why in the house’s words', async () => {
      const { raw } = await signedIn({ fail: 'TypeError: Network request failed' });
      await act(async () =>
        fireEvent.press(screen.getByRole('button', { name: 'Delete my data' })),
      );
      await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Delete' })));
      await flush();
      expect(screen.getByTestId('delete-error')).toBeOnTheScreen();
      expect(screen.queryByText(/TypeError/)).toBeNull();
      expect(raw.auth.signOut).not.toHaveBeenCalled();
    });
  });

  describe('WHEN they open “Delete my data” (#188)', () => {
    it('THEN the account card deletes the account here, from its own confirm screen, not by email', async () => {
      await signedIn();
      await act(async () =>
        fireEvent.press(screen.getByRole('button', { name: 'Delete my data' })),
      );
      expect(screen.getByTestId('delete-account-says')).toHaveTextContent(/Former player/);
      expect(screen.queryByTestId('account-request-deletion')).toBeNull();
      await act(async () => fireEvent.press(screen.getByTestId('account-open-delete-account')));
      expect(screen.getByRole('header', { name: 'Delete your account?' })).toBeOnTheScreen();
    });
  });

  it('THEN signed out, the request email asks them to give their address', () => {
    expect(decodeURIComponent(deletionRequestUrl(null))).toMatch(
      /Sign-in email: \(the address I sign in with\)/,
    );
  });
});

describe('GIVEN the Rate Daily Noodle row (Alec, 20 Nov 2026: no ratings yet)', () => {
  const os = Platform.OS;
  afterEach(() => {
    Platform.OS = os;
    jest.restoreAllMocks();
  });

  describe('WHEN the player is on Android and taps it', () => {
    it('THEN the Play Store opens on the app’s listing', async () => {
      Platform.OS = 'android';
      const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
      await render(<AccountScreen client={null} />);
      const row = screen.getByRole('link', { name: 'Rate Daily Noodle' });
      await act(async () => fireEvent.press(row));
      expect(open).toHaveBeenCalledWith(PLAY_APP_URL);
      expect(open).toHaveBeenCalledTimes(1);
    });
  });

  describe('WHEN the Play Store app won’t open', () => {
    it('THEN the listing opens on the web instead, and the tap is recorded anonymously', async () => {
      const open = jest
        .spyOn(Linking, 'openURL')
        .mockRejectedValueOnce(new Error('no market'))
        .mockResolvedValue(undefined);
      const record = jest.fn();
      openRating(record);
      await flush();
      expect(open).toHaveBeenNthCalledWith(1, PLAY_APP_URL);
      expect(open).toHaveBeenNthCalledWith(2, PLAY_WEB_URL);
      expect(record).toHaveBeenCalledWith('review_link', { from: 'account' }, 'review');
    });

    it('THEN a failed recording still opens the listing', async () => {
      const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
      openRating(() => {
        throw new Error('boom');
      });
      expect(open).toHaveBeenCalledWith(PLAY_APP_URL);
    });
  });

  describe('WHEN the player is on an iPhone (no App Store listing yet)', () => {
    it('THEN there is no rate row', async () => {
      Platform.OS = 'ios';
      await render(<AccountScreen client={null} />);
      expect(screen.queryByTestId('account-rate')).toBeNull();
    });
  });

  describe('WHEN the app has an App Store id and the player is on an iPhone (#214)', () => {
    it('THEN the row names the App Store and opens the review page there', async () => {
      Platform.OS = 'ios';
      const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
      await render(<AccountScreen client={null} appStoreId="6740001234" />);
      const row = screen.getByRole('link', { name: 'Rate Daily Noodle' });
      expect(within(row).getByText(/on the App Store$/)).toBeTruthy();
      await act(async () => fireEvent.press(row));
      expect(open).toHaveBeenCalledWith(
        'itms-apps://apps.apple.com/app/id6740001234?action=write-review',
      );
      expect(open).toHaveBeenCalledTimes(1);
    });
  });

  describe('WHEN the App Store app won’t open the link', () => {
    it('THEN the review page opens on the web instead, and the tap is recorded', async () => {
      const open = jest
        .spyOn(Linking, 'openURL')
        .mockRejectedValueOnce(new Error('no store'))
        .mockResolvedValue(undefined);
      const record = jest.fn();
      openRating(record, ratingUrls('ios', '6740001234'));
      await flush();
      expect(open).toHaveBeenNthCalledWith(
        2,
        'https://apps.apple.com/app/id6740001234?action=write-review',
      );
      expect(record).toHaveBeenCalledWith('review_link', { from: 'account' }, 'review');
    });
  });

  describe('WHEN there is nowhere to rate (an iPhone without an App Store id)', () => {
    it('THEN nothing opens and nothing is recorded', () => {
      const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
      const record = jest.fn();
      openRating(record, ratingUrls('ios', ''));
      expect(open).not.toHaveBeenCalled();
      expect(record).not.toHaveBeenCalled();
    });
  });

  describe('WHEN ratingUrls reads the platform and id', () => {
    it('THEN Android always gets Play, and an iPhone needs an all-digit id', () => {
      expect(ratingUrls('android', '')).toEqual([PLAY_APP_URL, PLAY_WEB_URL]);
      expect(ratingUrls('ios', '')).toBeNull();
      expect(ratingUrls('ios', 'id674')).toBeNull();
      expect(ratingUrls('ios', '674')).toEqual([
        'itms-apps://apps.apple.com/app/id674?action=write-review',
        'https://apps.apple.com/app/id674?action=write-review',
      ]);
    });
  });
});
