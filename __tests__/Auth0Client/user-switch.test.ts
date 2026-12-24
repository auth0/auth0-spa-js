import { verify } from '../../src/jwt';
import { MessageChannel } from 'worker_threads';
import * as utils from '../../src/utils';
import { expect } from '@jest/globals';

import { fetchResponse, loginWithRedirectFn, setupFn } from './helpers';
import { setWindowLocation } from '../helpers';
import { TEST_CODE_CHALLENGE, TEST_ID_TOKEN } from '../constants';

import {
  Auth0Client,
  MfaRequiredError,
  MissingRefreshTokenError
} from '../../src';

jest.mock('es-cookie');
jest.mock('../../src/jwt');
jest.mock('../../src/worker/token.worker');

const mockWindow = <any>global;
const mockFetch = <jest.Mock>mockWindow.fetch;
const mockVerify = <jest.Mock>verify;

jest
  .spyOn(utils, 'bufferToBase64UrlEncoded')
  .mockReturnValue(TEST_CODE_CHALLENGE);

const setup = setupFn(mockVerify);
const loginWithRedirect = loginWithRedirectFn(mockWindow, mockFetch);

const verifyAs = (sub: string) =>
  mockVerify.mockReturnValue({
    claims: { sub, exp: Date.now() / 1000 + 86400 },
    user: { sub }
  });

const tokenResponse = (access_token: string, refresh_token?: string) =>
  fetchResponse(true, {
    id_token: TEST_ID_TOKEN,
    access_token,
    refresh_token,
    expires_in: 86400
  });

const sentBodies = () =>
  mockFetch.mock.calls.map(([, init]) => String(init?.body));

const exchangeToken = (auth0: Auth0Client) =>
  auth0.loginWithCustomTokenExchange({
    subject_token: 'external-token',
    subject_token_type: 'urn:acme:legacy-system-token',
    audience: 'api-b'
  });

// Each login signs in whoever verify() returns, for api-b, with rt_b.
const logins: [string, (auth0: Auth0Client) => Promise<unknown>][] = [
  [
    'loginWithCustomTokenExchange',
    auth0 => {
      mockFetch.mockResolvedValueOnce(tokenResponse('at_b', 'rt_b'));
      return exchangeToken(auth0);
    }
  ],
  [
    'a passkey login',
    auth0 => {
      mockFetch.mockResolvedValueOnce(tokenResponse('at_b', 'rt_b'));
      return auth0._requestTokenForPasskey({
        authSession: 'auth-session',
        credential: {} as any,
        audience: 'api-b'
      });
    }
  ],
  [
    'mfa.verify after loginWithCustomTokenExchange',
    async auth0 => {
      mockFetch.mockResolvedValueOnce(
        fetchResponse(false, {
          error: 'mfa_required',
          error_description: 'Multifactor authentication required',
          mfa_token: 'mfa-token'
        })
      );
      await expect(exchangeToken(auth0)).rejects.toThrow(MfaRequiredError);

      mockFetch.mockResolvedValueOnce(tokenResponse('at_b', 'rt_b'));
      return auth0.mfa.verify({ mfaToken: 'mfa-token', otp: '123456' });
    }
  ]
];

