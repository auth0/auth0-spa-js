import { verify } from '../../src/jwt';
import { MessageChannel } from 'worker_threads';
import * as utils from '../../src/utils';
import * as scope from '../../src/scope';
import * as http from '../../src/http';
import { expect } from '@jest/globals';

// @ts-ignore

import {
  assertPostFn,
  fetchResponse,
  loginWithRedirectFn,
  setupFn
} from './helpers';
import { setWindowLocation } from '../helpers';

import {
  TEST_ACCESS_TOKEN,
  TEST_AUDIENCE,
  TEST_CLIENT_ID,
  TEST_CODE,
  TEST_CODE_CHALLENGE,
  TEST_CODE_VERIFIER,
  TEST_ENCODED_STATE,
  TEST_ID_TOKEN,
  TEST_NONCE,
  TEST_REDIRECT_URI,
  TEST_REFRESH_TOKEN,
  TEST_SCOPES
} from '../constants';

import { DEFAULT_AUTH0_CLIENT } from '../../src/constants';
import {
  Auth0Client,
  ConnectError,
  GenericError,
  MfaRequiredError,
  MissingRefreshTokenError
} from '../../src';
import { CompleteResponse } from '../../src/myaccount';

jest.mock('es-cookie');
jest.mock('../../src/jwt');
jest.mock('../../src/worker/token.worker');

const mockWindow = <any>global;
const mockFetch = <jest.Mock>mockWindow.fetch;
const mockVerify = <jest.Mock>verify;

jest
  .spyOn(utils, 'bufferToBase64UrlEncoded')
  .mockReturnValue(TEST_CODE_CHALLENGE);

jest.spyOn(utils, 'runPopup');
jest.spyOn(http, 'switchFetch');

