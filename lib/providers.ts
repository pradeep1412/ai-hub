import { redis } from "./redis";

export type Provider = {
  id: string; label: string; kind: "cloud" | "notebook";
  base?: string; key?: string; model: string;
  rpm?: number; rpd?: number; weeklyHours?: number;
};

// Edit models and limits here. Verify current free-tier limits in each provider's docs.
export const providers: Provider[] = [
  { id: "nvidia", label: "NVIDIA NIM", kind: "cloud", base: "https://integrate.api.nvidia.com/v1",
    key: process.env.NVIDIA_API_KEY, model: "meta/llama-3.3-70b-instruct", rpm: 40 },
  { id: "github", label: "GitHub Models", kind: "cloud", base: "https://models.github.ai/inference",
    key: process.env.GITHUB_TOKEN, model: "openai/gpt-4.1-mini", rpd: 150 },
  { id: "kaggle", label: "Kaggle GPU", kind: "notebook", model: "llama3.1:8b", weeklyHours: 30 },
  { id: "colab", label: "Colab GPU", kind: "notebook", model: "llama3.1:8b" },
];

export const defaultOrder = ["nvidia", "github", "kaggle", "colab"];

const day = () => new Date().toISOString().slice(0, 10);
const minute = () => Math.floor(Date.now() / 60000);
const week = () => Math.floor(Date.now() / 604800000);

export async function recordHit(id: string) {
  await redis("INCR", `u:${id}:${day()}`);
  await redis("EXPIRE", `u:${id}:${day()}`, 864000);
  const m = `m:${id}:${minute()}`;
  await redis("INCR", m); await redis("EXPIRE", m, 120);
}
export async function recordError(id: string) {
  await redis("INCR", `e:${id}:${day()}`); await redis("EXPIRE", `e:${id}:${day()}`, 864000);
}
export async function recordHeartbeat(id: string, url: string) {
  await redis("SET", `url:${id}`, url);
  await redis("SET", `hb:${id}`, Date.now());
  const k = `up:${id}:${week()}`;
  await redis("INCR", k); await redis("EXPIRE", k, 1209600);
}

export async function snapshot(p: Provider) {
  const [today, rpm, errors, hb, up] = await Promise.all([
    redis("GET", `u:${p.id}:${day()}`), redis("GET", `m:${p.id}:${minute()}`),
    redis("GET", `e:${p.id}:${day()}`), redis("GET", `hb:${p.id}`), redis("GET", `up:${p.id}:${week()}`),
  ]);
  const last = hb ? Number(hb) : 0;
  const online = p.kind === "cloud" ? !!p.key : Date.now() - last < 120000;
  const overLimit = (p.rpm && Number(rpm || 0) >= p.rpm) || (p.rpd && Number(today || 0) >= p.rpd) ||
    (p.weeklyHours && Number(up || 0) / 60 >= p.weeklyHours);
  return {
    id: p.id, label: p.label, kind: p.kind, model: p.model, online, healthy: online && !overLimit,
    today: Number(today || 0), rpm: Number(rpm || 0), errors: Number(errors || 0),
    limits: { rpm: p.rpm, rpd: p.rpd, weeklyHours: p.weeklyHours },
    hoursThisWeek: Number(((Number(up || 0)) / 60).toFixed(1)), lastSeen: last || null,
  };
}

export async function getBase(p: Provider) {
  return p.kind === "cloud" ? p.base! : ((await redis("GET", `url:${p.id}`)) as string | null);
}
export async function getOrder(): Promise<string[]> {
  const active = (await redis("GET", "active")) as string | null;
  const order = defaultOrder.filter((x) => x !== active);
  return active ? [active, ...order] : order;
}
