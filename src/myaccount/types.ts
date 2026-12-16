import type { AuthorizationParams } from '../global';
import type {
  PasskeyCreationOptions,
  PasskeyCredentialResponse
} from '@auth0/auth0-auth-js';

// ─── Connected Accounts ──────────────────────────────────────────────────────

/**
 * The request to start connecting the user's account with an external identity provider.
 */
export interface ConnectRequest {
  /** The name of the connection to link the account with, for example `google-oauth2`. */
  connection: string;
  /** The scopes to request from the identity provider. */
  scopes?: string[];
  /** The URI to redirect to after the connection process completes. */
  redirect_uri: string;
  /** An opaque value used to maintain state between the request and the callback. */
  state?: string;
  /** The PKCE code challenge derived from the code verifier. */
  code_challenge?: string;
  /** The method used to derive the code challenge. Required when `code_challenge` is provided. */
  code_challenge_method?: 'S256';
  /** Authorization parameters sent to the identity provider during the authorization request. */
  authorization_params?: AuthorizationParams;
}

/**
 * The response to a request to start connecting an account.
 */
export interface ConnectResponse {
  /** The base URI to start the account connection flow. */
  connect_uri: string;
  /** The identifier of the authentication session. Send it when you complete the connection. */
  auth_session: string;
  /** The parameters to use with the connect URI. */
  connect_params: {
    /** The ticket identifier to use with the connect URI. */
    ticket: string;
  };
  /** The number of seconds until the ticket expires. */
  expires_in: number;
}

/**
 * The request to complete a connection that was started earlier.
 */
export interface CompleteRequest {
  /** The identifier of the authentication session, from the connect response. */
  auth_session: string;
  /** The authorization code returned from the connect flow. */
  connect_code: string;
  /** The redirect URI used in the original connect request. */
  redirect_uri: string;
  /** The PKCE code verifier. */
  code_verifier?: string;
}

/**
 * The connected account created when a connection is completed.
 */
export interface CompleteResponse {
  /** The unique identifier of the connected account. */
  id: string;
  /** The name of the connection. */
  connection: string;
  /** The access type, always `offline`. */
  access_type: 'offline';
  /** The scopes that were granted. */
  scopes?: string[];
  /** The date and time the connected account was created, as an ISO date string. */
  created_at: string;
  /** The date and time the refresh token expires, as an ISO date string. Optional. */
  expires_at?: string;
}

// ─── Error ───────────────────────────────────────────────────────────────────

/**
 * The error response returned by the My Account API.
 */
export interface ErrorResponse {
  /** The type of the error. */
  type: string;
  /** The HTTP status code of the response. */
  status: number;
  /** A short summary of the error. */
  title: string;
  /** A description of this occurrence of the error. */
  detail: string;
  /** The validation problems, when the request was invalid. */
  validation_errors?: {
    /** A description of the validation problem. */
    detail: string;
    /** The name of the invalid field. */
    field?: string;
    /** A pointer to the invalid value in the request. */
    pointer?: string;
    /** The part of the request that caused the problem. */
    source?: string;
  }[];
}

// ─── Factors ─────────────────────────────────────────────────────────────────

/**
 * The type of an authentication method, also called a factor.
 */
export type AuthenticationMethodType =
  | 'passkey'
  | 'password'
  | 'phone'
  | 'totp'
  | 'email'
  | 'push-notification'
  | 'recovery-code'
  | 'webauthn-platform'
  | 'webauthn-roaming';

/**
 * A factor that is enabled for the tenant and available for the user to enroll.
 */
export interface Factor {
  /** The type of the factor. */
  type: AuthenticationMethodType;
  /** Whether the factor is used as a primary factor, a secondary factor, or both. */
  usage?: ('primary' | 'secondary')[];
}

// ─── Authentication Methods ───────────────────────────────────────────────────

interface AuthenticationMethodBase {
  /** The unique identifier of the authentication method. */
  id: string;
  /** The date and time the authentication method was created. */
  created_at: string;
  /** Whether the authentication method is used as a primary factor, a secondary factor, or both. */
  usage: ('primary' | 'secondary')[];
}

interface AuthenticationMethodWithMetadata extends AuthenticationMethodBase {
  /** Whether the authentication method is confirmed. */
  confirmed: boolean;
  /** The friendly name of the authentication method. */
  name?: string;
  /** The date and time the authentication method was last used. */
  last_auth_at?: string;
}

