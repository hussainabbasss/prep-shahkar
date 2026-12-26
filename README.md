# Shahkar Prep

Practice platform for the IBA Karachi aptitude test. Not affiliated with IBA Karachi.

- What we're building: [docs/project-overview.md](docs/project-overview.md)
- How it must look (binding): [docs/styling.md](docs/styling.md)
- Build plan: [docs/roadmap.md](docs/roadmap.md)

**Status: roadmap Steps 1 to 3 built, plus PDF export and emails from Step 4.** Everything reads and writes Supabase. See the roadmap for what's left before launch.

## Run it

```bash
npm install
cp .env.example .env.local   # then fill in the Supabase keys
npm run dev
```

Open http://localhost:3000.

| Where | URL |
| --- | --- |
| Landing page | `/` |
| Student dashboard | `/app` |
| Test-taking screen (in-progress mock) | `/app/attempt/<id>`, from Start on a mock |
| A finished result / review | `/app/attempt/<id>/result`, `/app/attempt/<id>/review` |
| Admin panel | `/admin` |
| Design system catalogue (light + dark) | `/admin/design` |

**Accounts are real.** `/app` and `/admin` need a login. To make a registered account the admin, run this in Supabase's SQL Editor:

```sql
update public.profiles set role = 'admin', status = 'approved' where email = 'you@example.com';
```

Other admins can then be added in Settings > Admin users.

### Database

Run every file in `supabase/migrations/` once, in order (SQL Editor, or `npx supabase db push`). For development on a local copy, start Docker, run `npx supabase start`, and put the keys from `npx supabase status` in `.env.local`.

### Emails

Set `RESEND_API_KEY`, `EMAIL_FROM` and `SITE_URL` (see `.env.example`). Without them nothing is sent, and the admin panel says so after each decision.

### Bulk upload template

`node scripts/make-template.mts` rebuilds `public/templates/shahkar-questions-template.xlsx` after a column change.

## Checks

```bash
npm run check   # typecheck + lint + design-token check
npm run build
```

`npm run check:tokens` fails on raw hex colours or arbitrary colour classes in components (styling.md rule R1).

### Mock mode

Create `.env.development.local` with `NEXT_PUBLIC_MOCK_DATA=1` and blank Supabase values, then restart `npm run dev`. Sample accounts are listed in `lib/auth/mock.ts`. It works only in development. Delete the file and restart to use Supabase again.

### End-to-end tests

```bash
npm run test:e2e
```

Playwright builds the app, serves it on port 3100 and runs the suite in the Edge browser already installed on Windows (no browser download). It covers:

- `e2e/smoke.spec.ts` – every route loads with no console errors, hydration warnings or sideways scrolling
- `e2e/landing.spec.ts`, `auth.spec.ts`, `exam.spec.ts`, `admin.spec.ts` – the main flows
- `e2e/mobile.spec.ts` – the same on a phone-sized screen
- `e2e/a11y.spec.ts` – axe WCAG 2.1 A/AA scan of key pages in light and dark

It needs Docker and `npx supabase start`. **It wipes and refills that local database on every run** and refuses to run on any other. Emails go to a stand-in, so nothing is really sent.

After `node e2e/build.mts`, set `E2E_SKIP_BUILD=1` to skip the build. Set `E2E_REUSE=1` to use the server started by `node e2e/serve.mts`.

## Where things live

```
app/(public)/          landing, register, pay, login, password, pending, resubmit, expired, suspended, legal
app/app/(panel)/       student panel (sidebar shell)
app/app/(exam)/        test-taking screen (no sidebar, rule R9)
app/admin/             admin panel
components/ui/         shadcn/ui, restyled to the tokens
components/product/    AnswerOption, PaletteCell, Timer, MathText, badges, alerts…
components/shell/      public, student and admin shells
components/charts/     Recharts wrappers themed with chart tokens
lib/data/              data-access layer (`live.ts` reads Supabase, `mock.ts` sample data)
lib/actions/           server actions for students and admins
lib/pdf/               PDF export
lib/import/            bulk upload checks
supabase/migrations/   database tables, rules and functions
lib/scoring.ts         scoring and cut-off predictor
app/globals.css        design tokens (mirror of styling.md §15)
```

## Known placeholders

- `public/brand/` and `app/icon.svg` hold a schematic of the logo. Replace with the master exports from the logo sheet (see `public/brand/README.md`).
- Payment accounts and cut-offs start empty: an admin adds them. Registration stays closed until there's a payment account.
- Terms and privacy text are drafts.
