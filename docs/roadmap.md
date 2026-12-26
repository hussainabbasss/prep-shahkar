# Shahkar Prep: Build Roadmap (10 steps)

How Shahkar Prep goes from an empty folder to a live, paid product. Each step ends with something you can see and check, and each one builds on the step before it.

- **What we're building:** [project-overview.md](project-overview.md)
- **How it must look and behave:** [styling.md](styling.md) (binding for every step)

```mermaid
flowchart LR
    S1[1 · Entire UI] --> S2[2 · Student panel]
    S2 --> S3[3 · Admin panel]
    S3 --> S4[4 · Emails, PDFs & notifications]
    S3 --> S5[5 · Content]
    S4 --> S6[6 · Security hardening]
    S5 --> S7[7 · Testing & QA]
    S6 --> S7
    S7 --> S8[8 · Performance & monitoring]
    S8 --> S9[9 · Beta & launch]
    S9 --> S10[10 · Post-launch growth]
```

| Step | Focus | Ends with |
| --- | --- | --- |
| 1 | **Entire UI** | Every screen built and clickable with sample data, light and dark |
| 2 | **Student panel** | A real student can register, log in and use every student feature |
| 3 | **Admin panel** | An admin can approve payments and run all content and students |
| 4 | Emails, PDFs & notifications | Every email, PDF export and in-app notice works |
| 5 | Content | Enough real, checked questions and mocks to launch |
| 6 | Security hardening | Data, answers and accounts are locked down and audited |
| 7 | Testing & QA | Automated tests plus a full manual pass on real phones |
| 8 | Performance & monitoring | Fast on 4G, safe during exams, errors visible |
| 9 | Beta & launch | Live on `prep.shahkar.store` with paying students |
| 10 | Post-launch growth | Phase 3 features and improvements from real usage |

