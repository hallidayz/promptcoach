import fs from "fs";
import path from "path";
import { mergeSnapshot, getStaticModels } from "../../../lib/bedrockPricing";
import { requireAccessCookie } from "../../../lib/requireAccessCookie";

export const dynamic = "force-dynamic";

let lastAwsProbeAt = null;

export async function GET(request) {
  const denied = requireAccessCookie(request);
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const refresh = searchParams.get("refresh") === "1";

  let warning = null;
  let retrievedAt = new Date().toISOString();
  let snapshot = null;

  try {
    const filePath = path.join(process.cwd(), "data", "bedrock-pricing.json");
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      snapshot = JSON.parse(raw);
      if (snapshot.retrievedAt) retrievedAt = snapshot.retrievedAt;
    }
  } catch (e) {
    warning = "Could not read data/bedrock-pricing.json.";
  }

  if (refresh) {
    try {
      const { PricingClient, GetProductsCommand } = await import(
        "@aws-sdk/client-pricing"
      );
      const client = new PricingClient({ region: "us-east-1" });
      await client.send(
        new GetProductsCommand({
          ServiceCode: "AmazonBedrock",
          MaxResults: 1,
          Filters: [
            { Type: "TERM_MATCH", Field: "serviceCode", Value: "AmazonBedrock" },
          ],
        })
      );
      lastAwsProbeAt = new Date().toISOString();
    } catch (e) {
      warning =
        (warning ? `${warning} ` : "") +
        "AWS Price List API unreachable or no IAM credentials (bundled static rates still shown).";
    }
  }

  const models = mergeSnapshot(snapshot, getStaticModels());

  return Response.json({
    models,
    retrievedAt,
    snapshotSource: snapshot?.source || "none",
    lastAwsProbeAt,
    warning,
  });
}
