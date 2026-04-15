# Datagate TypeScript SDK

TypeScript/Node.js client for the [Datagate](https://getdatagate.com) data marketplace API.

## Installation

```bash
npm install datagate
```

## Quick Start

```typescript
import { DatagateClient } from "datagate";

const client = new DatagateClient({ apiKey: "dg_live_..." });

// Discover available datasets
const datasets = await client.listDatasets();
for (const ds of datasets) {
  console.log(`${ds.name} — ${ds.price_per_chunk} ${ds.currency}/chunk`);
}

// Query across datasets
const response = await client.query({
  text: "machine learning transformers",
  datasetIds: datasets.filter((ds) => ds.queryable).map((ds) => ds.id),
  topK: 10,
});

for (const result of response.results) {
  console.log(`[${result.score.toFixed(4)}]`, result.metadata);
}
```

## Authentication

Get your API key from the [Datagate dashboard](https://platform.getdatagate.com). Pass it to the client:

```typescript
const client = new DatagateClient({ apiKey: "dg_live_..." });
```

JWT access tokens are also supported:

```typescript
const client = new DatagateClient({ accessToken: "eyJ..." });
```

## Metadata Filters

Filter query results using per-dataset metadata filters with MongoDB-style operators:

```typescript
const response = await client.query({
  text: "privacy regulations",
  datasetIds: ["ds-aaa", "ds-bbb"],
  filters: {
    "ds-aaa": { year: { $gte: 2023 } },
    "ds-bbb": { category: { $eq: "legal" } },
  },
});
```

Supported operators: `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$and`, `$or`.

Use `listDatasets()` to see each dataset's `metadata_schema` for available filter fields.

## Error Handling

```typescript
import {
  DatagateClient,
  AuthenticationError,
  InsufficientBalanceError,
} from "datagate";

try {
  const response = await client.query({ text: "...", datasetIds: ["..."] });
} catch (err) {
  if (err instanceof AuthenticationError) {
    console.error("Invalid API key");
  } else if (err instanceof InsufficientBalanceError) {
    console.error(`Balance too low: ${err.balance} (need ${err.estimatedCost})`);
  }
}
```

## Documentation

Full documentation at [docs.getdatagate.com](https://docs.getdatagate.com).

## MCP Server

For AI agent integration via MCP, see [@datagate/mcp](https://github.com/keviny0320/datagate-mcp-typescript).
# datagate-typescript
