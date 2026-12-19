# Serv AI

AI-native, zero-typing Back-of-House (BOH) intelligence layer for Indian specialty cafés. Built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, and **Tailwind CSS v4** — designed Android-first as an installable PWA with a clean responsive desktop command shell.

## Key Flows

- **Role-Based Sign-In (`/login`)** — Dedicated login screen with outlet selection and role-scoped access for Founder (`Kabir`), Store Manager (`Meera`), Head Barista (`Raju`), and Floor Barista (`Priya`).
- **Overview (`/`)** — Interactive composer (`Ask P&L` / `@ServAI Ops`) plus live metrics and approval action card.
- **@ServAI Ops Chat (`/ops/chat`)** — Multiplayer operations thread with human-in-the-loop (HITL) Edit, Dismiss, and 1-tap Approve cards for WhatsApp POs, inter-outlet transfers, and invoice holds.
- **Inventory & Margin Auditor (`/inventory`)** — Cross-outlet stock visibility, theoretical vs. actual variance (`>5%`), invoice audit queue, and live recipe margin recalculation.
- **Roster & Floor Attendance (`/team/roster`)** — Demand-matched weekly schedule, rush curve, live floor strip with GPS flags, and approval queue for shift swaps and salary advances.
- **Founder Live P&L (`/finance/pnl`)** — RBAC-protected live sales, food cost %, labor cost %, ranked margin-leak feed, Saturday Swiggy Rush simulator, Tally/Payroll CSV exports, and sticky `Ask Serv AI` bar.
- **Staff Floor (`/staff/home`, `/staff/count`, `/staff/scan`, `/staff/pay`)** — 50m geofence selfie punch-in with indoor override, Hinglish voice stock & waste count parser, GST bill OCR margin-leak auditor, and live digital salary khata with advance/swap flows.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Build & Verify

```bash
npm run typecheck
npm run build
```

## Database Schema

PostgreSQL / Supabase multi-tenant schema with RLS is available in [supabase/schema.sql](supabase/schema.sql).

## Deploying on Vercel

This project requires zero custom Vercel configuration:
1. Import this GitHub repository in Vercel.
2. Keep defaults (`Framework Preset: Next.js`, `Build Command: next build`).
3. Deploy — HTTPS automatically enables the **Serv AI** PWA install prompt and offline service worker.
