/**
 * POST /api/auth
 *
 * Simple shared-password authentication.
 * Sets an httpOnly cookie on success.
 * Only active when ACCESS_PASSWORD env var is set.
 */
export async function POST(request) {
  const accessPassword = process.env.ACCESS_PASSWORD;

  // Auth is disabled — always succeed
  if (!accessPassword) {
    return Response.json({ ok: true });
  }

  let body;
  try { body = await request.json(); } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  if (body.password === accessPassword) {
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        // httpOnly prevents JS from reading the cookie — more secure
        "Set-Cookie": `checkalt_auth=${accessPassword}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400`,
      },
    });
  }

  return Response.json({ error: "Incorrect password." }, { status: 401 });
}
