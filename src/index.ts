/**
 * Datagate — TypeScript SDK for the Datagate data marketplace API.
 */

export { DatagateClient } from "./client.js";
export type { DatagateClientOptions, QueryOptions } from "./client.js";
export type { Dataset, QueryResponse, QueryResult } from "./types.js";
export {
  DatagateError,
  AuthenticationError,
  ConflictError,
  ForbiddenError,
  InsufficientBalanceError,
  NotFoundError,
  ServerError,
  ValidationError,
} from "./errors.js";
