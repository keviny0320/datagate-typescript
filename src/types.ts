/**
 * Response types for the Datagate API.
 */

/** A dataset visible to the buyer via discovery. */
export interface Dataset {
  id: string;
  seller_id: string;
  seller_name: string;
  name: string;
  description: string;
  /** 8 decimal places, e.g. "0.00100000" — always a string, never a number. */
  price_per_chunk: string;
  currency: string;
  visibility: "public" | "private";
  metadata_schema:
    | { name: string; type: string; description?: string }[]
    | null;
  queryable: boolean;
  subscribed: boolean;
  created_at: string;
  updated_at: string;
}

/** A single result chunk from a query. */
export interface QueryResult {
  dataset_id: string;
  id: string;
  score: number;
  metadata: Record<string, unknown>;
  /** Only present when datasets use different embedding models. */
  embedding_model?: string;
}

/** Response from POST /v1/query. */
export interface QueryResponse {
  query_id: string;
  results: QueryResult[];
  warnings: string[];
}
