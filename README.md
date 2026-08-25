# ENDURA — Sport, Nutrition & Progression

Personal fitness dashboard: running, cycling, strength training, nutrition, weight, recovery and progress.

## Vercel

This repository is intentionally structured with `package.json` at the repository root.
Vercel settings: Framework Vite, Root Directory empty, Build Command `npm run build`, Output `dist`, Install `npm install`.

Environment variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Never commit `.env`, service-role keys or secret keys.
