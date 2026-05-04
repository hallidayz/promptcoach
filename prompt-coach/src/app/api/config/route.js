import { requireAccessCookie } from "../../../lib/requireAccessCookie";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const denied = requireAccessCookie(request);
  if (denied) return denied;

  const modelId =
    process.env.BEDROCK_MODEL_ID ||
    "us.anthropic.claude-3-5-haiku-20241022-v1:0";
  const region = process.env.AWS_REGION || "us-east-1";

  return Response.json({ modelId, region });
}
