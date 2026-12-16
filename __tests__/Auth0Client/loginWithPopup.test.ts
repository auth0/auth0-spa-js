import * as esCookie from 'es-cookie';
import { verify } from '../../src/jwt';
import { MessageChannel } from 'worker_threads';
import * as utils from '../../src/utils';
import * as scope from '../../src/scope';
import * as http from '../../src/http';
import { expect } from '@jest/globals';

import {
  assertPostFn,
  assertUrlEquals,
  fetchResponse,
  loginWithPopupFn,
  setupFn
} from './helpers';
import { setWindowLocation } from '../helpers';

// @ts-ignore

import {
  TEST_ACCESS_TOKEN,
  TEST_CLIENT_ID,
  TEST_CODE_CHALLENGE,
  TEST_CODE_VERIFIER,
  TEST_DOMAIN,
  TEST_ID_TOKEN,
  TEST_NONCE,
  TEST_ORG_ID,
  TEST_REDIRECT_URI,
  TEST_REFRESH_TOKEN,
  TEST_SCOPES,
  TEST_STATE
} from '../constants';

import {
  DEFAULT_AUDIENCE,
  DEFAULT_AUTH0_CLIENT,
  DEFAULT_POPUP_CONFIG_OPTIONS
} from '../../src/constants';
import { GenericError, MissingRefreshTokenError } from '../../src/errors';

jest.mock('es-cookie');
jest.mock('../../src/jwt');
jest.mock('../../src/worker/token.worker');

const mockWindow = <any>global;
const mockFetch = <jest.Mock>mockWindow.fetch;
const mockVerify = <jest.Mock>verify;
const tokenVerifier = require('../../src/jwt').verify;

jest
  .spyOn(utils, 'bufferToBase64UrlEncoded')
  .mockReturnValue(TEST_CODE_CHALLENGE);

jest.spyOn(utils, 'runPopup');
jest.spyOn(http, 'switchFetch');

const assertPost = assertPostFn(mockFetch);

const setup = setupFn(mockVerify);
const loginWithPopup = loginWithPopupFn(mockWindow, mockFetch);

