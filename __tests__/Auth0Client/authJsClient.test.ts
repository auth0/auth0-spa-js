import { AuthClient } from '@auth0/auth0-auth-js';
import { Auth0Client } from '../../src/Auth0Client';
import { TEST_CLIENT_ID } from '../constants';

// Pass through to the real client, so the options it receives can be checked
// and it still validates them as it would in an app.
jest.mock('@auth0/auth0-auth-js', () => {
  const actual = jest.requireActual('@auth0/auth0-auth-js');
  return {
    ...actual,
    AuthClient: jest.fn(options => new actual.AuthClient(options))
  };
});

const mockAuthClient = AuthClient as unknown as jest.Mock;
const mockWindow = <any>global;

describe('Auth0Client', () => {
  describe('auth-js client', () => {
    beforeEach(() => {
      // The Auth0Client constructor requires window.crypto with subtle.
      mockWindow.crypto = { subtle: {}, getRandomValues: () => '123' };
      mockAuthClient.mockClear();
    });

    it.each([
      ['http://localhost', true],
      ['http://127.0.0.1:3000', true],
      ['https://localhost', false],
      ['localhost', false],
      ['tenant.auth0.com', false]
    ])('sets allowInsecureRequests for %s to %s', (domain, expected) => {
      new Auth0Client({ domain, clientId: TEST_CLIENT_ID });

      expect(mockAuthClient).toHaveBeenCalledTimes(1);
      expect(mockAuthClient).toHaveBeenCalledWith(
        expect.objectContaining({
          domain,
          clientId: TEST_CLIENT_ID,
          allowInsecureRequests: expected
        })
      );
    });
  });
});
