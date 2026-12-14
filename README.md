# AI Hub

One OpenAI-compatible endpoint (`/v1/chat/completions`) that routes to NVIDIA, GitHub Models,
Kaggle and Colab, with fallback and a usage dashboard at `/dashboard`.

## Deploy
1. Create a free Upstash Redis database (Vercel Marketplace or upstash.com).
2. Push this folder to GitHub, import it in Vercel (Hobby).
3. Add the variables from `.env.example` in Vercel > Settings > Environment Variables.
4. Open `/dashboard` and sign in with HUB_SECRET.

## Connect OpenClaw
OpenClaw needs an always-on host (not Vercel). Add a custom OpenAI-compatible provider:
- baseUrl: `https://YOUR-APP.vercel.app/v1`
- apiKey: your HUB_SECRET
- model: `auto` (the hub picks the model)
Check OpenClaw's docs for the exact config file format.

## Notebooks
Paste `notebooks/host.py` into a Colab or Kaggle notebook, set NAME, HUB and SECRET, and run it.
The dashboard shows it online within a minute. Kaggle needs Internet enabled in notebook settings.

## Customize
Models and limits live in `lib/providers.ts`. Verify free-tier limits in each provider's docs.
