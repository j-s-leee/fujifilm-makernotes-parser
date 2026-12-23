# Project: film-simulation.site

Fujifilm film simulation recipe sharing platform built with Next.js 15 (App Router) + Supabase + Vercel.

## Tech Stack

- **Framework**: Next.js 15 (App Router, Server Components)
- **DB**: Supabase (Postgres), RLS enabled on all tables
- **Storage**: Cloudflare R2 (`NEXT_PUBLIC_R2_PUBLIC_URL`)
- **Hosting**: Vercel (Hobby Plan)
- **Language**: TypeScript, Tailwind CSS, shadcn/ui

## Project Structure

```
app/                  # Next.js App Router pages
components/           # React components
lib/                  # Utilities, Supabase clients, queries
fujifilm/             # Fujifilm-specific constants (simulations, cameras)
supabase/migrations/  # SQL migration files (timestamp-ordered)
docs/plans/           # Design & implementation plans
```

## Database

- Two Supabase projects: `project-prod` (production), `project-dev` (development)
- All tables have RLS enabled
- `recipes_with_stats` is the main read VIEW (joins recipes + profiles + lookups)
- Queries use `createStaticClient()` for public reads, `createClient()` for authenticated

## Migration Rules (CRITICAL)

When writing SQL migrations in `supabase/migrations/`, always follow these rules to ensure zero-downtime deployments.

### File Naming

`YYYYMMDDHHMMSS_description.sql` (e.g., `20260311000000_collections.sql`)

### Safe Operations (do freely)

- `CREATE TABLE` — new tables never break existing code
- `ALTER TABLE ADD COLUMN ... DEFAULT ...` — always include DEFAULT for new columns
- `CREATE INDEX CONCURRENTLY` — use CONCURRENTLY to avoid table locks
- `CREATE OR REPLACE VIEW` — view changes are safe
- `CREATE OR REPLACE FUNCTION` — function changes are safe
- `CREATE POLICY` — new RLS policies are safe
- `CREATE TRIGGER` — new triggers are safe

### Dangerous Operations (require 2-step deploy)

Never do these in a single migration if the column/table is actively used by the app:

| Operation | Why Dangerous | How to Do Safely |
|-----------|---------------|------------------|
| `DROP COLUMN` | Running code still references it | Step 1: Remove code references + deploy. Step 2: DROP in next migration |
| `RENAME COLUMN` | Running code uses old name | Step 1: Add new column + copy data. Step 2: Switch code. Step 3: Drop old column |
| `ALTER COLUMN TYPE` | May fail or lock table | Add new column, migrate data, switch code, drop old |
| `ALTER COLUMN SET NOT NULL` | Existing rows may violate | Add DEFAULT first, backfill NULLs, then add constraint |
| `DROP TABLE` | Running code references it | Remove all code references first, drop in next migration |
| `DROP VIEW CASCADE` | Breaks dependent functions | Recreate all dependents in same migration (see soft_delete migration for example) |

### Migration Style

Follow the existing pattern in the codebase:

```sql
-- ============================================================
-- SECTION HEADER: Brief description
-- ============================================================
CREATE TABLE public.example (
  id         bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name       text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX example_user_id_idx ON public.example (user_id);

ALTER TABLE public.example ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Descriptive policy name"
  ON public.example FOR SELECT
  TO anon, authenticated
  USING (true);
```

### Deployment Order

Production deploy is always: **DB first, code second.**

1. Apply migration to prod DB (`supabase db push`)
2. Verify migration success
3. Merge PR to main (triggers Vercel deploy)

### RLS Conventions

- All tables MUST have RLS enabled
- Use `(SELECT auth.uid())` (not `auth.uid()`) in policies for performance
- Policy names should be descriptive English strings
- Common pattern: anon+authenticated for SELECT, authenticated-only for INSERT/UPDATE/DELETE

## Code Conventions

- Use `GALLERY_SELECT` / `RECIPE_DETAIL_SELECT` from `lib/queries.ts` for consistent field selection
- R2 URLs: `process.env.NEXT_PUBLIC_R2_PUBLIC_URL + "/" + path`
- Thumbnails: check `thumbnail_width` to decide if `getThumbnailUrl()` transform is needed
- Prefer parallel data fetching with `Promise.all()` in server components
- Pages export `revalidate = 60` for ISR where appropriate

<!-- ASTRYX:START -->
Astryx v0.7.33 · 180 components
CLI: run every command as `npx astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";
  reset.css makes the page follow the OS light/dark setting. Existing app whose own colors don't follow it (no light-dark() or prefers-color-scheme): add :where(html:not([data-theme])) { color-scheme: light } after the imports, plus .dark { color-scheme: dark } if it puts .dark on <html>. A <Theme> doesn't change the app's own colors.

WORKFLOW — start every page from a template, never from scratch:
1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx component <Name>` to read props before using one; `astryx template <Block>` prints a block example to read for a part it lacks. Astryx names differ from other libraries: buttons, badges, tokens and tabs take their text in `label` (Text, Heading and Link take children), booleans start with `is` or `has` (`isOpen`, `isDisabled`), and every input takes `value` and `onChange`.
Changing an existing page? Keep it: skip step 2 and add components inside its sections; read a block example when it helps.
Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.
When asked to share a page as one file, run `astryx experimental export <page.tsx>`: the file opens anywhere and its controls work; `--reverse` gets the source back.

RULES:
- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then Tailwind utilities backed by tokens. No raw hex/px.
- Palettes and custom colors go through the theme, never :root overrides; so does a denser or roomier app, never gap and padding changes page by page. A change to one kind of part (the sidebar, its selected item, the gaps in a form) is a theme change too, not props on one page. Run `astryx theme add <slug>` to import; in code, extend an imported theme to customize it; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any style={{…}}, raw <div>/<span>, imported .css/@apply, or hardcoded/arbitrary value (bg-[#fff], p-[13px]) with the component or a token-backed utility.

`astryx help` lists every command. Key ones beyond the workflow:
  search "<query>"   find any component / hook / doc / template
  discover <words>   integrations you could add
  docs <topic>       getting-started, principles, tokens, theme … (`astryx docs` lists all)
  docs cli           commands and API reference
  docs authoring     build an integration package, and every field it holds
  upgrade --from <old version> --apply   run after a dependency bump
To remove this block, run `astryx init --remove-agents`, which removes it from the agent files at the project root and in the folder you run it in; from any other file it leaves, delete everything from ASTRYX:START to ASTRYX:END.
<!-- ASTRYX:END -->
