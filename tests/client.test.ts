import { describe, it, expect, vi, beforeEach } from "vitest";
import { DatagateClient } from "../src/client.js";
import {
  AuthenticationError,
  InsufficientBalanceError,
  NotFoundError,
  ValidationError,
} from "../src/errors.js";

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

function mockResponse(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: `Status ${status}`,
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
  };
}

describe("DatagateClient", () => {
  let client: DatagateClient;

  beforeEach(() => {
    client = new DatagateClient({
      apiKey: "dg_live_test",
      baseUrl: "http://localhost:8080",
    });
    mockFetch.mockReset();
  });

  describe("constructor", () => {
    it("requires a credential", () => {
      expect(() => new DatagateClient({})).toThrow(
        "Either apiKey or accessToken is required",
      );
    });

    it("accepts apiKey", () => {
      expect(new DatagateClient({ apiKey: "dg_live_test" })).toBeDefined();
    });

    it("accepts accessToken", () => {
      expect(new DatagateClient({ accessToken: "eyJ..." })).toBeDefined();
    });
  });

  describe("listDatasets", () => {
    it("returns typed datasets", async () => {
      const mockData = [
        {
          id: "ds-1",
          seller_id: "seller-1",
          seller_name: "Jane",
          name: "Test Dataset",
          description: "A test dataset",
          price_per_chunk: "0.00100000",
          currency: "USD",
          visibility: "public",
          metadata_schema: [
            { name: "year", type: "number", description: "Year" },
          ],
          queryable: true,
          subscribed: false,
          created_at: "2024-01-01T00:00:00Z",
          updated_at: "2024-01-01T00:00:00Z",
        },
      ];

      mockFetch.mockResolvedValueOnce(mockResponse(200, mockData));
      const datasets = await client.listDatasets();

      expect(datasets).toHaveLength(1);
      expect(datasets[0].id).toBe("ds-1");
      expect(datasets[0].name).toBe("Test Dataset");
      expect(datasets[0].price_per_chunk).toBe("0.00100000");
      expect(datasets[0].queryable).toBe(true);
      expect(datasets[0].metadata_schema?.[0].name).toBe("year");
    });
  });

  describe("query", () => {
    it("returns typed response", async () => {
      const mockData = {
        query_id: "q-1",
        results: [
          {
            dataset_id: "ds-1",
            id: "vec-123",
            score: 0.95,
            metadata: { title: "Test", year: 2023 },
          },
        ],
        warnings: [],
      };

      mockFetch.mockResolvedValueOnce(mockResponse(200, mockData));
      const response = await client.query({
        text: "machine learning",
        datasetIds: ["ds-1"],
      });

      expect(response.query_id).toBe("q-1");
      expect(response.results).toHaveLength(1);
      expect(response.results[0].score).toBe(0.95);
      expect(response.results[0].metadata.title).toBe("Test");
      expect(response.results[0].embedding_model).toBeUndefined();
      expect(response.warnings).toEqual([]);
    });

    it("rejects no text or vector", async () => {
      await expect(client.query({ datasetIds: ["ds-1"] })).rejects.toThrow(
        "Either text or vector is required",
      );
    });

    it("rejects both text and vector", async () => {
      await expect(
        client.query({ text: "test", vector: [0.1], datasetIds: ["ds-1"] }),
      ).rejects.toThrow("Provide text or vector, not both");
    });

    it("sends filters in request body", async () => {
      mockFetch.mockResolvedValueOnce(
        mockResponse(200, { query_id: "q-1", results: [] }),
      );

      await client.query({
        text: "test",
        datasetIds: ["ds-1"],
        filters: { "ds-1": { year: { $gte: 2023 } } },
      });

      const [, fetchOptions] = mockFetch.mock.calls[0];
      const body = JSON.parse(fetchOptions.body);
      expect(body.filters).toEqual({ "ds-1": { year: { $gte: 2023 } } });
    });
  });

  describe("error handling", () => {
    it("401 throws AuthenticationError", async () => {
      mockFetch.mockResolvedValueOnce(
        mockResponse(401, { error: "invalid api key" }),
      );
      await expect(client.listDatasets()).rejects.toThrow(AuthenticationError);
    });

    it("402 throws InsufficientBalanceError with details", async () => {
      mockFetch.mockResolvedValueOnce(
        mockResponse(402, {
          error: "insufficient balance",
          balance: "0.50000000",
          estimated_cost: "1.00000000",
        }),
      );

      try {
        await client.query({ text: "test", datasetIds: ["ds-1"] });
        expect.fail("should have thrown");
      } catch (err) {
        expect(err).toBeInstanceOf(InsufficientBalanceError);
        const e = err as InsufficientBalanceError;
        expect(e.balance).toBe("0.50000000");
        expect(e.estimatedCost).toBe("1.00000000");
      }
    });

    it("400 throws ValidationError", async () => {
      mockFetch.mockResolvedValueOnce(
        mockResponse(400, { error: "dataset_ids is required" }),
      );
      await expect(client.listDatasets()).rejects.toThrow(ValidationError);
    });

    it("404 throws NotFoundError", async () => {
      mockFetch.mockResolvedValueOnce(
        mockResponse(404, { error: "not found" }),
      );
      await expect(client.listDatasets()).rejects.toThrow(NotFoundError);
    });
  });
});
