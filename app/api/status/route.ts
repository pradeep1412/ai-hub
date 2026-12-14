import { authorized, deny } from "@/lib/auth";
import { providers, snapshot } from "@/lib/providers";
import { redis } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!authorized(req)) return deny();
  const active = ((await redis("GET", "active")) as string | null) ?? "nvidia";
  return Response.json({ active, providers: await Promise.all(providers.map(snapshot)) });
}
