"use client";
import { useCallback, useEffect, useState } from "react";

type P = { id: string; label: string; kind: string; model: string; online: boolean; healthy: boolean;
  today: number; rpm: number; errors: number; hoursThisWeek: number; lastSeen: number | null;
  limits: { rpm?: number; rpd?: number; weeklyHours?: number } };

const pct = (a: number, b?: number) => (b ? Math.min(100, (a / b) * 100) : 0);

export default function Dashboard() {
  const [secret, setSecret] = useState("");
  const [input, setInput] = useState("");
  const [data, setData] = useState<{ active: string; providers: P[] } | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => { try { setSecret(sessionStorage.getItem("hub") ?? ""); } catch {} }, []);

  const load = useCallback(async () => {
    if (!secret) return;
    const r = await fetch("/api/status", { headers: { "x-hub-secret": secret } });
    if (r.status === 401) { setErr("Wrong secret. Enter your HUB_SECRET."); setSecret(""); return; }
    setErr(""); setData(await r.json());
  }, [secret]);

  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  async function use(id: string) {
    await fetch("/api/switch", { method: "POST", headers: { "x-hub-secret": secret, "content-type": "application/json" },
      body: JSON.stringify({ active: id }) });
    load();
  }

  if (!secret) return (
    <main>
      <h1>AI Hub</h1><p className="sub">Enter your HUB_SECRET to continue.</p>
      <div className="bar">
        <input type="password" value={input} onChange={(e) => setInput(e.target.value)} placeholder="HUB_SECRET" />
        <button className="primary" onClick={() => { try { sessionStorage.setItem("hub", input); } catch {} setSecret(input); }}>Sign in</button>
      </div>
      {err && <p className="bad">{err}</p>}
    </main>
  );

  return (
    <main>
      <h1>AI Hub</h1>
      <p className="sub">Active provider: <b>{data?.active ?? "…"}</b>. If it is down or over its limit, requests fall back automatically.</p>
      <div className="bar"><button onClick={load}>Refresh</button>
        <button onClick={() => { try { sessionStorage.removeItem("hub"); } catch {} setSecret(""); }}>Sign out</button></div>
      <div className="grid">
        {data?.providers.map((p) => (
          <section key={p.id} className={`card ${data.active === p.id ? "active" : ""}`}>
            <h2>{p.label}</h2>
            <div className="model">{p.model}</div>
            <div className={`status ${p.healthy ? "ok" : p.online ? "warn" : "bad"}`}>
              {p.healthy ? "Online" : p.online ? "Limit reached" : p.kind === "notebook" ? "Offline: start the notebook" : "Missing API key"}
            </div>
            {p.limits.rpm && <><div className="row"><span>Per minute</span><span>{p.rpm}/{p.limits.rpm}</span></div>
              <div className="meter"><i style={{ width: pct(p.rpm, p.limits.rpm) + "%" }} /></div></>}
            {p.limits.rpd && <><div className="row"><span>Today</span><span>{p.today}/{p.limits.rpd}</span></div>
              <div className="meter"><i style={{ width: pct(p.today, p.limits.rpd) + "%" }} /></div></>}
            {p.limits.weeklyHours && <><div className="row"><span>GPU this week</span><span>{p.hoursThisWeek}/{p.limits.weeklyHours} h</span></div>
              <div className="meter"><i style={{ width: pct(p.hoursThisWeek, p.limits.weeklyHours) + "%" }} /></div></>}
            <div className="row"><span>Requests today</span><span>{p.today}</span></div>
            <div className="row"><span>Errors today</span><span>{p.errors}</span></div>
            {p.kind === "notebook" && <div className="row"><span>Last seen</span><span>{p.lastSeen ? new Date(p.lastSeen).toLocaleTimeString() : "never"}</span></div>}
            <div style={{ marginTop: 12 }}>
              <button className={data.active === p.id ? "" : "primary"} disabled={data.active === p.id} onClick={() => use(p.id)}>
                {data.active === p.id ? "In use" : "Use this"}
              </button>
            </div>
          </section>
        ))}
      </div>
      <p className="note">Usage is counted by this hub, not read from the providers, so treat it as an estimate.</p>
    </main>
  );
}
