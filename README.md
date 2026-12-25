# AGRIWISE AI — Intelligent Farming Decision Support System

> **Empowering Farmers with Intelligence. Growing a Smarter Tomorrow.**  
> Built for **NAYASA HackFest ’26** · Problem Statement **PS 03 (Smart Agriculture)**

AGRIWISE AI is an integrated full-stack smart agriculture decision-support web application. Instead of isolated calculators, it centers on a **Unified Farming Decision Engine** that combines crop leaf screening, soil moisture readings, crop growth stage, soil profile, and live Open-Meteo weather forecasts into a single prioritized, explainable daily action plan.

---

## Core Modules & Pages

1. **Authentication & Onboarding** (`/login` / Register / Forgot Password)
   - Secure email/password registration, sign-in, password visibility toggle, password validation, password reset initiation, and protected farm views.
   - One-click **Hackathon Demo Mode** letting judges immediately toggle between **Scenario A (Dry Forecast)** and **Scenario B (Rain Expected)** to watch the live decision engine adapt.
2. **Farmer Dashboard**
   - Personalized greeting, farm location, KPI summary strip, live weather card, active alerts, soil moisture chart, quick actions, and **Today's Unified Farming Action Plan** with full input provenance (observed vs forecast vs estimate vs missing inputs).
3. **AI Crop Detector**
   - JPEG, PNG, and WebP upload with client & server validation (type, size ≤ 5 MB, magic-byte verification).
   - Modular server-side classification adapter supporting **Hugging Face PlantVillage Inference API** and **Google Gemini Vision (`gemini-helium`)**.
   - Transparent uncertainty handling, PlantVillage-aligned symptom dataset, safe non-chemical next steps, disclaimer, and history table.
   - Never fabricates disease predictions when no inference API key is configured.
4. **Smart Irrigation Predictor**
   - Evaluates soil moisture, crop type (12 crops), growth stage, soil type, hours since last irrigation, temperature, humidity, and upcoming 24h/48h rainfall.
   - Adjustable crop thresholds (`dryThreshold`, `rainPostponeMm`).
   - Built-in live Scenario A / Scenario B comparison buttons plus history table and Recharts visualization.
5. **Crop & Weather Intelligence**
   - Live **Open-Meteo** geocoding search & 7-day forecast integration (no API key required).
   - Optional browser geolocation, hourly rain probability chart, derived weather advisories, and crop-specific guidance.
6. **AI Farming Assistant**
   - Context-aware chat receiving the active crop, location, soil moisture, weather forecast, latest leaf screening, and preferred language.
   - Powered server-side by Gemini (`@google/genai`), with a clearly labeled **Rule-Based Fallback Mode** when `GEMINI_API_KEY` is unset.
7. **Crop Management (CRUD)** — Track active plots, planting dates, varieties, area, soil type, and moisture.
8. **Analysis History** — Tabbed record viewer for action plans, crop screenings, and irrigation assessments.
9. **Analytics Dashboard** — Soil moisture trend, simplified water-depth vs rainfall charts, and summaries.
10. **Alerts / Notifications** — Unread tracking and mark-read actions.
11. **Settings** — Profile editing, default location, notification preferences, password change, and language selector (**English**, **Telugu తెలుగు**, **Hindi हिन्दी**).
12. **Help & About** — Architecture overview, supported crops, live integration status, AI limitations, and future scope.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Recharts
- **Backend:** Express full-stack TypeScript server (`server.ts`), Zod input validation, Node `crypto.scrypt` password hashing, HMAC-signed Bearer tokens
- **AI & External Services:**
  - `@google/genai` (server-side `ai.interactions.create` with `gemini-helium`, `store: false`)
  - Optional Hugging Face PlantVillage Inference API adapter (`HF_PLANTVILLAGE_MODEL_URL`, `HF_API_TOKEN`)
  - Live Open-Meteo Weather & Geocoding APIs (no API key required)
- **Database Schema (Supabase Ready):**
  - Complete PostgreSQL migration in [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) with 9 tables (`profiles`, `farms`, `crops`, `crop_analyses`, `irrigation_assessments`, `action_plans`, `chat_conversations`, `chat_messages`, `notifications`), indexes, triggers, Row Level Security (RLS) policies, and private `crop-images` storage bucket policies.
  - Zero-config local runtime store (`data/agriwise-store.json`, gitignored) so authentication and CRUD work immediately during preview without external keys.

---

## Environment Variables

Copy `.env.example` to `.env.local` and configure only the keys you need:

```env
PORT=3000
NODE_ENV=development
SESSION_SECRET=

# Primary Server-Side AI Provider (Crop Detector vision + Farming Assistant)
GEMINI_API_KEY=

# Optional Secondary PlantVillage Model Adapter
HF_PLANTVILLAGE_MODEL_URL=
HF_API_TOKEN=

# Optional Supabase Configuration (for external PostgreSQL / Auth / Storage)
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Never commit `.env`, `.env.local`, API keys, or secrets to GitHub.

---

## Running Locally

```bash
npm install
npm run dev
```

The app runs on `http://localhost:3000`.

### Scripts

- `npm run dev` — Starts Express + Vite dev server on port 3000
- `npm run build` — Builds the production frontend bundle (`dist/`)
- `npm run start` — Starts the production Express server serving `dist/`
- `npm run lint` — Runs TypeScript type checking (`tsc --noEmit`)
- `npm test` — Runs unit tests for the irrigation engine, unified action plan engine, and input validation

---

## Supabase Setup

1. Create a Supabase project.
2. Open the **SQL Editor** and run `supabase/migrations/001_initial_schema.sql`.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (and `SUPABASE_SERVICE_ROLE_KEY` server-side only) to your environment variables.
4. Enable Email/Password authentication under **Authentication → Providers**.

---

## Limitations & Responsible Use

- Crop disease screening is an assistive visual check aligned with PlantVillage classes—not a laboratory diagnosis.
- Irrigation water depth values are simplified planning estimates from configurable crop rules, not calibrated sensor ET0 prescriptions.
- The AI assistant never prescribes pesticide dosages or guarantees yields. Consult a local agricultural extension officer or Krishi Vigyan Kendra (KVK) for serious or uncertain crop symptoms.

## Future Scope (Not Yet Implemented)

- Real IoT soil moisture sensor ingestion
- Automated irrigation valve control
- Drone and satellite imagery layers
- Regional-language voice assistant
- Crop yield prediction models