interface WebAuthnAuthenticationMethodBase
  extends AuthenticationMethodWithMetadata {
  /** The ID of the credential. */
  key_id?: string;
  /** The public key. */
  public_key?: string;
}

/**
 * A passkey that the user enrolled.
 */
export interface PasskeyAuthenticationMethod extends AuthenticationMethodBase {
  /** The type of authentication method, always `passkey`. */
  type: 'passkey';
  /** The ID of the credential. */
  key_id: string;
  /** The public key. */
  public_key: string;
  /** The credential device type: bound to one device, or synced across devices. */
  credential_device_type: 'single_device' | 'multi_device';
  /** Whether the credential was backed up. */
  credential_backed_up: boolean;
  /** The ID of the user identity linked with the authentication method. */
  identity_user_id: string;
  /** The user handle of the user identity. */
  user_handle: string;
  /** The transports clients use to communicate with the authenticator. */
  transports?: string[];
  /** The user agent of the browser used to create the passkey. */
  user_agent?: string;
  /** The Authenticator Attestation Globally Unique Identifier (AAGUID). */
  aaguid?: string;
  /** The Relying Party identifier. */
  relying_party_id?: string;
  /** The date and time the authentication method was last used. */
  last_auth_at?: string;
}

/**
 * A WebAuthn authenticator built into the user's device, such as a fingerprint reader.
 */
export interface WebAuthnPlatformAuthenticationMethod
  extends WebAuthnAuthenticationMethodBase {
  /** The type of authentication method, always `webauthn-platform`. */
  type: 'webauthn-platform';
}

/**
 * A WebAuthn authenticator the user carries separately, such as a security key.
 */
export interface WebAuthnRoamingAuthenticationMethod
  extends WebAuthnAuthenticationMethodBase {
  /** The type of authentication method, always `webauthn-roaming`. */
  type: 'webauthn-roaming';
}

/**
 * A phone number that receives one-time codes by text message or voice call.
 */
export interface PhoneAuthenticationMethod
  extends AuthenticationMethodWithMetadata {
  /** The type of authentication method, always `phone`. */
  type: 'phone';
  /** The phone number that verification codes are sent to. */
  phone_number: string;
  /** How verification codes are sent: by text message or by voice call. */
  preferred_authentication_method: 'sms' | 'voice';
}

/**
 * An email address that receives one-time codes.
 */
export interface EmailAuthenticationMethod
  extends AuthenticationMethodWithMetadata {
  /** The type of authentication method, always `email`. */
  type: 'email';
  /** The email address that verification messages are sent to. */
  email: string;
}

/**
 * The user's password.
 */
export interface PasswordAuthenticationMethod extends AuthenticationMethodBase {
  /** The type of authentication method, always `password`. */
  type: 'password';
  /** The ID of the user identity linked with the authentication method. */
  identity_user_id: string;
  /** The date the password was last reset. */
  last_password_reset?: string;
}

/**
 * A time-based one-time password (TOTP) authenticator app.
 */
export interface TotpAuthenticationMethod
  extends AuthenticationMethodWithMetadata {
  /** The type of authentication method, always `totp`. */
  type: 'totp';
}

/**
 * A push notification authenticator, such as the Auth0 Guardian app.
 */
export interface PushNotificationAuthenticationMethod
  extends AuthenticationMethodWithMetadata {
  /** The type of authentication method, always `push-notification`. */
  type: 'push-notification';
}

/**
 * A recovery code the user can use when the other factors are unavailable.
 * It has the common authentication method fields, `id`, `created_at`, `usage`,
 * `confirmed` and `last_auth_at`, but no `name`.
 */
export interface RecoveryCodeAuthenticationMethod
  extends Omit<AuthenticationMethodWithMetadata, 'name'> {
  /** The type of authentication method, always `recovery-code`. */
  type: 'recovery-code';
}

/**
 * An authentication method of the user. Use `type` to tell which one it is.
 */
export type AuthenticationMethod =
  | PasskeyAuthenticationMethod
  | WebAuthnPlatformAuthenticationMethod
  | WebAuthnRoamingAuthenticationMethod
  | PhoneAuthenticationMethod
  | EmailAuthenticationMethod
  | PasswordAuthenticationMethod
  | TotpAuthenticationMethod
  | PushNotificationAuthenticationMethod
  | RecoveryCodeAuthenticationMethod;

