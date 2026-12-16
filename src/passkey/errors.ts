export {
  PasskeyRegisterError,
  PasskeyChallengeError,
  PasskeyGetTokenError
} from '@auth0/auth0-auth-js';

/**
 * The error response behind a failed passkey request: an error code and its description.
 */
export interface PasskeyErrorResponse {
  /** The error code. */
  error: string;
  /** A description of the error. */
  error_description: string;
  /** A message about the error, when there is one. */
  message?: string;
}

/**
 * Thrown when a passkey operation fails in the browser, for example when WebAuthn is
 * not supported or the browser returns no credential. Errors that the browser itself
 * raises, such as the `NotAllowedError` when the user dismisses the prompt, are not wrapped
 * and reach the caller unchanged.
 */
export class PasskeyError extends Error {
  /** A code for the failure, such as `passkey_not_supported` or `passkey_cancelled`. */
  public readonly code: string;
  /** The underlying error response, if there is one. */
  public readonly cause?: PasskeyErrorResponse;

  /**
   * @param code - A code for the failure, such as `passkey_not_supported` or `passkey_cancelled`.
   * @param message - A description of the failure.
   * @param cause - The underlying error response, if there is one.
   */
  constructor(code: string, message: string, cause?: PasskeyErrorResponse) {
    super(message);
    this.name = 'PasskeyError';
    this.code = code;
    this.cause = cause;
    Object.setPrototypeOf(this, PasskeyError.prototype);
  }
}

