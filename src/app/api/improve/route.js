/**
 * POST /api/improve
 *
 * Server-side proxy for AWS Bedrock (Converse API).
 * The Bedrock API key lives only here — it is never sent to the browser.
 * Default model: Claude 3.5 Haiku (configurable via BEDROCK_MODEL_ID).
 *
 * Request body:
 *   { prompt: string, goal: string }
 *
 * Response:
 *   { result: object, usage: { input_tokens, output_tokens } | null } | { error: string }
 */

export async function POST(request) {
  // ── Optional IP allowlist ─────────────────────────────────────────
  const allowedPrefix = process.env.ALLOWED_IP_PREFIX;
  if (allowedPrefix) {
    const fwd = request.headers.get("x-forwarded-for");
    const ip =
      (fwd?.split(",")[0]?.trim()) ||
      request.headers.get("x-real-ip") ||
      "unknown";
    if (!ip.startsWith(allowedPrefix)) {
      return Response.json({ error: "Access restricted to internal network." }, { status: 403 });
    }
  }

  // ── Optional password gate ────────────────────────────────────────
  const accessPassword = process.env.ACCESS_PASSWORD;
  if (accessPassword) {
    const cookie = request.headers.get("cookie") || "";
    const authenticated = cookie.includes(`checkalt_auth=${accessPassword}`);
    if (!authenticated) {
      return Response.json({ error: "Unauthorized." }, { status: 401 });
    }
  }

  // ── Validate Bedrock config is present ───────────────────────────
  const apiKey  = process.env.BEDROCK_API_KEY;
  const region  = process.env.AWS_REGION       || "us-east-1";
  // Default: US geo cross-region inference profile (often enabled when in-region ARN is not)
  const modelId =
    process.env.BEDROCK_MODEL_ID ||
    "us.anthropic.claude-3-5-haiku-20241022-v1:0";
  if (!apiKey) {
    console.error("[prompt-coach] BEDROCK_API_KEY is not configured.");
    return Response.json(
      { error: "API key not configured. Contact your IT administrator." },
      { status: 500 }
    );
  }

  // ── Parse request ─────────────────────────────────────────────────
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { prompt, goal } = body;
  if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
    return Response.json({ error: "prompt is required." }, { status: 400 });
  }
  if (prompt.length > 4000) {
    return Response.json({ error: "Prompt exceeds 4,000 character limit." }, { status: 400 });
  }

  const safeGoal = typeof goal === "string" ? goal : "general";

  // ── System prompt ─────────────────────────────────────────────────
  const systemPrompt = `You are an expert prompt engineer. Return ONLY a raw JSON object — no markdown fences, no text outside the JSON.

Structure:
{
  "originalScore": <0-100>,
  "improvedScore": <0-100>,
  "dimensions": {
    "clarity":     { "original": <0-100>, "improved": <0-100> },
    "specificity": { "original": <0-100>, "improved": <0-100> },
    "efficiency":  { "original": <0-100>, "improved": <0-100> },
    "alignment":   { "original": <0-100>, "improved": <0-100> }
  },
  "improvedPrompt": "<full improved prompt>",
  "changes": [ { "title": "<name>", "explanation": "<1-2 sentences why this helps>" } ],
  "tips":    [ { "tag": "<category>", "tip": "<1-2 sentences>" } ],
  "alternatives": [ { "label": "<short label>", "prompt": "<alt prompt>" } ]
}

Include 3-5 changes, 4-6 tips, 2-3 alternatives. User goal: ${safeGoal}. Be specific and educational.`;

  // ── Call AWS Bedrock (Converse API) ───────────────────────────────
  try {
    // Match AWS docs: modelId in path (e.g. .../model/us.anthropic.claude-sonnet-4-6/converse)
    const url = `https://bedrock-runtime.${region}.amazonaws.com/model/${modelId}/converse`;

    const bedrockRes = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type":  "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        system:   [{ text: systemPrompt }],
        messages: [
          {
            role: "user",
            content: [{ text: `Improve this prompt:\n\n"${prompt.trim()}"` }],
          },
        ],
        inferenceConfig: { maxTokens: 2000, temperature: 0.4 },
      }),
    });

    if (!bedrockRes.ok) {
      const errText = await bedrockRes.text();
      let errData = {};
      try {
        errData = errText ? JSON.parse(errText) : {};
      } catch {
        errData = { raw: errText.slice(0, 800) };
      }
      const awsMsg =
        errData.message ||
        errData.Message ||
        (typeof errData.raw === "string" ? errData.raw : null);
      console.error("[prompt-coach] Bedrock API error:", {
        status: bedrockRes.status,
        modelId,
        region,
        errData,
      });
      const body = {
        error: "The AI service returned an error. Please try again shortly.",
      };
      if (process.env.NODE_ENV === "development" && awsMsg) {
        body.details = awsMsg;
      }
      return Response.json(body, { status: 502 });
    }

    const data = await bedrockRes.json();
    const raw  = (data?.output?.message?.content || [])
      .filter((b) => typeof b.text === "string")
      .map((b) => b.text)
      .join("");

    let parsed;
    try {
      parsed = JSON.parse(raw.replace(/^```(?:json)?\s*/m, "").replace(/```\s*$/m, "").trim());
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) parsed = JSON.parse(match[0]);
      else throw new Error("JSON parse failed");
    }

    // Normalize Bedrock usage shape to what the UI already reads
    const usage = data?.usage
      ? { input_tokens: data.usage.inputTokens, output_tokens: data.usage.outputTokens }
      : null;

    return Response.json({ result: parsed, usage });

  } catch (err) {
    console.error("[prompt-coach] Unexpected error:", err);
    return Response.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