**How each step is marked done:** every box in its *Done when* list is ticked, the [design review checklist](styling.md#16-design-review-checklist) passes for any UI it touched, and it's merged to `main`.

---

## Step 1: Entire UI

> **Goal:** build every screen of the product (public, student and admin) as working front-end, running on sample data. No real backend yet. By the end you can click through the whole product exactly as a student and an admin will see it.

**Why first:** design problems are cheapest to fix before data is wired in. It also locks in the look from `styling.md` before anyone builds a feature on top of it.

### 1.1 Project setup
- [x] Next.js 15 (App Router, TypeScript strict), Tailwind v4, shadcn/ui, ESLint + Prettier
- [x] `globals.css`, `fonts.ts` and `lib/design-tokens.ts` exactly as in [styling.md §15](styling.md#15-implementation-tokens-in-code)
- [x] Tailwind's default palette disabled; lint/CI check for raw hex and arbitrary values
- [x] `next-themes` for light/dark/system
- [x] Folder structure from [project-overview §13](project-overview.md#13-folder-structure-nextjs-app-router)
- [ ] Logo exports (SVG mark, lockup, favicon set, app icons) from the logo sheet added to `public/brand/` *(placeholder schematic in place; needs the master files)*

### 1.2 Design system in code
- [x] All shadcn components restyled to the tokens: button (6 variants × 3 sizes), input, textarea, select, checkbox, radio, switch, tabs, dialog, sheet, dropdown, tooltip, toast, table, badge, card, skeleton, avatar
- [x] Product components: `AnswerOption`, `PaletteCell`, `QuestionPalette`, `Timer`, `StatusBadge`, `PredictorBadge`, `StatCard`, `DeltaChip`, `EmptyState`, `InlineAlert`, `FileDropzone`, `MathText` (KaTeX)
- [x] App shells: public header/footer (with the IBA non-affiliation line), student sidebar + mobile bottom tabs, admin navy sidebar, exam shell
- [x] `/admin/design` catalogue page showing every component in every state, light and dark

### 1.3 Sample data layer
- [x] TypeScript types that match the database schema in [project-overview §7](project-overview.md#7-database-schema-supabase-postgres)
- [x] Realistic sample data: ~40 questions with KaTeX and images, 2 passages, 3 tests, attempts with results, flags, feedback, payments, students, cut-offs
- [x] All screens read data through one data-access layer (`lib/data/*`) so Step 2 swaps sample data for Supabase **without touching the UI**

### 1.4 Screens (all states: loading, empty, error, success)
- [x] **Public:** landing, register (with the 3 required checkboxes), pay (accounts and screenshot upload), login, forgot/reset password, pending, resubmit, terms, privacy
- [x] **Student:** dashboard, mocks list + intro, **test-taking screen** (desktop + mobile bottom-sheet palette, passage layout, keyboard shortcuts), submit dialog, result, review, topicals, topic session (instant feedback), drills, history, progress, flags, feedback, profile (with devices)
- [x] **Admin:** stats dashboard, payments queue + detail drawer, students list + detail, question bank, question editor with live preview, bulk import (upload → validation preview), tests list + builder, topics, cut-offs, flags, feedback inbox, announcements, settings, audit log
- [x] Charts (Recharts) themed with the `chart-*` tokens

### Done when
- [x] Every route in [project-overview §4](project-overview.md#4-site-map) exists and is reachable
- [ ] Every screen checked at 360 / 768 / 1280 px, in light and dark
- [x] The exam flow (start → answer → mark → submit → result → review) is fully clickable on a phone
- [x] Keyboard-only walkthrough of the exam screen works
- [ ] Clickable preview deployed to a Vercel preview URL for sign-off

---

## Step 2: Student panel

> **Goal:** make the student side real, end to end. Swap sample data for Supabase, add authentication and registration, and make every student feature work with real data, including the features listed as phase 2 in the overview.

### 2.1 Backend foundation (needed by everything after this)
- [ ] Supabase project (separate **dev** and **prod**), Supabase CLI, migrations in `supabase/migrations/`
- [x] Full schema from [project-overview §7](project-overview.md#7-database-schema-supabase-postgres), with indexes
- [x] Row Level Security on every table (students see only their own rows)
- [x] Storage buckets: `payment-proofs`, `question-media`, `feedback-media`, `imports`
- [ ] `seed.sql`: subjects, topics, cut-offs, sample questions and one full mock
- [ ] Generated TypeScript types from the database; `lib/data/*` switched from sample data to Supabase

### 2.2 Registration, login and access
- [x] Registration server action: Zod validation, auth user + `profiles` row (`pending`), then a separate payment step (`/pay`): screenshot upload + `payments` row; duplicate transaction ID blocked
- [x] Login, logout, forgot/reset password
- [x] Middleware: `/app/*` only for `approved` and not expired; `pending` → `/pay` until a payment is sent, then `/pending`, `rejected` → reason + `/resubmit`, `expired` → renewal page, `suspended` → blocked
- [x] Resubmit flow after rejection
- [x] Two-device limit: sessions recorded in `user_sessions`, the oldest is signed out on a third login, with the "used on another device" message

### 2.3 Test engine
- [x] Start an attempt (server sets `started_at` and `deadline_at`)
- [x] Questions served **without** `correct_option` or `explanation` during timed tests
- [x] Debounced autosave of every answer, mark and time spent
- [x] Server-side timer: late answers rejected, auto-submit at deadline
- [x] Resume with correct remaining time after refresh, tab close or a dropped connection
- [x] Server-side scoring (`score_attempt`): per section and total, +4 / 0 / 0
- [x] Retakes: unlimited, `attempt_number` increments

### 2.4 Results and review
- [x] Result screen: scores, correct/wrong/skipped, cut-off comparison + predictor, time analysis, topic breakdown
- [x] Retake comparison (`attempt_comparison`): vs previous and best, score trend chart
- [x] Review mode with filters (All / Correct / Wrong / Skipped / Marked)
- [x] Report question → `question_flags`; `/app/flags` shows status and admin replies

### 2.5 Practice and progress
- [x] Topicals: subject → area → topic, difficulty filter, instant feedback, reset progress
- [x] Speed drills with pace vs target
- [x] Dashboard: next-step card, predicted standing, quick stats, weakest 3 topics, resume unfinished attempts, announcement banner
- [x] History (grouped by test) and progress charts
- [x] Feedback form with screenshot; profile (target program/round, password, devices, access expiry)

### Done when
- [ ] A test student (approved by hand in the database) can do everything in [project-overview §5](project-overview.md#5-student-panel-in-detail)
- [x] Refreshing mid-mock loses nothing and the timer is right
- [x] The browser's network panel shows no correct answers during a timed test
- [x] A student can't read another student's data (checked by trying)

---

## Step 3: Admin panel

> **Goal:** make every admin screen real, so the business can run without touching the database by hand.

### 3.1 Access and safety
- [x] `/admin/*` restricted to `admin` role in middleware **and** re-checked in every server action
- [x] Every admin action written to `audit_log` (who, what, when, before/after)

### 3.2 Payments and students
- [x] Payments queue (Pending / Approved / Rejected), screenshot viewer with zoom, duplicate warnings (transaction ID + screenshot hash)
- [x] Approve (sets status, `access_expires_at` = +6 months) / reject with reason / bulk approve
- [x] Students: search, filters, detail page (payments, attempts, flags, feedback, devices + IPs, last login)
- [x] Suspend / unsuspend, extend access, send password reset, change target program, CSV export
- [x] Device-sharing flag for accounts that keep switching devices

### 3.3 Content management
- [x] Topics manager (subjects → areas → topics, ordering)
- [x] Question bank with filters, columns and bulk actions
- [x] Question editor: KaTeX fields, images, passages, method tag, live preview (desktop + mobile), validation, version history with answer-key changes highlighted
- [x] Bulk import: downloadable .xlsx/.csv templates, upload + images .zip, row-by-row validation preview, duplicate detection, import as draft, import batches with publish/rollback
- [x] Test builder: settings, add questions by search or auto-fill rules, reorder, marks per test, preview as student, warnings for unpublished/flagged questions
- [x] Cut-offs table with "current" per program and configurable predictor bands

### 3.4 Quality and communication
- [x] Flags queue grouped by question, with option distribution; fix / no change / unpublish; reply to all reporters
- [x] **Re-score affected attempts** after an answer-key change (`rescore_question`), logged
- [x] Feedback inbox with status and replies
- [x] Announcements with date ranges
- [x] Settings: price, payment accounts, access period, device limit, refund text, referral codes, timing and marking defaults, admin users

### 3.5 Stats dashboard
- [x] Top-line cards, approvals/revenue and attempts charts, average mock score, students by program/city
- [x] Referral code table (sign-ups and revenue per code)
- [x] Content health: hardest/easiest/suspicious questions, open flags, average time per topic
- [x] Date-range and round filters

### Done when
- [x] Every screen in [project-overview §6](project-overview.md#6-admin-panel-in-detail) works on real data
- [x] A full cycle works with no database access: student registers → admin approves → student takes a mock → student flags a question → admin fixes the key → attempts are re-scored
- [x] A non-admin account gets nothing from any `/admin` route or admin server action

---

## Step 4: Emails, PDFs & notifications

> **Goal:** everything that reaches the student outside the main screens.

- [ ] Resend set up with `shahkar.store` verified (SPF, DKIM, DMARC); sender `no-reply@shahkar.store`
- [ ] React Email templates in the brand style (light only, lockup header, non-affiliation footer): registration received, approved (login link + expiry), rejected (reason + resubmit link), access expiring
- [ ] Supabase Auth password-reset email using the same template style
- [x] Admin-editable approval/rejection text with preview (Settings)
- [x] PDF export route `/app/pdf/[attemptId]`: owner-only, filter choices (all / wrong / correct / skipped / marked), cover page with scores and cut-off comparison, maths pre-rendered to SVG, images, name + email watermark on every page
- [x] In-app notifications: re-scored attempts, flag resolved, with an unread count in the header

### Done when
- [ ] Every email checked in Gmail (web + phone) and Outlook, and none land in spam
- [ ] A 90-question PDF with maths and images generates in under 10 seconds and looks right
- [x] Another student's attempt ID returns 404 from the export route

---

## Step 5: Content

> **Goal:** have enough original, checked questions that the product is worth paying for on day one. This runs alongside Step 4 once the admin import tools from Step 3 work.

- [x] Topic list finalised for Maths and English, matched to IBA's Fall 2027 syllabus
- [ ] Question-writing guide: KaTeX style, difficulty definitions, explanation format (show the no-calculator method), image rules from `styling.md` §8
- [ ] **Launch target** (adjust to capacity): at least **5 full mocks** (450 questions), plus **20+ questions per topic** for topicals
- [ ] Every question reviewed by a second person (answer key, wording, explanation) before publishing
- [ ] Mocks balanced by topic and difficulty using test-builder rules
- [ ] Past cut-offs entered with source links
- [ ] Original questions only (no copying from IBA or other providers), as required in [project-overview §14](project-overview.md#14-non-functional-requirements)

### Done when
- [ ] Launch target met, all of it published and second-checked
- [ ] Every mock has been sat in full by at least one tester, with timings recorded

---

## Step 6: Security hardening

> **Goal:** close every gap before real money and real students arrive.

- [ ] RLS policy review, table by table, with a test for each policy
- [x] Answer-stripping check on every route and server action used during a timed test
- [x] Rate limits: login, registration, password reset, flags, feedback, PDF export
- [x] Uploads: type and size checked on the server, images re-encoded, private buckets served only through short-lived signed URLs
- [ ] Device limit and session revocation tested across browsers
- [ ] Secrets only in Vercel environment variables; the service-role key never reaches the browser
- [x] Security headers (CSP, HSTS, frame-ancestors, referrer policy)
- [ ] Database backups on (Supabase point-in-time recovery) and a restore tested once
- [ ] Privacy page lists what is stored (payment screenshots, IPs for device limits) and how long it's kept

### Done when
- [ ] A self-review against the OWASP Top 10 finds nothing open
- [ ] A second person tries to break access rules and fails

---

## Step 7: Testing & QA

> **Goal:** prove it works, automatically and by hand.

- [ ] **Unit tests** (Vitest): scoring, predictor bands, score scaling, attempt comparison, import validation, Zod schemas
- [ ] **Database tests**: `score_attempt`, `rescore_question`, RLS policies
- [ ] **End-to-end tests** (Playwright), run in CI on every pull request: register → approve → login; full mock with refresh mid-test and auto-submit at deadline; review + flag; PDF export; admin bulk import; third-device sign-out
- [ ] **Accessibility**: axe checks in Playwright on key pages *(done for the Step 1 UI, `e2e/a11y.spec.ts`)*; a manual screen-reader pass (NVDA + TalkBack) of the exam
- [ ] **Visual check**: the `/admin/design` catalogue reviewed in light and dark
- [ ] **Real devices**: a cheap Android phone, an iPhone, a low-end laptop; Chrome, Safari, Firefox
- [ ] **Load test**: 300 students starting the same mock in the same minute (k6 or similar) with autosave running

### Done when
- [ ] CI is green and blocks merges on failure
- [ ] No open bugs that lose answers, break the timer, mis-score or leak data

---

## Step 8: Performance & monitoring

> **Goal:** fast on a 4G phone, safe during an exam, and problems visible before students report them.

- [ ] Performance budget: test screen interactive in **< 2 s on 4G**; LCP < 2.5 s, INP < 200 ms, CLS < 0.1 on key pages
- [ ] Next few questions and their images preloaded during a test; images resized and served as WebP/AVIF
- [ ] KaTeX CSS/fonts loaded only where maths appears
- [ ] Offline handling during a test: answers queued on the device and synced on reconnect, with the offline bar from `styling.md` §9.9
- [ ] Sentry for front-end and server errors, with attempt ID tags (no personal data in reports)
- [ ] Vercel Analytics / Speed Insights
- [ ] Alerts: error spikes, failed emails, slow autosave
- [ ] Uptime monitor on the site and a health-check route

### Done when
- [ ] Lighthouse mobile ≥ 90 for performance and accessibility on the landing page, dashboard and exam
- [ ] Turning the network off mid-mock and back on loses no answers

---

## Step 9: Beta & launch

> **Goal:** go live safely, first with a small group, then for everyone.

- [ ] Production Supabase + Vercel; `prep.shahkar.store` DNS and HTTPS
- [ ] Landing page final: price, payment details, FAQ, refund notice, non-affiliation notice, real screenshots, tagline
- [ ] Terms and privacy pages final
- [ ] Settings filled in: price, JazzCash / Easypaisa / bank accounts, referral codes
- [ ] **Closed beta** with 15–30 students (free or discounted): watch payment approval speed, exam stability, confusing screens; fix what they find
- [ ] Admin runbook: approving payments, handling rejections, answering flags, what to do if an exam breaks
- [ ] Launch day: announcement on Instagram/WhatsApp, admin watching the payments queue and Sentry

### Done when
- [ ] The first paying students have been approved, have taken a mock, and nothing was lost
- [ ] Beta feedback has been triaged and every launch-blocking item fixed

---

## Step 10: Post-launch growth

> **Goal:** improve from real usage and add the later features.

- [ ] Weekly review of stats, flags, feedback and suspicious questions; fix content fast
- [ ] Update cut-offs and the mock format whenever IBA publishes changes
- [ ] Access-expiry reminder emails (7 days before)
- [ ] Reviewer role (edit questions and handle flags; no payments or revenue)
- [ ] Leaderboards (opt-in, by mock)
- [ ] Interview prep module
- [ ] More mocks and topical sets based on which topics students are weakest in
- [ ] Renewal flow for the next admission cycle

### Done when
This step doesn't end; it's the ongoing cycle after launch. Review this roadmap at the start of each admission cycle.

---

*Keep this file up to date: tick boxes as work lands, and if the order changes, change it here first.*
