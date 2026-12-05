import { act, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { AuthLinkScreen } from '../components/AuthLinkScreen/AuthLinkScreen';
import { completeLink } from '../hooks/useAccount';
import { fakeClient } from './fakeClient';

let mockUrl: string | null = null;
jest.mock('expo-linking', () => ({ useLinkingURL: () => mockUrl }));
jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));

describe('GIVEN the email’s sign-in link opens the app', () => {
  beforeEach(() => jest.clearAllMocks());

  it('THEN the player is signed in and taken to Account', async () => {
    mockUrl = 'dailynoodle://auth?code=GOOD';
    const { client, raw } = fakeClient();
    await render(<AuthLinkScreen client={client} />);
    await act(async () => {});
    expect(raw.auth.exchangeCodeForSession).toHaveBeenCalledWith('GOOD');
    expect(raw.auth.setSession).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith('/account');
  });

  it('THEN the same link handled twice redeems its code once and both answers are a sign-in', async () => {
    const { client, raw } = fakeClient();
    const [a, b] = await Promise.all([
      completeLink('dailynoodle://auth?code=GOOD', client),
      completeLink('dailynoodle://auth?code=GOOD', client),
    ]);
    expect([a, b, await completeLink('dailynoodle://auth?code=GOOD', client)]).toEqual([
      null,
      null,
      null,
    ]);
    expect(raw.auth.exchangeCodeForSession).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['dailynoodle://auth#access_token=A&refresh_token=R', 'a link that carries a session'],
    ['dailynoodle://auth?code=NOKEY', 'a code this phone never asked for'],
  ])('THEN %s (%s) signs nobody in and points to the code', async (url) => {
    mockUrl = url;
    const { client, raw } = fakeClient();
    await render(<AuthLinkScreen client={client} />);
    await act(async () => {});
    expect(await screen.findByTestId('auth-error')).toHaveTextContent(
      'doesn’t match this phone’s latest request',
      { exact: false },
    );
    expect(raw.auth.setSession).not.toHaveBeenCalled();
    expect((await client.auth.getSession()).data.session).toBeNull();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it.each([
    [
      'dailynoodle://auth#error=access_denied&error_description=Email+link+is+invalid+or+has+expired',
      'That sign-in link has expired or was already used.',
    ],
    ['dailynoodle://auth?code=OLD', 'That sign-in link has expired or was already used.'],
    ['dailynoodle://somewhere', 'isn’t a sign-in link'],
  ])('THEN a bad link (%s) says why, in the house’s words', async (url, why) => {
    mockUrl = url;
    const { client } = fakeClient();
    await render(<AuthLinkScreen client={client} />);
    await act(async () => {});
    expect(await screen.findByTestId('auth-error')).toHaveTextContent(why, { exact: false });
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('THEN a sign-in that throws (no network) says so in the house’s words (#252)', async () => {
    mockUrl = 'dailynoodle://auth?code=NONET';
    const { client, raw } = fakeClient();
    raw.auth.exchangeCodeForSession.mockRejectedValueOnce(new TypeError('Network request failed'));
    await render(<AuthLinkScreen client={client} />);
    await act(async () => {});
    expect(await screen.findByTestId('auth-error')).toHaveTextContent('Couldn’t reach the server', {
      exact: false,
    });
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('THEN a build without sync says so', async () => {
    mockUrl = 'dailynoodle://auth?code=GOOD2';
    await render(<AuthLinkScreen client={null} />);
    await act(async () => {});
    expect(await screen.findByTestId('auth-error')).toHaveTextContent('isn’t available', {
      exact: false,
    });
  });
});