describe('Auth0Client', () => {
  const oldWindowLocation = window.location;

  beforeEach(() => {
    delete window.location;
    setWindowLocation(
      Object.defineProperties(
        {},
        {
          ...Object.getOwnPropertyDescriptors(oldWindowLocation),
          assign: {
            configurable: true,
            value: jest.fn()
          }
        }
      ) as Location
    );

    mockWindow.open = jest.fn();
    mockWindow.addEventListener = jest.fn();
    mockWindow.crypto = {
      subtle: {
        digest: () => 'foo'
      },
      getRandomValues() {
        return '123';
      }
    };
    mockWindow.MessageChannel = MessageChannel;
    mockWindow.Worker = {};
    sessionStorage.clear();
    localStorage.clear();
  });

  afterEach(() => {
    mockFetch.mockReset();
    jest.clearAllMocks();
    setWindowLocation(oldWindowLocation);
  });

  describe.each([
    ['in the worker', {}, true],
    ['in localStorage', { cacheLocation: 'localstorage' as const }, false]
  ])('user switch with refresh tokens %s', (_, config, usesWorker) => {
    const loginAsUser1 = async () => {
      const auth0 = setup({ useRefreshTokens: true, ...config });
      expect(Boolean(auth0['worker'])).toBe(usesWorker);

      await loginWithRedirect(
        auth0,
        { authorizationParams: { audience: 'api-a' } },
        { token: { response: { access_token: 'at_a', refresh_token: 'rt_a' } } }
      );

      return auth0;
    };

    it.each(logins)(
      "%s by another user clears the previous user's tokens",
      async (_, login) => {
        const auth0 = await loginAsUser1();

        verifyAs('user2');
        await login(auth0);
        expect((await auth0.getUser()).sub).toBe('user2');

        // User 1's access token for api-a is no longer served...
        expect(
          await auth0.getTokenSilently({
            authorizationParams: { audience: 'api-a' },
            cacheMode: 'cache-only'
          })
        ).toBeUndefined();

        // ...and their refresh token can't mint a new one.
        await expect(
          auth0.getTokenSilently({ authorizationParams: { audience: 'api-a' } })
        ).rejects.toThrow(MissingRefreshTokenError);
        expect(sentBodies().join()).not.toContain('rt_a');

        // User 2's own refresh token still works.
        mockFetch.mockResolvedValueOnce(tokenResponse('at_b2'));
        await auth0.getTokenSilently({
          authorizationParams: { audience: 'api-b' },
          cacheMode: 'off'
        });
        expect(sentBodies().pop()).toContain('rt_b');
      }
    );

    it.each(logins)(
      '%s by the same user keeps their other tokens',
      async (_, login) => {
        const auth0 = await loginAsUser1();

        await login(auth0);

        expect(
          await auth0.getTokenSilently({
            authorizationParams: { audience: 'api-a' },
            cacheMode: 'cache-only'
          })
        ).toBe('at_a');

        mockFetch.mockResolvedValueOnce(tokenResponse('at_a2'));
        await auth0.getTokenSilently({
          authorizationParams: { audience: 'api-a' },
          cacheMode: 'off'
        });
        expect(sentBodies().pop()).toContain('rt_a');
      }
    );
  });

  // With MRRT one refresh token serves every audience, so a leftover token of
  // user 1 could be used for any of them.
  describe.each([
    ['in the worker', {}, true],
    ['in localStorage', { cacheLocation: 'localstorage' as const }, false]
  ])('user switch with MRRT %s', (_, config, usesWorker) => {
    it.each(logins)(
      "%s by another user refreshes other audiences with the new user's token",
      async (_, login) => {
        const auth0 = setup({
          useRefreshTokens: true,
          useMrrt: true,
          ...config
        });
        expect(Boolean(auth0['worker'])).toBe(usesWorker);
        await loginWithRedirect(
          auth0,
          { authorizationParams: { audience: 'api-a' } },
          {
            token: { response: { access_token: 'at_a', refresh_token: 'rt_a' } }
          }
        );

        verifyAs('user2');
        await login(auth0);

        expect(
          await auth0.getTokenSilently({
            authorizationParams: { audience: 'api-a' },
            cacheMode: 'cache-only'
          })
        ).toBeUndefined();

        // User 1's audience, and one nobody has used yet.
        for (const audience of ['api-a', 'api-c']) {
          // MRRT checks that the response grants every scope asked for.
          mockFetch.mockResolvedValueOnce(
            fetchResponse(true, {
              id_token: TEST_ID_TOKEN,
              access_token: `at_${audience}`,
              scope: 'openid profile email offline_access',
              expires_in: 86400
            })
          );
          await auth0.getTokenSilently({
            authorizationParams: { audience },
            cacheMode: 'off'
          });
          expect(sentBodies().pop()).toContain('rt_b');
        }
        expect(sentBodies().join()).not.toContain('rt_a');
      }
    );
  });
});