/**
 * The fields you can change on an authentication method.
 */
export interface UpdateAuthenticationMethodRequest {
  /** The friendly name of the authentication method. */
  name?: string;
  /** Only valid when updating a phone authentication method. */
  preferred_authentication_method?: 'sms' | 'voice';
}

// ─── Enrollment Challenge Options ────────────────────────────────────────────

/**
 * The options to start enrolling a passkey.
 */
export interface PasskeyEnrollmentChallengeOptions {
  /** The type of authentication method, always `passkey`. */
  type: 'passkey';
  /** The name of the database connection. */
  connection?: string;
  /** The identity provider user ID. */
  identity_user_id?: string;
}

/**
 * The options to start enrolling a phone number.
 */
export interface PhoneEnrollmentChallengeOptions {
  /** The type of authentication method, always `phone`. */
  type: 'phone';
  /** The phone number to send verification codes to. */
  phone_number: string;
  /** How to send verification codes: by text message or by voice call. */
  preferred_authentication_method?: 'sms' | 'voice';
}

/**
 * The options to start enrolling an email address.
 */
export interface EmailEnrollmentChallengeOptions {
  /** The type of authentication method, always `email`. */
  type: 'email';
  /** The email address to send one-time codes to. */
  email: string;
}

/**
 * The options to start enrolling a TOTP authenticator app.
 */
export interface TotpEnrollmentChallengeOptions {
  /** The type of authentication method, always `totp`. */
  type: 'totp';
}

/**
 * The options to start enrolling a push notification authenticator.
 */
export interface PushNotificationEnrollmentChallengeOptions {
  /** The type of authentication method, always `push-notification`. */
  type: 'push-notification';
}

/**
 * The options to start enrolling a recovery code.
 */
export interface RecoveryCodeEnrollmentChallengeOptions {
  /** The type of authentication method, always `recovery-code`. */
  type: 'recovery-code';
}

/**
 * The options to start setting a password.
 */
export interface PasswordEnrollmentChallengeOptions {
  /** The type of authentication method, always `password`. */
  type: 'password';
  /** The name of the database connection. */
  connection?: string;
  /** The identity provider user ID. */
  identity_user_id?: string;
}

/**
 * The options to start enrolling an authentication method. Use `type` to choose which one.
 */
export type EnrollmentChallengeOptions =
  | PasskeyEnrollmentChallengeOptions
  | PhoneEnrollmentChallengeOptions
  | EmailEnrollmentChallengeOptions
  | TotpEnrollmentChallengeOptions
  | PushNotificationEnrollmentChallengeOptions
  | RecoveryCodeEnrollmentChallengeOptions
  | PasswordEnrollmentChallengeOptions;

// ─── Enrollment Challenge Response ───────────────────────────────────────────

interface EnrollmentChallengeBaseResponse {
  /** The unique identifier of the authentication method. */
  id: string;
  /** The URL of the authentication method. Pass it back when you verify the enrollment. */
  location: string;
  /** The unique session identifier for the enrollment. Pass it back when you verify the enrollment. */
  auth_session: string;
}

/**
 * The response to starting a passkey enrollment.
 */
export interface PasskeyEnrollmentChallengeResponse
  extends EnrollmentChallengeBaseResponse {
  /** The type of authentication method, always `passkey`. */
  type: 'passkey';
  /** The options to pass to the browser to create the passkey. */
  authn_params_public_key: PasskeyCreationOptions;
}

/**
 * The response to starting a phone enrollment. A one-time code is sent to the phone number.
 */
export interface PhoneEnrollmentChallengeResponse
  extends EnrollmentChallengeBaseResponse {
  /** The type of authentication method, always `phone`. */
  type: 'phone';
}

/**
 * The response to starting an email enrollment. A one-time code is sent to the email address.
 */
export interface EmailEnrollmentChallengeResponse
  extends EnrollmentChallengeBaseResponse {
  /** The type of authentication method, always `email`. */
  type: 'email';
}

/**
 * The response to starting a TOTP enrollment. It carries the data for the authenticator app.
 */
export interface TotpEnrollmentChallengeResponse
  extends EnrollmentChallengeBaseResponse {
  /** The type of authentication method, always `totp`. */
  type: 'totp';
  /** The URI for the QR code to be scanned by the authenticator app. */
  barcode_uri: string;
  /** The code to enter in the authenticator app by hand, when the QR code cannot be used. */
  manual_input_code?: string;
}

