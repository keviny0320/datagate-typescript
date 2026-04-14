/**
 * Typed errors for Datagate API responses.
 */

/** Base error for all Datagate API errors. */
export class DatagateError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "DatagateError";
  }
}

/** 400 — bad input (e.g. missing required field, invalid filter). */
export class ValidationError extends DatagateError {
  constructor(message: string) {
    super(message, 400);
    this.name = "ValidationError";
  }
}

/** 401 — invalid or missing API key / access token. */
export class AuthenticationError extends DatagateError {
  constructor(message: string) {
    super(message, 401);
    this.name = "AuthenticationError";
  }
}

/** 402 — buyer balance too low to cover the query cost. */
export class InsufficientBalanceError extends DatagateError {
  constructor(
    message: string,
    public readonly balance: string,
    public readonly estimatedCost: string,
  ) {
    super(message, 402);
    this.name = "InsufficientBalanceError";
  }
}

/** 403 — wrong role or not authorized for this resource. */
export class ForbiddenError extends DatagateError {
  constructor(message: string) {
    super(message, 403);
    this.name = "ForbiddenError";
  }
}

/** 404 — resource not found. */
export class NotFoundError extends DatagateError {
  constructor(message: string) {
    super(message, 404);
    this.name = "NotFoundError";
  }
}

/** 409 — duplicate resource. */
export class ConflictError extends DatagateError {
  constructor(message: string) {
    super(message, 409);
    this.name = "ConflictError";
  }
}

/** 500 — unexpected server error. */
export class ServerError extends DatagateError {
  constructor(message: string) {
    super(message, 500);
    this.name = "ServerError";
  }
}
