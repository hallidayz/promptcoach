/**
 * Optional shared-password gate (same cookie as /api/improve).
 * Returns a Response if unauthorized, else null.
 */
export function requireAccessCookie(request) {
  const accessPassword = process.env.ACCESS_PASSWORD;
  if (!accessPassword) return null;
  const cookie = request.headers.get("cookie") || "";
  const ok = cookie.includes(`checkalt_auth=${accessPassword}`);
  if (!ok) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  return null;
}
