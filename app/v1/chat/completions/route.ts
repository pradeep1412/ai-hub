import { authorized, deny } from "@/lib/auth";
import { providers, getBase, getOrder, snapshot, recordHit, recordError } from "@/lib/providers";

export const maxDuration = 60;

// OpenClaw calls this. It tries the active provider first, then falls back in order.
export async function POST(req: Request) {
  if (!authorized(req)) return deny();
  const body = await req.json();
  const tried: string[] = [];

  for (const id of await getOrder()) {
    const p = providers.find((x) => x.id === id)!;
    const s = await snapshot(p);
    if (!s.healthy) continue;
    const base = await getBase(p);
    if (!base) continue;
    tried.push(id);
    try {
      const res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${p.key ?? "none"}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, model: p.model }),
      });
      if (res.ok) {
        await recordHit(id);
        return new Response(res.body, {
          status: 200,
          headers: { "Content-Type": res.headers.get("content-type") ?? "application/json", "x-hub-provider": id },
        });
      }
      await recordError(id);
    } catch { await recordError(id); }
  }
  return Response.json({ error: "All providers unavailable", tried }, { status: 503 });
}
