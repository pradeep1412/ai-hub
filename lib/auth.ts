export function authorized(req: Request) {
  const h = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? req.headers.get("x-hub-secret");
  return !!process.env.HUB_SECRET && h === process.env.HUB_SECRET;
}
export const deny = () => new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 });