const setup = setupFn(mockVerify);
const loginWithRedirect = loginWithRedirectFn(mockWindow, mockFetch);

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

  describe('handleRedirectCallback', () => {
    it('should not attempt to log the user in with Object prototype properties as state', async () => {
      window.history.pushState({}, '', `/?code=foo&state=constructor`);

      const auth0 = await setup();

      mockFetch.mockResolvedValueOnce(
        fetchResponse(true, {
          id_token: TEST_ID_TOKEN,
          refresh_token: TEST_REFRESH_TOKEN,
          access_token: TEST_ACCESS_TOKEN,
          expires_in: 86400
        })
      );

      await expect(auth0.handleRedirectCallback()).rejects.toThrow(
        'Invalid state'
      );
    });

    it('should throw an error if the /authorize call redirects with an error param', async () => {
      const auth0 = setup();
      let error;
      const appState = {
        key: 'property'
      };
      try {
        await loginWithRedirect(
          auth0,
          { appState },
          {
            authorize: {
              state: 'error-state',
              error: 'some-error',
              errorDescription: 'some-error-description'
            }
          }
        );
      } catch (e) {
        error = e;
      }
      expect(error).toBeDefined();
      expect(error.error).toBe('some-error');
      expect(error.error_description).toBe('some-error-description');
      expect(error.state).toBe('error-state');
      expect(error.appState).toEqual(appState);
    });

    it('should clear the transaction data when the /authorize call redirects with a code param', async () => {
      const auth0 = setup();

      jest.spyOn(auth0['transactionManager'], 'remove');
      await loginWithRedirect(auth0);
      expect(auth0['transactionManager'].remove).toHaveBeenCalled();
    });

    it('should clear the transaction data when the /authorize call redirects with an error param', async () => {
      const auth0 = setup();
      let error;
      jest.spyOn(auth0['transactionManager'], 'remove');

      try {
        await loginWithRedirect(
          auth0,
          {},
          {
            authorize: {
              error: 'some-error'
            }
          }
        );
      } catch (e) {
        error = e;
      }

      expect(error).toBeDefined();
      expect(auth0['transactionManager'].remove).toHaveBeenCalled();
    });

    it('should throw an error if the /authorize call redirects with no params', async () => {
      const auth0 = setup();
      let error;
      try {
        await loginWithRedirect(
          auth0,
          {},
          {
            authorize: {
              error: null,
              state: null,
              code: null
            }
          }
        );
      } catch (e) {
        error = e;
      }
      expect(error).toBeDefined();
      expect(error.message).toBe(
        'There are no query params available for parsing.'
      );
    });

    it('should throw an error if there is no transaction', async () => {
      const auth0 = setup();
      let error;

      try {
        await auth0.handleRedirectCallback('test?foo=bar');
      } catch (e) {
        error = e;
      }

      expect(error).toBeDefined();
      expect(error.message).toBe('Invalid state');
      expect(error.error).toBe('missing_transaction');
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(GenericError);
    });

    it('returns the transactions appState', async () => {
      const auth0 = setup();

      const appState = {
        key: 'property'
      };

      const result = await loginWithRedirect(auth0, { appState });

      expect(result).toBeDefined();
      expect(result.appState).toEqual(appState);
    });

    it('uses the custom http timeout value if specified', async () => {
      const auth0 = setup({ httpTimeoutInSeconds: 40 });

      const appState = {
        key: 'property'
      };

      const result = await loginWithRedirect(auth0, { appState });

      expect((http.switchFetch as jest.Mock).mock.calls[0][6]).toEqual(40000);
      expect(result).toBeDefined();
      expect(result.appState).toEqual(appState);
    });

    it('does not store the scope from token endpoint if none was returned', async () => {
      const auth0 = setup();
      const cacheSetSpy = jest.spyOn(auth0['cacheManager'], 'set');

      const appState = {
        key: 'property'
      };

      await loginWithRedirect(auth0, { appState });

      expect(
        Object.keys(cacheSetSpy.mock.calls[0][0]).includes('oauthTokenScope')
      ).toBeFalsy();
    });

    it('stores the scope returned from the token endpoint in the cache', async () => {
      const auth0 = setup();
      const cacheSetSpy = jest.spyOn(auth0['cacheManager'], 'set');

      const appState = {
        key: 'property'
      };

      await loginWithRedirect(
        auth0,
        { appState },
        { token: { response: { scope: 'openid profile email' } } }
      );

      expect(cacheSetSpy).toHaveBeenCalledWith(
        expect.objectContaining({ oauthTokenScope: 'openid profile email' })
      );
    });

    it('should fail with an error if the state in the transaction does not match the request', async () => {
      const auth0 = setup();
      let error;

      try {
        await loginWithRedirect(
          auth0,
          {},
          {
            authorize: {
              state: 'random-state',
              code: 'TEST_CODE'
            }
          }
        );
      } catch (e) {
        error = e;
      }

      expect(error).toBeDefined();
      expect(error.message).toBe('Invalid state');
      expect(error.error).toBe('state_mismatch');
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(GenericError);
    });

    it('should not validate the state if there is no state in the transaction', async () => {
      const auth0 = setup();

      mockFetch.mockResolvedValueOnce(
        fetchResponse(true, {
          id_token: TEST_ID_TOKEN,
          refresh_token: TEST_REFRESH_TOKEN,
          access_token: TEST_ACCESS_TOKEN,
          expires_in: 86400
        })
      );

      auth0['transactionManager'].create({
        audience: TEST_AUDIENCE,
        nonce: TEST_NONCE,
        scope: TEST_SCOPES,
        redirect_uri: TEST_REDIRECT_URI,
        code_verifier: TEST_CODE_VERIFIER
        // no state
      });

      // should not throw
      await auth0.handleRedirectCallback();
    });

    it('should re-throw MfaRequiredError without storing MFA context for authorization_code grant', async () => {
      // MFA for redirect/popup flows is handled by Universal Login during the
      // authorization phase — mfa_required should never come from the token
      // endpoint here, but if it does the SDK must not store MFA context.
      const auth0 = setup();
      const setMFAAuthDetailsSpy = jest.spyOn(auth0.mfa, 'setMFAAuthDetails');

      await expect(
        loginWithRedirect(
          auth0,
          {},
          {
            token: {
              success: false,
              response: {
                error: 'mfa_required',
                error_description: 'Multifactor authentication required',
                mfa_token: 'mfa-token-123',
                mfa_requirements: { challenge: [{ type: 'otp' }] }
              }
            }
          }
        )
      ).rejects.toThrow(MfaRequiredError);

      expect(setMFAAuthDetailsSpy).not.toHaveBeenCalled();
    });
  });

  it('calls oauth/token without redirect uri if not set in transaction when not using useFormData', async () => {
    window.history.pushState(
      {},
      'Test',
      `#/callback/?code=${TEST_CODE}&state=${TEST_ENCODED_STATE}`
    );

    mockFetch.mockResolvedValueOnce(
      fetchResponse(true, {
        id_token: TEST_ID_TOKEN,
        refresh_token: TEST_REFRESH_TOKEN,
        access_token: TEST_ACCESS_TOKEN,
        expires_in: 86400
      })
    );

    const auth0 = setup({
      useFormData: false
    });
    delete auth0['options']['authorizationParams']?.['redirect_uri'];

    await loginWithRedirect(auth0);

    expect(mockFetch.mock.calls[0][0]).toBe('https://auth0_domain/oauth/token');

    const fetchBody = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(fetchBody.redirect_uri).toBeUndefined();
  });

  it('calls oauth/token without redirect uri if not set in transaction', async () => {
    window.history.pushState(
      {},
      'Test',
      `#/callback/?code=${TEST_CODE}&state=${TEST_ENCODED_STATE}`
    );

    mockFetch.mockResolvedValueOnce(
      fetchResponse(true, {
        id_token: TEST_ID_TOKEN,
        refresh_token: TEST_REFRESH_TOKEN,
        access_token: TEST_ACCESS_TOKEN,
        expires_in: 86400
      })
    );

    const auth0 = setup();
    delete auth0['options']['authorizationParams']?.['redirect_uri'];

    await loginWithRedirect(auth0);

    assertPostFn(mockFetch)(
      'https://auth0_domain/oauth/token',
      {
        redirect_uri: undefined,
        client_id: TEST_CLIENT_ID,
        code_verifier: TEST_CODE_VERIFIER,
        grant_type: 'authorization_code',
        code: TEST_CODE
      },
      {
        'Auth0-Client': btoa(JSON.stringify(DEFAULT_AUTH0_CLIENT)),
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      0,
      false
    );
  });

  it('calls oauth/token and uses form data if specified in the options', async () => {
    window.history.pushState(
      {},
      'Test',
      `#/callback/?code=${TEST_CODE}&state=${TEST_ENCODED_STATE}`
    );

    mockFetch.mockResolvedValueOnce(
      fetchResponse(true, {
        id_token: TEST_ID_TOKEN,
        refresh_token: TEST_REFRESH_TOKEN,
        access_token: TEST_ACCESS_TOKEN,
        expires_in: 86400
      })
    );

    const auth0 = setup();

    await loginWithRedirect(auth0);

    assertPostFn(mockFetch)(
      'https://auth0_domain/oauth/token',
      {
        redirect_uri: TEST_REDIRECT_URI,
        client_id: TEST_CLIENT_ID,
        code_verifier: TEST_CODE_VERIFIER,
        grant_type: 'authorization_code',
        code: TEST_CODE
      },
      {
        'Auth0-Client': btoa(JSON.stringify(DEFAULT_AUTH0_CLIENT)),
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      0,
      false
    );
  });

  describe('when there is a valid query string in a hash', () => {
    it('should throw an error if the /authorize call redirects with an error param', async () => {
      const auth0 = setup();
      let error;
      const appState = {
        key: 'property'
      };
      try {
        await loginWithRedirect(
          auth0,
          { appState },
          {
            authorize: {
              state: 'error-state',
              error: 'some-error',
              errorDescription: 'some-error-description'
            },
            useHash: true
          }
        );
      } catch (e) {
        error = e;
      }
      expect(error).toBeDefined();
      expect(error.error).toBe('some-error');
      expect(error.error_description).toBe('some-error-description');
      expect(error.state).toBe('error-state');
      expect(error.appState).toEqual(appState);
    });

    it('should clear the transaction data when the /authorize call redirects with a code param', async () => {
      const auth0 = setup();

      jest.spyOn(auth0['transactionManager'], 'remove');
      await loginWithRedirect(
        auth0,
        {},
        {
          useHash: true
        }
      );

      expect(auth0['transactionManager'].remove).toHaveBeenCalled();
    });

    it('should clear the transaction data when the /authorize call redirects with an error param', async () => {
      const auth0 = setup();
      let error;
      jest.spyOn(auth0['transactionManager'], 'remove');

      try {
        await loginWithRedirect(
          auth0,
          {},
          {
            authorize: {
              error: 'some-error'
            },
            useHash: true
          }
        );
      } catch (e) {
        error = e;
      }

      expect(error).toBeDefined();
      expect(auth0['transactionManager'].remove).toHaveBeenCalled();
    });

    it('should throw an error if the /authorize call redirects with no params', async () => {
      const auth0 = setup();
      let error;
      try {
        await loginWithRedirect(
          auth0,
          {},
          {
            authorize: {
              state: null,
              code: null
            },
            useHash: true
          }
        );
      } catch (e) {
        error = e;
      }
      expect(error).toBeDefined();
      expect(error.message).toBe(
        'There are no query params available for parsing.'
      );
    });
  });

  describe('handleRedirectCallback with connect_code', () => {
    let client: Auth0Client;
    let myAccountApi: any;
    let url: URL;
    let completeResponse: CompleteResponse;
    let transaction: any;

    beforeEach(() => {
      url = new URL('https://example.com/callback');
      client = new Auth0Client({ domain: 'test', clientId: 'abc', authorizationParams: {} });
      transaction = {
        state: 'state123',
        code_verifier: 'verifier',
        auth_session: 'session',
        redirect_uri: 'uri',
        appState: { foo: 'bar' },
        response_type: 'connect_code',
        connection: 'google-oauth2'
      };
      completeResponse = {
        id: 'account_123',
        connection: 'google-oauth2',
        access_type: 'offline',
        scopes: ['email', 'profile'],
        created_at: '2024-06-01T12:00:00Z',
        expires_at: '2025-06-01T12:00:00Z'
      };
      myAccountApi = {
        completeAccount: jest.fn().mockResolvedValue(completeResponse)
      };
      (client as any).myAccount = myAccountApi;
      (client as any).transactionManager = {
        get: jest.fn(),
        remove: jest.fn()
      };
    });

    it('returns appState and data on success', async () => {
      (client as any).transactionManager.get.mockReturnValue(transaction);

      url.searchParams.set('state', 'state123');
      url.searchParams.set('connect_code', 'code');

      const result = await client.handleRedirectCallback(url.toString());

      expect(myAccountApi.completeAccount).toHaveBeenCalledWith({
        auth_session: 'session',
        connect_code: 'code',
        redirect_uri: 'uri',
        code_verifier: 'verifier',
      });
      expect(result).toEqual({ appState: { foo: 'bar' },
        response_type: 'connect_code', ...completeResponse });
      expect((client as any).transactionManager.remove).toHaveBeenCalled();
    });

    it('throws GenericError if transaction is missing', async () => {
      (client as any).transactionManager.get.mockReturnValue(undefined);
      url.searchParams.set('state', 'state123');
      url.searchParams.set('connect_code', 'code');
      await expect(client.handleRedirectCallback(url.toString())).rejects.toThrow(GenericError);
    });

    it('throws GenericError if connect_code is missing', async () => {
      (client as any).transactionManager.get.mockReturnValue(transaction);
      url.searchParams.set('state', 'state123');
      await expect(client.handleRedirectCallback(url.toString())).rejects.toThrow(GenericError);
    });

    it('throws ConnectError if error is present', async () => {
      (client as any).transactionManager.get.mockReturnValue(transaction);

      url.searchParams.set('error', 'err');
      url.searchParams.set('error_description', 'desc');
      url.searchParams.set('state', 'state123');
      await expect(client.handleRedirectCallback(url.toString())).rejects.toThrow(ConnectError);
      expect((client as any).transactionManager.remove).toHaveBeenCalled();
    });

    it('throws GenericError on state mismatch', async () => {
      (client as any).transactionManager.get.mockReturnValue(transaction);

      url.searchParams.set('state', 'wrong-state');
      url.searchParams.set('connect_code', 'code');
      await expect(client.handleRedirectCallback(url.toString())).rejects.toThrow(GenericError);
    });

    it('throws MyAccountApiError if completeAccount fails', async () => {
      (client as any).transactionManager.get.mockReturnValue(transaction);
      const apiError = new Error('API error');
      myAccountApi.completeAccount.mockRejectedValue(apiError);

      url.searchParams.set('state', 'state123');
      url.searchParams.set('connect_code', 'code');
      await expect(client.handleRedirectCallback(url.toString())).rejects.toThrow('API error');
      expect((client as any).transactionManager.remove).toHaveBeenCalled();
    });
  });

  describe('handleRedirectCallback - user switching detection', () => {
    it('should clear cache when different user logs in via redirect', async () => {
      const auth0 = setup();

      jest.spyOn(auth0['cacheManager'], 'clear');
      jest.spyOn(auth0['userCache'], 'remove');

      // First login as default user
      await loginWithRedirect(auth0);

      const cachedUser1 = await auth0.getUser();
      expect(cachedUser1.sub).toBe('me');

      // Configure mockVerify to return a different user for second login
      mockVerify.mockReturnValueOnce({
        claims: {
          sub: 'user2',
          name: 'User 2',
          exp: Date.now() / 1000 + 86400
        },
        user: {
          sub: 'user2',
          name: 'User 2'
        }
      });

      // Second login as different user
      await loginWithRedirect(auth0);

      // Verify cache was cleared
      expect(auth0['cacheManager'].clear).toHaveBeenCalledWith(TEST_CLIENT_ID);
      expect(auth0['userCache'].remove).toHaveBeenCalledWith('@@user@@');

      // Verify new user is cached
      const cachedUser2 = await auth0.getUser();
      expect(cachedUser2.sub).toBe('user2');
    });

    it('should not clear cache when same user logs in again', async () => {
      const auth0 = setup();

      jest.spyOn(auth0['cacheManager'], 'clear');

      // First login
      await loginWithRedirect(auth0);

      // Second login with same user
      await loginWithRedirect(auth0);

      // Verify cache was NOT cleared
      expect(auth0['cacheManager'].clear).not.toHaveBeenCalled();
    });

    describe('with refresh tokens in the web worker', () => {
      const switchToUser2 = () =>
        mockVerify.mockReturnValueOnce({
          claims: { sub: 'user2', exp: Date.now() / 1000 + 86400 },
          user: { sub: 'user2' }
        });

      const refreshTokensSent = () =>
        mockFetch.mock.calls
          .map(([, init]) => new URLSearchParams(init.body))
          .filter(body => body.get('grant_type') === 'refresh_token')
          .map(body => body.get('refresh_token'));

      it("drops the previous user's refresh tokens from the worker", async () => {
        const auth0 = setup({ useRefreshTokens: true });
        expect(auth0['worker']).toBeDefined();

        // User 1 logs in for the default audience and for api2.
        await loginWithRedirect(auth0, undefined, {
          token: { response: { refresh_token: 'rt_user1' } }
        });
        await loginWithRedirect(
          auth0,
          { authorizationParams: { audience: 'api2' } },
          { token: { response: { refresh_token: 'rt_user1_api2' } } }
        );

        // User 2 logs in on the same client without logging out.
        switchToUser2();
        await loginWithRedirect(auth0, undefined, {
          token: { response: { refresh_token: 'rt_user2' } }
        });

        // A refresh for api2 must not use user 1's refresh token.
        await expect(
          auth0.getTokenSilently({
            authorizationParams: { audience: 'api2' },
            cacheMode: 'off'
          })
        ).rejects.toThrow(MissingRefreshTokenError);
        expect(refreshTokensSent()).not.toContain('rt_user1_api2');

        // User 2's own refresh token still works.
        mockFetch.mockResolvedValueOnce(
          fetchResponse(true, {
            id_token: TEST_ID_TOKEN,
            access_token: TEST_ACCESS_TOKEN,
            expires_in: 86400
          })
        );
        await auth0.getTokenSilently({ cacheMode: 'off' });
        expect(refreshTokensSent()).toEqual(['rt_user2']);
      });

      it('keeps refresh tokens for other audiences when the same user logs in again', async () => {
        const auth0 = setup({ useRefreshTokens: true });

        await loginWithRedirect(
          auth0,
          { authorizationParams: { audience: 'api2' } },
          { token: { response: { refresh_token: 'rt_user1_api2' } } }
        );
        await loginWithRedirect(auth0, undefined, {
          token: { response: { refresh_token: 'rt_user1' } }
        });

        mockFetch.mockResolvedValueOnce(
          fetchResponse(true, {
            id_token: TEST_ID_TOKEN,
            access_token: TEST_ACCESS_TOKEN,
            expires_in: 86400
          })
        );
        await auth0.getTokenSilently({
          authorizationParams: { audience: 'api2' },
          cacheMode: 'off'
        });
        expect(refreshTokensSent()).toEqual(['rt_user1_api2']);
      });

      it("keeps the new user's refresh token when the transaction has no audience", async () => {
        const auth0 = setup({ useRefreshTokens: true });

        await loginWithRedirect(auth0, undefined, {
          token: { response: { refresh_token: 'rt_user1' } }
        });

        // The worker stores the token under the default audience when none
        // is given, so the user-switch clear must keep that same key.
        const transactionManager = auth0['transactionManager'];
        const getTransaction = transactionManager.get.bind(transactionManager);
        jest.spyOn(transactionManager, 'get').mockImplementationOnce(() => {
          const { audience, ...transaction } = getTransaction();
          return transaction;
        });

        switchToUser2();
        await loginWithRedirect(auth0, undefined, {
          token: { response: { refresh_token: 'rt_user2' } }
        });

        mockFetch.mockResolvedValueOnce(
          fetchResponse(true, {
            id_token: TEST_ID_TOKEN,
            access_token: TEST_ACCESS_TOKEN,
            expires_in: 86400
          })
        );
        await auth0.getTokenSilently({ cacheMode: 'off' });
        expect(refreshTokensSent()).toEqual(['rt_user2']);
      });
    });
  });
});