describe('Auth0Client', () => {
  const oldWindowLocation = window.location;

  beforeEach(() => {
    // https://www.benmvp.com/blog/mocking-window-location-methods-jest-jsdom/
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
    // --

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
    jest.spyOn(scope, 'getUniqueScopes');
    sessionStorage.clear();
  });

  afterEach(() => {
    mockFetch.mockReset();
    jest.clearAllMocks();
    setWindowLocation(oldWindowLocation);
  });

  describe('loginWithPopup', () => {
    it('should log the user in and get the user and claims', async () => {
      const auth0 = setup({ authorizationParams: { scope: 'foo' } });

      mockWindow.open.mockReturnValue({ hello: 'world' });

      await loginWithPopup(auth0);

      const expectedUser = { sub: 'me' };

      expect(await auth0.getUser()).toEqual(expectedUser);
      expect(await auth0.getIdTokenClaims()).toBeTruthy();
    });

    it('should log the user in with custom scope', async () => {
      const auth0 = setup({
        authorizationParams: {
          scope: 'scope2 scope1'
        }
      });
      await loginWithPopup(auth0, { authorizationParams: { scope: 'scope3' } });

      const expectedUser = { sub: 'me' };

      expect(await auth0.getUser()).toEqual(expectedUser);
    });

    it('encodes state with random string', async () => {
      const auth0 = setup();

      await loginWithPopup(auth0);

      // prettier-ignore
      const url = (utils.runPopup as jest.Mock).mock.calls[0][0].popup.location.href;

      assertUrlEquals(
        url,
        'auth0_domain',
        '/authorize',
        {
          state: TEST_STATE,
          nonce: TEST_NONCE
        },
        false
      );
    });

    it('uses a custom timeout when making HTTP calls', async () => {
      const auth0 = setup({ leeway: 10, httpTimeoutInSeconds: 60 });

      await loginWithPopup(auth0, {
        authorizationParams: {
          connection: 'test-connection',
          audience: 'test'
        }
      });

      expect(mockWindow.open).toHaveBeenCalled();

      expect((http.switchFetch as jest.Mock).mock.calls[0][6]).toEqual(60000);

      // prettier-ignore
      const url = (utils.runPopup as jest.Mock).mock.calls[0][0].popup.location.href;

      assertUrlEquals(url, TEST_DOMAIN, '/authorize', {
        redirect_uri: TEST_REDIRECT_URI,
        client_id: TEST_CLIENT_ID,
        scope: TEST_SCOPES,
        response_type: 'code',
        response_mode: 'web_message',
        state: TEST_STATE,
        nonce: TEST_NONCE,
        code_challenge: TEST_CODE_CHALLENGE,
        code_challenge_method: 'S256',
        connection: 'test-connection',
        audience: 'test'
      });
    });

    it('creates `code_challenge` by using `utils.sha256` with the result of `utils.createRandomString`', async () => {
      const auth0 = setup();

      await loginWithPopup(auth0);

      // prettier-ignore
      const url = (utils.runPopup as jest.Mock).mock.calls[0][0].popup.location.href;

      assertUrlEquals(
        url,
        'auth0_domain',
        '/authorize',
        {
          code_challenge: TEST_CODE_CHALLENGE,
          code_challenge_method: 'S256'
        },
        false
      );
    });

    it('should log the user in with a popup and redirect using a default redirect URI', async () => {
      const auth0 = setup({
        leeway: 10,
        authorizationParams: { redirect_uri: undefined }
      });

      await loginWithPopup(auth0, {
        authorizationParams: {
          connection: 'test-connection',
          audience: 'test'
        }
      });

      expect(mockWindow.open).toHaveBeenCalled();

      // prettier-ignore
      const url = (utils.runPopup as jest.Mock).mock.calls[0][0].popup.location.href;

      assertUrlEquals(url, 'auth0_domain', '/authorize', {
        redirect_uri: 'http://localhost',
        client_id: TEST_CLIENT_ID,
        scope: TEST_SCOPES,
        response_type: 'code',
        response_mode: 'web_message',
        state: TEST_STATE,
        nonce: TEST_NONCE,
        code_challenge: TEST_CODE_CHALLENGE,
        code_challenge_method: 'S256',
        connection: 'test-connection',
        audience: 'test'
      });
    });

    it('should log the user in with a popup and redirect', async () => {
      const auth0 = setup({ leeway: 10 });

      await loginWithPopup(auth0, {
        authorizationParams: {
          connection: 'test-connection',
          audience: 'test'
        }
      });

      expect(mockWindow.open).toHaveBeenCalled();

      // prettier-ignore
      const url = (utils.runPopup as jest.Mock).mock.calls[0][0].popup.location.href;

      assertUrlEquals(url, TEST_DOMAIN, '/authorize', {
        redirect_uri: TEST_REDIRECT_URI,
        client_id: TEST_CLIENT_ID,
        scope: TEST_SCOPES,
        response_type: 'code',
        response_mode: 'web_message',
        state: TEST_STATE,
        nonce: TEST_NONCE,
        code_challenge: TEST_CODE_CHALLENGE,
        code_challenge_method: 'S256',
        connection: 'test-connection',
        audience: 'test'
      });
    });

    it('should log the user in with a popup and redirect when using refresh tokens', async () => {
      const auth0 = setup({
        useRefreshTokens: true
      });

      await loginWithPopup(auth0);

      // prettier-ignore
      const url = (utils.runPopup as jest.Mock).mock.calls[0][0].popup.location.href;

      assertUrlEquals(
        url,
        TEST_DOMAIN,
        '/authorize',
        {
          scope: `${TEST_SCOPES} offline_access`
        },
        false
      );
    });

    it('should log the user and redirect when using different default redirect_uri', async () => {
      const redirect_uri = 'https://custom-redirect-uri/callback';
      const auth0 = setup({
        authorizationParams: {
          redirect_uri
        }
      });
      await loginWithPopup(auth0);

      // prettier-ignore
      const url = (utils.runPopup as jest.Mock).mock.calls[0][0].popup.location.href;

      assertUrlEquals(
        url,
        TEST_DOMAIN,
        '/authorize',
        {
          redirect_uri
        },
        false
      );
    });

    it('should log the user in with a popup and get the token', async () => {
      const auth0 = setup({
        useFormData: false
      });

      await loginWithPopup(auth0);
      expect(mockWindow.open).toHaveBeenCalled();

      assertPost(
        'https://auth0_domain/oauth/token',
        {
          redirect_uri: TEST_REDIRECT_URI,
          client_id: TEST_CLIENT_ID,
          code_verifier: TEST_CODE_VERIFIER,
          grant_type: 'authorization_code',
          code: 'my_code'
        },
        {
          'Auth0-Client': btoa(JSON.stringify(DEFAULT_AUTH0_CLIENT)),
          'Content-Type': 'application/json'
        }
      );
    });

    it('should log the user in with a popup and get the token with form data', async () => {
      const auth0 = setup();

      await loginWithPopup(auth0);
      expect(mockWindow.open).toHaveBeenCalled();

      assertPost(
        'https://auth0_domain/oauth/token',
        {
          redirect_uri: TEST_REDIRECT_URI,
          client_id: TEST_CLIENT_ID,
          code_verifier: TEST_CODE_VERIFIER,
          grant_type: 'authorization_code',
          code: 'my_code'
        },
        {
          'Auth0-Client': btoa(JSON.stringify(DEFAULT_AUTH0_CLIENT)),
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        0,
        false
      );
    });

    it('uses default config', async () => {
      const auth0 = setup({ leeway: 10 });

      await loginWithPopup(auth0);

      expect(utils.runPopup).toHaveBeenCalledWith(
        {
          ...DEFAULT_POPUP_CONFIG_OPTIONS,
          popup: expect.anything()
        },
        `https://${TEST_DOMAIN}`
      );
    });

    it('should be able to provide custom config', async () => {
      const auth0 = setup({ leeway: 10 });

      await loginWithPopup(auth0, {}, { timeoutInSeconds: 3 });

      expect(utils.runPopup).toHaveBeenCalledWith(
        {
          timeoutInSeconds: 3,
          popup: expect.anything()
        },
        `https://${TEST_DOMAIN}`
      );
    });

    it('throws an error if not resolved before timeout', async () => {
      const auth0 = setup({ leeway: 10 });

      await expect(
        loginWithPopup(auth0, {}, { timeoutInSeconds: 0.005 }, { delay: 10 })
      ).rejects.toThrowError('Timeout');
    });

    it('throws an error if no popup could be opened', async () => {
      const auth0 = setup();

      // Use auth0.loginWithPopup directly here, which doesn't set up
      // windowMock and returns null by default (as opposed to using the `loginWithPopup` helper)
      await expect(auth0.loginWithPopup()).rejects.toThrowError(
        /unable to open a popup/i
      );
    });

    it('uses a custom popup specified in the configuration and redirect', async () => {
      const auth0 = setup();
      const popup = {
        location: { href: '' },
        close: jest.fn()
      };

      await loginWithPopup(
        auth0,
        {
          authorizationParams: {
            connection: 'test-connection',
            audience: 'test'
          }
        },
        { popup }
      );

      expect(mockWindow.open).not.toHaveBeenCalled();
      assertUrlEquals(popup.location.href, TEST_DOMAIN, '/authorize', {
        redirect_uri: TEST_REDIRECT_URI,
        client_id: TEST_CLIENT_ID,
        scope: TEST_SCOPES,
        response_type: 'code',
        response_mode: 'web_message',
        state: TEST_STATE,
        nonce: TEST_NONCE,
        code_challenge: TEST_CODE_CHALLENGE,
        code_challenge_method: 'S256',
        connection: 'test-connection',
        audience: 'test'
      });
    });

    it('uses a custom popup specified in the configuration and get a token', async () => {
      const auth0 = setup({
        useFormData: false
      });
      const popup = {
        location: { href: '' },
        close: jest.fn()
      };

      await loginWithPopup(auth0, {}, { popup });

      expect(mockWindow.open).not.toHaveBeenCalled();
      assertPost(
        'https://auth0_domain/oauth/token',
        {
          redirect_uri: TEST_REDIRECT_URI,
          client_id: TEST_CLIENT_ID,
          code_verifier: TEST_CODE_VERIFIER,
          grant_type: 'authorization_code',
          code: 'my_code'
        },
        {
          'Auth0-Client': btoa(JSON.stringify(DEFAULT_AUTH0_CLIENT))
        }
      );
    });

    it('opens popup with custom auth0Client', async () => {
      const auth0Client = { name: '__test_client_name__', version: '9.9.9' };
      const auth0 = await setup({ auth0Client });

      await loginWithPopup(auth0);

      expect(mockWindow.open).toHaveBeenCalled();

      // prettier-ignore
      const url = (utils.runPopup as jest.Mock).mock.calls[0][0].popup.location.href;

      assertUrlEquals(
        url,
        TEST_DOMAIN,
        '/authorize',
        {
          auth0Client: btoa(JSON.stringify(auth0Client))
        },
        false
      );
    });

    it('throws error if state from popup response is different from the provided state', async () => {
      const auth0 = setup();
      let error;

      try {
        await loginWithPopup(auth0, undefined, undefined, {
          authorize: {
            response: {
              state: 'other-state'
            }
          }
        });
      } catch (e) {
        error = e;
      }

      expect(error).toBeDefined();
      expect(error.message).toBe('Invalid state');
      expect(error.error).toBe('state_mismatch');
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(GenericError);
    });

    it('calls `tokenVerifier.verify` with the `issuer` from in the oauth/token response', async () => {
      const auth0 = setup({
        issuer: 'test-123.auth0.com'
      });

      await loginWithPopup(auth0);
      expect(tokenVerifier).toHaveBeenCalledWith(
        expect.objectContaining({
          iss: 'https://test-123.auth0.com/'
        })
      );
    });

    it('calls `tokenVerifier.verify` with the `leeway` from constructor', async () => {
      const auth0 = setup({ leeway: 10 });

      await loginWithPopup(auth0);

      expect(tokenVerifier).toHaveBeenCalledWith(
        expect.objectContaining({
          leeway: 10
        })
      );
    });

    it('calls `tokenVerifier.verify` with undefined `max_age` when value set in constructor is an empty string', async () => {
      const auth0 = setup({ authorizationParams: { max_age: '' } });

      await loginWithPopup(auth0);

      expect(tokenVerifier).toHaveBeenCalledWith(
        expect.objectContaining({
          max_age: undefined
        })
      );
    });

    it('calls `tokenVerifier.verify` with the parsed `max_age` string from constructor', async () => {
      const auth0 = setup({ authorizationParams: { max_age: '10' } });

      await loginWithPopup(auth0);

      expect(tokenVerifier).toHaveBeenCalledWith(
        expect.objectContaining({
          max_age: 10
        })
      );
    });

    it('calls `tokenVerifier.verify` with the parsed `max_age` number from constructor', async () => {
      const auth0 = setup({ authorizationParams: { max_age: 10 } });

      await loginWithPopup(auth0);

      expect(tokenVerifier).toHaveBeenCalledWith(
        expect.objectContaining({
          max_age: 10
        })
      );
    });

    it('calls `tokenVerifier.verify` with the `max_age` given in the login method', async () => {
      const auth0 = setup({ authorizationParams: { max_age: 3600 } });

      await loginWithPopup(auth0, {
        authorizationParams: { max_age: 0 }
      });

      expect(tokenVerifier).toHaveBeenCalledWith(
        expect.objectContaining({
          max_age: 0
        })
      );
    });

    it('calls `tokenVerifier.verify` with the parsed `max_age` string "0" from constructor', async () => {
      const auth0 = setup({ authorizationParams: { max_age: '0' } });

      await loginWithPopup(auth0);

      expect(tokenVerifier).toHaveBeenCalledWith(
        expect.objectContaining({
          max_age: 0
        })
      );
    });

    it('calls `tokenVerifier.verify` with the organization', async () => {
      const auth0 = setup({
        authorizationParams: { organization: 'org_123' }
      });

      await loginWithPopup(auth0);

      expect(tokenVerifier).toHaveBeenCalledWith(
        expect.objectContaining({
          organization: 'org_123'
        })
      );
    });

    it('calls `tokenVerifier.verify` with the organization given in the login method', async () => {
      const auth0 = setup();
      await loginWithPopup(auth0, {
        authorizationParams: { organization: 'org_123' }
      });

      expect(tokenVerifier).toHaveBeenCalledWith(
        expect.objectContaining({
          organization: 'org_123'
        })
      );
    });

    it('saves into cache', async () => {
      const auth0 = setup();

      jest.spyOn(auth0['cacheManager'], 'set');

      await loginWithPopup(auth0);

      expect(auth0['cacheManager']['set']).toHaveBeenCalledWith(
        expect.objectContaining({
          client_id: TEST_CLIENT_ID,
          access_token: TEST_ACCESS_TOKEN,
          expires_in: 86400,
          audience: DEFAULT_AUDIENCE,
          scope: TEST_SCOPES
        })
      );
    });

    it('saves user information into the cache', async () => {
      const auth0 = setup();

      const mockDecodedToken = {
        claims: { sub: 'sub', aud: 'aus' },
        user: { sub: 'sub' }
      };
      tokenVerifier.mockReturnValue(mockDecodedToken);

      jest.spyOn(auth0['cacheManager'], 'setIdToken');

      await loginWithPopup(auth0);

      expect(auth0['cacheManager']['setIdToken']).toHaveBeenCalledWith(
        TEST_CLIENT_ID,
        TEST_ID_TOKEN,
        mockDecodedToken
      );
    });

    it('should not save refresh_token in memory cache', async () => {
      const auth0 = setup({
        useRefreshTokens: true
      });

      jest.spyOn(auth0['cacheManager'], 'set');
      await loginWithPopup(auth0);

      expect(auth0['cacheManager']['set']).toHaveBeenCalled();

      expect(auth0['cacheManager']['set']).not.toHaveBeenCalledWith(
        expect.objectContaining({
          refresh_token: TEST_REFRESH_TOKEN
        })
      );
    });

    it('should save refresh_token in local storage cache', async () => {
      const auth0 = setup({
        useRefreshTokens: true,
        cacheLocation: 'localstorage'
      });

      jest.spyOn(auth0['cacheManager'], 'set');

      await loginWithPopup(auth0);

      expect(auth0['cacheManager']['set']).toHaveBeenCalledWith(
        expect.objectContaining({
          refresh_token: TEST_REFRESH_TOKEN
        })
      );
    });

    it('saves `auth0.is.authenticated` key in storage', async () => {
      const auth0 = setup();

      await loginWithPopup(auth0);

      expect(<jest.Mock>esCookie.set).toHaveBeenCalledWith(
        `_legacy_auth0.${TEST_CLIENT_ID}.is.authenticated`,
        'true',
        {
          expires: 1
        }
      );

      expect(<jest.Mock>esCookie.set).toHaveBeenCalledWith(
        `auth0.${TEST_CLIENT_ID}.is.authenticated`,
        'true',
        {
          expires: 1
        }
      );
    });

    it('saves organization hint cookie in storage', async () => {
      const auth0 = setup(
        {
          cookieDomain: TEST_DOMAIN,
          authorizationParams: { organization: TEST_ORG_ID }
        },
        { org_id: TEST_ORG_ID }
      );

      await loginWithPopup(auth0);

      expect(<jest.Mock>esCookie.set).toHaveBeenCalledWith(
        `_legacy_auth0.${TEST_CLIENT_ID}.organization_hint`,
        JSON.stringify(TEST_ORG_ID),
        {
          expires: 1,
          domain: TEST_DOMAIN
        }
      );

      expect(<jest.Mock>esCookie.set).toHaveBeenCalledWith(
        `auth0.${TEST_CLIENT_ID}.organization_hint`,
        JSON.stringify(TEST_ORG_ID),
        {
          expires: 1,
          domain: TEST_DOMAIN
        }
      );
    });

    it('removes the organization hint cookie if no org_id claim was returned in the ID token', async () => {
      const auth0 = setup();

      await loginWithPopup(auth0);

      expect(<jest.Mock>esCookie.remove).toHaveBeenCalledWith(
        `_legacy_auth0.${TEST_CLIENT_ID}.organization_hint`,
        {}
      );

      expect(<jest.Mock>esCookie.remove).toHaveBeenCalledWith(
        `auth0.${TEST_CLIENT_ID}.organization_hint`,
        {}
      );
    });

    it('saves `auth0.is.authenticated` key in storage for an extended period', async () => {
      const auth0 = setup({
        sessionCheckExpiryDays: 2
      });

      await loginWithPopup(auth0);

      expect(<jest.Mock>esCookie.set).toHaveBeenCalledWith(
        `_legacy_auth0.${TEST_CLIENT_ID}.is.authenticated`,
        'true',
        {
          expires: 2
        }
      );
      expect(<jest.Mock>esCookie.set).toHaveBeenCalledWith(
        `auth0.${TEST_CLIENT_ID}.is.authenticated`,
        'true',
        {
          expires: 2
        }
      );
    });

    it('should throw an error on token failure', async () => {
      const auth0 = setup();

      await expect(
        loginWithPopup(auth0, {}, {}, { token: { success: false } })
      ).rejects.toThrowError(
        'HTTP error. Unable to fetch https://auth0_domain/oauth/token'
      );
    });

    it('should log the user and redirect when using different redirect_uri on loginWithPopup', async () => {
      const redirect_uri = 'https://custom-redirect-uri/callback';
      const auth0 = setup({
        authorizationParams: {
          redirect_uri: 'https://redirect-uri-on-ctor/callback'
        }
      });
      await loginWithPopup(auth0, {
        authorizationParams: {
          redirect_uri
        }
      });

      // prettier-ignore
      const url = (utils.runPopup as jest.Mock).mock.calls[0][0].popup.location.href;

      assertUrlEquals(
        url,
        TEST_DOMAIN,
        '/authorize',
        {
          redirect_uri
        },
        false
      );
    });

    it('should close popup immediately by default', async () => {
      const auth0 = setup();
      const popup = {
        location: { href: '' },
        close: jest.fn()
      };

      await loginWithPopup(auth0, {}, { popup });

      expect(popup.close).toHaveBeenCalled();
    });

    it('should close popup immediately when closePopup is true', async () => {
      const auth0 = setup();
      const popup = {
        location: { href: '' },
        close: jest.fn()
      };

      await loginWithPopup(auth0, {}, { popup, closePopup: true });

      expect(popup.close).toHaveBeenCalled();
    });

    it('should not close popup when closePopup is false', async () => {
      const auth0 = setup();
      const popup = {
        location: { href: '' },
        close: jest.fn()
      };

      await loginWithPopup(auth0, {}, { popup, closePopup: false });

      // SDK should NOT close the popup when closePopup is false
      // User is responsible for closing it
      expect(popup.close).not.toHaveBeenCalled();
    });

    it('should not close popup on token exchange failure when closePopup is false', async () => {
      const auth0 = setup();
      const popup = {
        location: { href: '' },
        close: jest.fn()
      };

      await expect(
        loginWithPopup(
          auth0,
          {},
          { popup, closePopup: false },
          { token: { success: false } }
        )
      ).rejects.toThrowError(
        'HTTP error. Unable to fetch https://auth0_domain/oauth/token'
      );

      // SDK should NOT close popup even on failure when closePopup is false
      // User is responsible for cleanup
      expect(popup.close).not.toHaveBeenCalled();
    });

    describe('anonymous session transfer ticket', () => {
      it('appends anon_transfer_token when an anonymous session is active', async () => {
        const auth0 = setup();
        jest
          .spyOn(auth0.anonymous, 'mintTransferToken')
          .mockResolvedValue('transfer_ticket_jwe');

        await loginWithPopup(auth0);

        const url = (utils.runPopup as jest.Mock).mock.calls[0][0].popup
          .location.href;
        expect(new URL(url).searchParams.get('anon_transfer_token')).toBe(
          'transfer_ticket_jwe'
        );
      });

      it('does not append anon_transfer_token when no session is active', async () => {
        const auth0 = setup();
        jest
          .spyOn(auth0.anonymous, 'mintTransferToken')
          .mockResolvedValue(null);

        await loginWithPopup(auth0);

        const url = (utils.runPopup as jest.Mock).mock.calls[0][0].popup
          .location.href;
        expect(new URL(url).searchParams.has('anon_transfer_token')).toBe(
          false
        );
      });
    });

    describe('user switch with refresh tokens in the web worker', () => {
      const refreshTokensSent = () =>
        mockFetch.mock.calls
          .map(([, init]) => new URLSearchParams(init.body))
          .filter(body => body.get('grant_type') === 'refresh_token')
          .map(body => body.get('refresh_token'));

      it("drops the previous user's refresh tokens and keeps the new user's for the login's audience and scope", async () => {
        const auth0 = setup({ useRefreshTokens: true });
        expect(auth0['worker']).toBeDefined();

        // User 1 logs in for the default audience and for api2.
        await loginWithPopup(auth0, undefined, undefined, {
          token: { response: { refresh_token: 'rt_user1' } }
        });
        await loginWithPopup(
          auth0,
          { authorizationParams: { audience: 'api2' } },
          undefined,
          { token: { response: { refresh_token: 'rt_user1_api2' } } }
        );

        // User 2 logs in, without a page reload, for a non-default audience
        // with an extra scope.
        mockVerify.mockReturnValueOnce({
          claims: { sub: 'user2', exp: Date.now() / 1000 + 86400 },
          user: { sub: 'user2' }
        });
        await loginWithPopup(
          auth0,
          { authorizationParams: { audience: 'api3', scope: 'read:data' } },
          undefined,
          { token: { response: { refresh_token: 'rt_user2_api3' } } }
        );

        // Both of user 1's refresh tokens are gone.
        await expect(
          auth0.getTokenSilently({ cacheMode: 'off' })
        ).rejects.toThrow(MissingRefreshTokenError);
        await expect(
          auth0.getTokenSilently({
            authorizationParams: { audience: 'api2' },
            cacheMode: 'off'
          })
        ).rejects.toThrow(MissingRefreshTokenError);
        expect(refreshTokensSent()).toEqual([]);

        // User 2's refresh token is kept under the login's audience and scope.
        mockFetch.mockResolvedValueOnce(
          fetchResponse(true, {
            id_token: TEST_ID_TOKEN,
            access_token: TEST_ACCESS_TOKEN,
            expires_in: 86400
          })
        );
        await auth0.getTokenSilently({
          authorizationParams: { audience: 'api3', scope: 'read:data' },
          cacheMode: 'off'
        });
        expect(refreshTokensSent()).toEqual(['rt_user2_api3']);
      });
    });
  });
});
