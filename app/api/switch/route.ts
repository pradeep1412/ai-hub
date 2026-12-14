import { authorized, deny } from "@/lib/auth";
import { providers } from "@/lib/providers";
import { redis } from "@/lib/redis";

export async function POST(req: Request) {
  if (!authorized(req)) return deny();
  const { active } = await req.json();
  if (!providers.some((p) => p.id === active)) return Response.json({ error: "unknown provider" }, { status: 400 });
  await redis("SET", "active", active);
  return Response.json({ ok: true, active });
}
