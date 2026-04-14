/**
 * Datagate API client.
 */

import {
  AuthenticationError,
  ConflictError,
  DatagateError,
  ForbiddenError,
  InsufficientBalanceError,
  NotFoundError,
  ServerError,
  ValidationError,
} from "./errors.js";
import type { Dataset, QueryResponse, QueryResult } from "./types.js";

const STATUS_MAP: Record<number, new (message: string) => DatagateError> = {
  400: ValidationError,
  401: AuthenticationError,
  403: ForbiddenError,
  404: NotFoundError,
  409: ConflictError,
};

export interface DatagateClientOptions {
  /** API key (dg_live_...). Provide this or accessToken. */
  apiKey?: string;
  /** JWT access token. Provide this or apiKey. */
  accessToken?: string;
  /** API base URL. Defaults to "https://api.getdatagate.com". */
  baseUrl?: string;
  /** Request timeout in milliseconds. Defaults to 30000. */
  timeout?: number;
}

export interface QueryOptions {
  /** Natural language search query. Provide this or vector. */
  text?: string;
  /** Pre-computed embedding vector. Provide this or text. */
  vector?: number[];
  /** Dataset IDs to search. */
  datasetIds: string[];
  /** Max results (default 10, max 100). */
  topK?: number;
  /** Per-dataset metadata filters using MongoDB-style operators. */
  filters?: Record<string, unknown>;
}

export class DatagateClient {
  private baseUrl: string;
  private headers: Record<string, string>;
  private timeout: number;

  constructor(options: DatagateClientOptions) {
    const { apiKey, accessToken, baseUrl, timeout } = options;

    if (!apiKey && !accessToken) {
      throw new Error("Either apiKey or accessToken is required");
    }

    const credential = apiKey ?? accessToken;
    this.baseUrl = (baseUrl ?? "https://api.getdatagate.com").replace(/\/+$/, "");
    this.timeout = timeout ?? 30_000;
    this.headers = {
      Authorization: `Bearer ${credential}`,
      "Content-Type": "application/json",
    };
  }

  // ------------------------------------------------------------------
  // API methods
  // ------------------------------------------------------------------

  /**
   * Discover all datasets visible to this buyer.
   *
   * Returns public datasets and any private datasets the buyer has
   * been granted access to. Use this to find dataset IDs and learn
   * what metadata filters are available.
   */
  async listDatasets(): Promise<Dataset[]> {
    return this.request<Dataset[]>("GET", "/v1/datasets/discover");
  }

  /**
   * Query across one or more datasets.
   *
   * Provide either `text` (natural language — the server handles
   * embedding) or `vector` (pre-computed embedding). Never both.
   */
  async query(options: QueryOptions): Promise<QueryResponse> {
    const { text, vector, datasetIds, topK, filters } = options;

    if (!text && !vector) {
      throw new Error("Either text or vector is required");
    }
    if (text && vector) {
      throw new Error("Provide text or vector, not both");
    }

    const body: Record<string, unknown> = {
      dataset_ids: datasetIds,
      top_k: topK ?? 10,
    };
    if (text !== undefined) body.query = text;
    if (vector !== undefined) body.vector = vector;
    if (filters !== undefined) body.filters = filters;

    const raw = await this.request<{
      query_id: string;
      results: Array<{
        dataset_id: string;
        id: string;
        score: number;
        metadata: Record<string, unknown>;
        embedding_model?: string;
      }>;
      warnings?: string[];
    }>("POST", "/v1/query", body);

    return {
      query_id: raw.query_id,
      results: raw.results ?? [],
      warnings: raw.warnings ?? [],
    };
  }

  // ------------------------------------------------------------------
  // Internal
  // ------------------------------------------------------------------

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeout);

    try {
      const resp = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: this.headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      if (!resp.ok) {
        await this.handleError(resp);
      }

      return (await resp.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  private async handleError(resp: Response): Promise<never> {
    let message: string;
    let body: Record<string, unknown> = {};

    try {
      body = (await resp.json()) as Record<string, unknown>;
      message = (body.error as string) ?? resp.statusText;
    } catch {
      message = await resp.text();
    }

    // 402 has extra fields
    if (resp.status === 402) {
      throw new InsufficientBalanceError(
        message,
        (body.balance as string) ?? "",
        (body.estimated_cost as string) ?? "",
      );
    }

    // 500+
    if (resp.status >= 500) {
      throw new ServerError(message);
    }

    // Known client errors
    const ErrorClass = STATUS_MAP[resp.status];
    if (ErrorClass) {
      throw new ErrorClass(message);
    }

    throw new DatagateError(message, resp.status);
  }
}
