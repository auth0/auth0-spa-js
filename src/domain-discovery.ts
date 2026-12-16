import {
  isFederatedDomain as _isFederatedDomain,
  IsFederatedDomainOptions
} from '@auth0/auth0-auth-js';
import { DEFAULT_AUTH0_CLIENT } from './constants';

export type { IsFederatedDomainOptions };

/**
 * Checks whether an email domain is managed for enterprise SSO on the given Auth0 tenant,
 * either through a connection that lists it as a domain or through an organization that
 * makes it discoverable. The tenant must have domain discovery enabled, otherwise Auth0
 * rejects the lookup and the result is `false`.
 * Wraps the auth-js primitive to inject spa-js telemetry by default.
 *
 * @param auth0Domain - Tenant domain, e.g. 'tenant.auth0.com'. A leading 'https://' or 'http://' is stripped automatically.
 * @param emailDomain - The email domain to check, e.g. 'acme.com'.
 * @param options - Optional settings, such as a custom `fetch` implementation. Telemetry is on by default.
 * @returns `true` if the email domain is managed for enterprise SSO on the tenant. It resolves to `false` otherwise, including when the tenant has not enabled domain discovery, or when the lookup fails or is rate limited, and it does not reject.
 */
export function isFederatedDomain(
  auth0Domain: string,
  emailDomain: string,
  options?: IsFederatedDomainOptions
): Promise<boolean> {
  const bare = auth0Domain.replace(/^https?:\/\//i, '').toLowerCase();
  return _isFederatedDomain(bare, emailDomain.toLowerCase(), {
    ...options,
    telemetry: options?.telemetry ?? DEFAULT_AUTH0_CLIENT
  });
}