/**
 * The response to starting a push notification enrollment. It carries the data for the authenticator app.
 */
export interface PushNotificationEnrollmentChallengeResponse
  extends EnrollmentChallengeBaseResponse {
  /** The type of authentication method, always `push-notification`. */
  type: 'push-notification';
  /** The URI for the QR code to be scanned by the authenticator app. */
  barcode_uri: string;
  /** The code to enter in the authenticator app by hand, when the QR code cannot be used. */
  manual_input_code?: string;
}

/**
 * The response to starting a recovery code enrollment. It carries the new recovery code.
 */
export interface RecoveryCodeEnrollmentChallengeResponse
  extends EnrollmentChallengeBaseResponse {
  /** The type of authentication method, always `recovery-code`. */
  type: 'recovery-code';
  /** The recovery code value. */
  recovery_code: string;
}

/**
 * The password rules of the connection.
 */
export interface PasswordPolicy {
  /** The password complexity requirements. */
  complexity: {
    /** The minimum password length. */
    min_length: number;
    /** The character types that are required. */
    character_types: ('uppercase' | 'lowercase' | 'number' | 'special')[];
    /** How the character types are enforced: all of them, or three of the four. */
    character_type_rule: 'all' | 'three_of_four';
    /** Whether three or more consecutive identical characters are allowed. */
    identical_characters: 'allow' | 'block';
    /** Whether sequential characters are allowed. */
    sequential_characters: 'allow' | 'block';
    /** What happens when the password exceeds the maximum length: it is truncated, or an error is returned. */
    max_length_exceeded: 'truncate' | 'error';
  };
  /** The settings for blocking personal information in passwords. */
  profile_data: {
    /** Whether personal information, such as the name or email, is blocked in passwords. */
    active: boolean;
    /** The user profile fields to block from passwords. */
    blocked_fields: string[];
  };
  /** The password history settings. */
  history: {
    /** Whether password history is enforced. */
    active: boolean;
    /** The number of previous passwords that cannot be reused. */
    size: number;
  };
  /** The dictionary checking settings, which block weak or banned passwords. */
  dictionary: {
    /** Whether dictionary checking is enabled. */
    active: boolean;
    /** The default dictionary used for checking weak passwords. */
    default: 'en_10k' | 'en_100k';
  };
}

/**
 * The response to starting a password change. It carries the password policy to validate the new password against.
 */
export interface PasswordEnrollmentChallengeResponse
  extends EnrollmentChallengeBaseResponse {
  /** The type of authentication method, always `password`. */
  type: 'password';
  /** The password policy of the connection. */
  policy: PasswordPolicy;
}

/**
 * The response to starting the enrollment of an authentication method. Use `type` to tell which one it is.
 */
export type EnrollmentChallengeResponse =
  | PasskeyEnrollmentChallengeResponse
  | PhoneEnrollmentChallengeResponse
  | EmailEnrollmentChallengeResponse
  | TotpEnrollmentChallengeResponse
  | PushNotificationEnrollmentChallengeResponse
  | RecoveryCodeEnrollmentChallengeResponse
  | PasswordEnrollmentChallengeResponse;

// ─── User Profile ─────────────────────────────────────────────────────────────

/**
 * This API is currently in [Beta](https://auth0.com/docs/troubleshoot/product-lifecycle/product-release-stages#beta) and might change before General Availability.
 */
export interface ProfileFieldPolicy {
  /** Whether the field can only be read, or also written. */
  access: 'read_only' | 'read_write';
  /** Where the value of the field comes from: the user, the identity provider or the system. */
  source: 'user' | 'idp' | 'system';
  /** Why the field has this access, when there is a reason to give. */
  reason?: string;
}

/**
 * This API is currently in [Beta](https://auth0.com/docs/troubleshoot/product-lifecycle/product-release-stages#beta) and might change before General Availability.
 */
