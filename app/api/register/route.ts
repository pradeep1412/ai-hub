import { authorized, deny } from "@/lib/auth";
import { recordHeartbeat } from "@/lib/providers";

// Colab/Kaggle notebooks post their tunnel URL here every 60s.
export async function POST(req: Request) {
  if (!authorized(req)) return deny();
  const { name, url } = await req.json();
  if (!["colab", "kaggle"].includes(name) || !url) return Response.json({ error: "bad input" }, { status: 400 });
  await recordHeartbeat(name, url);
  return Response.json({ ok: true });
}
