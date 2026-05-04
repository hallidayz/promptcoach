/**
 * Static Bedrock on-demand list prices (USD per 1M tokens) for comparison only.
 * Override via data/bedrock-pricing.json or AWS Price List refresh when mapped.
 * Verify against https://aws.amazon.com/bedrock/pricing/
 */

export const STATIC_BEDROCK_MODELS = [
  {
    modelId: "us.anthropic.claude-3-5-haiku-20241022-v1:0",
    displayName: "Claude 3.5 Haiku",
    tier: "Haiku",
    inPerMillionUSD: 0.8,
    outPerMillionUSD: 4.0,
  },
  {
    modelId: "anthropic.claude-3-5-haiku-20241022-v1:0",
    displayName: "Claude 3.5 Haiku",
    tier: "Haiku",
    inPerMillionUSD: 0.8,
    outPerMillionUSD: 4.0,
  },
  {
    modelId: "us.anthropic.claude-haiku-4-5-20251001-v1:0",
    displayName: "Claude Haiku 4.5",
    tier: "Haiku",
    inPerMillionUSD: 1.0,
    outPerMillionUSD: 5.0,
  },
  {
    modelId: "us.anthropic.claude-sonnet-4",
    displayName: "Claude Sonnet 4",
    tier: "Sonnet",
    inPerMillionUSD: 3.0,
    outPerMillionUSD: 15.0,
  },
  {
    modelId: "anthropic.claude-sonnet-4-5-20250929-v1:0",
    displayName: "Claude Sonnet 4.5",
    tier: "Sonnet",
    inPerMillionUSD: 3.0,
    outPerMillionUSD: 15.0,
  },
  {
    modelId: "us.anthropic.claude-sonnet-4-6",
    displayName: "Claude Sonnet 4.6",
    tier: "Sonnet",
    inPerMillionUSD: 3.0,
    outPerMillionUSD: 15.0,
  },
  {
    modelId: "anthropic.claude-opus-4-7",
    displayName: "Claude Opus 4.7",
    tier: "Opus",
    inPerMillionUSD: 15.0,
    outPerMillionUSD: 75.0,
  },
];

export function getStaticModels() {
  return STATIC_BEDROCK_MODELS.map((m) => ({ ...m, source: "static" }));
}

/**
 * Merge snapshot file models over static by modelId (override in/out only).
 */
export function mergeSnapshot(snapshot, staticModels = getStaticModels()) {
  const map = new Map(staticModels.map((m) => [m.modelId, { ...m }]));
  if (snapshot?.models && Array.isArray(snapshot.models)) {
    for (const row of snapshot.models) {
      if (!row?.modelId) continue;
      const cur = map.get(row.modelId) || {
        modelId: row.modelId,
        displayName: row.displayName || row.modelId,
        tier: row.tier || "—",
        inPerMillionUSD: row.inPerMillionUSD ?? 0,
        outPerMillionUSD: row.outPerMillionUSD ?? 0,
        source: "snapshot",
      };
      if (row.inPerMillionUSD != null) cur.inPerMillionUSD = row.inPerMillionUSD;
      if (row.outPerMillionUSD != null) cur.outPerMillionUSD = row.outPerMillionUSD;
      if (row.displayName) cur.displayName = row.displayName;
      if (row.tier) cur.tier = row.tier;
      cur.source = map.has(row.modelId) ? "snapshot+static" : "snapshot";
      map.set(row.modelId, cur);
    }
  }
  return [...map.values()];
}

export function estimateUsd(inTokens, outTokens, inPerM, outPerM) {
  return (inTokens / 1_000_000) * inPerM + (outTokens / 1_000_000) * outPerM;
}