export interface UserProfile {
  /** Read-only. The unique identifier of the user. */
  user_id?: string;
  /** The date and time the user was created. */
  created_at?: string;
  /** The date and time the user was last updated. */
  updated_at?: string;
  /** The given name, first name or forename of the user. */
  given_name?: string;
  /** The family name, last name or surname of the user. */
  family_name?: string;
  /** The name of the user. */
  name?: string;
  /** The preferred nickname or alias of the user. */
  nickname?: string;
  /** The URL of the picture, photo or avatar of the user. */
  picture?: string;
  /** Read-only. The email address of the user. */
  email?: string;
  /** Read-only. Whether the email address of the user has been verified. */
  email_verified?: boolean;
  /** Read-only. The phone number of the user. */
  phone_number?: string;
  /** Read-only. Whether the phone number of the user has been verified. */
  phone_verified?: boolean;
  /** Read-only. The username of the user. */
  username?: string;
  /** The access policy of each profile field: whether it can be read or written, and where it comes from. */
  profile_policy?: Record<string, ProfileFieldPolicy>;
}

/**
 * This API is currently in [Beta](https://auth0.com/docs/troubleshoot/product-lifecycle/product-release-stages#beta) and might change before General Availability.
 */
export interface GetUserProfileOptions {
  /** The profile fields to include or exclude. */
  fields?: string[];
  /** Whether `fields` are the fields to include (`true`) or to exclude (`false`). */
  includeFields?: boolean;
}

/**
 * This API is currently in [Beta](https://auth0.com/docs/troubleshoot/product-lifecycle/product-release-stages#beta) and might change before General Availability.
 */
export interface UpdateUserProfileRequest {
  /** The given name, first name or forename of the user. */
  given_name?: string;
  /** The family name, last name or surname of the user. */
  family_name?: string;
  /** The name of the user. */
  name?: string;
  /** The preferred nickname or alias of the user. */
  nickname?: string;
  /** The URL of the picture, photo or avatar of the user. */
  picture?: string;
}

// ─── Enrollment Verify ────────────────────────────────────────────────────────

interface EnrollmentVerifyBaseOptions {
  /** The URL of the authentication method, from the enrollment response. */
  location: string;
  /** The unique session identifier for the enrollment, from the enrollment response. */
  auth_session: string;
}

/**
 * The options to confirm a passkey enrollment.
 */
export interface PasskeyEnrollmentVerifyOptions
  extends EnrollmentVerifyBaseOptions {
  /** The type of authentication method, always `passkey`. */
  type: 'passkey';
  /** The credential created by the browser. */
  authn_response: PasskeyCredentialResponse;
}

/**
 * The options to confirm a phone enrollment.
 */
export interface PhoneEnrollmentVerifyOptions
  extends EnrollmentVerifyBaseOptions {
  /** The type of authentication method, always `phone`. */
  type: 'phone';
  /** The one-time code sent to the phone number. */
  otp_code: string;
}

/**
 * The options to confirm an email enrollment.
 */
export interface EmailEnrollmentVerifyOptions
  extends EnrollmentVerifyBaseOptions {
  /** The type of authentication method, always `email`. */
  type: 'email';
  /** The one-time code sent to the email address. */
  otp_code: string;
}

/**
 * The options to confirm a TOTP enrollment.
 */
export interface TotpEnrollmentVerifyOptions
  extends EnrollmentVerifyBaseOptions {
  /** The type of authentication method, always `totp`. */
  type: 'totp';
  /** The one-time code from the authenticator app. */
  otp_code: string;
}

/**
 * The options to confirm a push notification enrollment.
 */
export interface PushNotificationEnrollmentVerifyOptions
  extends EnrollmentVerifyBaseOptions {
  /** The type of authentication method, always `push-notification`. */
  type: 'push-notification';
}

/**
 * The options to confirm a recovery code enrollment.
 */
export interface RecoveryCodeEnrollmentVerifyOptions
  extends EnrollmentVerifyBaseOptions {
  /** The type of authentication method, always `recovery-code`. */
  type: 'recovery-code';
}

/**
 * The options to confirm a password change.
 */
export interface PasswordEnrollmentVerifyOptions
  extends EnrollmentVerifyBaseOptions {
  /** The type of authentication method, always `password`. */
  type: 'password';
  /** The new password to set for the user. */
  new_password: string;
}

/**
 * The options to confirm the enrollment of an authentication method. Use `type` to choose which one.
 */
export type EnrollmentVerifyOptions =
  | PasskeyEnrollmentVerifyOptions
  | PhoneEnrollmentVerifyOptions
  | EmailEnrollmentVerifyOptions
  | TotpEnrollmentVerifyOptions
  | PushNotificationEnrollmentVerifyOptions
  | RecoveryCodeEnrollmentVerifyOptions
  | PasswordEnrollmentVerifyOptions;
