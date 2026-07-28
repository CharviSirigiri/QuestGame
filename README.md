# Quest

Turn dreaded tasks into small, winnable boss battles. A focus tool built for ADHD brains: gamified timers instead of guilt-based streaks, AI-assisted task breakdown for getting unstuck, and zero penalty for stopping early.

**Stack:** React + Vite + Tailwind CSS v4 · Supabase (Postgres + Auth + Edge Functions) · Gemini API (free tier) for AI task decomposition.

---

## 1. Run it locally

```bash
npm install
cp .env.example .env   # then fill in your Supabase project URL + anon key (step 2)
npm run dev
```

## 2. Set up Supabase (free tier, ~5 minutes)

1. Create a project at [supabase.com](https://supabase.com).
2. Go to **SQL Editor** → paste the contents of `supabase/schema.sql` → **Run**. This creates the tables, row-level security policies, and the auto-profile trigger.
3. Go to **Settings → API** → copy the **Project URL** and **anon public key** into your `.env`:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=xxxxxxxx
   ```
4. Under **Authentication → Providers**, email sign-up is on by default. For faster testing, you can turn off "Confirm email" under **Authentication → Settings**.

## 3. Set up AI task decomposition (optional but recommended)

The "Break this into tiny steps" button calls a Supabase Edge Function (`supabase/functions/decompose-quest`) that uses Gemini (free tier — no credit card needed).

```bash
npm install -g supabase
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy decompose-quest
supabase secrets set GEMINI_API_KEY=your-key-from-aistudio.google.com
```

Get a free Gemini API key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey).

If you skip this step, quest creation still works fine — the AI button will just show a friendly fallback message.

## 4. Deploy the site (free)

Push this repo to GitHub, then import it on [Vercel](https://vercel.com) or [Netlify](https://netlify.com):
- Build command: `npm run build`
- Output directory: `dist`
- Add the two `VITE_SUPABASE_*` env vars in the host's dashboard (same values as your `.env`)

That's it — a live, shareable URL, entirely on free tiers.

---

## How the game loop works

- Every quest is a **boss** with HP proportional to the focus duration and difficulty (`src/lib/gameLogic.js`).
- Starting a battle begins a countdown; every 5 seconds lands a "hit" with a floating damage number.
- Finishing the timer defeats the boss and awards XP toward the player's level.
- Leaving early ("Retreat") **banks the damage already dealt** — the boss stays hurt, nothing resets, no streak is broken. This is the core ADHD-friendly design decision: progress is never punished.

## Project structure

```
src/
  components/   Reusable UI (HP bar, XP bar, quest card, new-quest modal…)
  context/      Supabase auth context
  lib/          Supabase client + game-balance math (all tunable in one file)
  pages/        Landing, Login, Dashboard, Battle
supabase/
  schema.sql              Tables + RLS policies + auto-profile trigger
  functions/decompose-quest/  Edge Function calling Gemini for AI task breakdown
```

## Ideas for the next pass

- Malay-language support to match the AI Health Companion pattern (English-first, i18n deferred)
- Boss "types" / visuals per difficulty tier
- Weekly recap screen (no streaks — just "here's what you fought this week")
- Shareable victory cards for social accountability without public streak pressure
