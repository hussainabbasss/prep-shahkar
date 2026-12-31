# Shahkar Prep — Project Overview

Shahkar Prep is a paid web platform for students preparing for the IBA Karachi undergraduate aptitude test (Maths + English, SAT-level, no calculator). Students register with proof of payment, an admin approves them, and they get full access to timed mock exams, topic practice, calculator-free drills, detailed results, and PDF exports of their attempts.

- **Live at:** `prep.shahkar.store` (subdomain of an existing domain)
- **Access model:** pay to register. There is no free tier and no public quiz. Nobody can log in until an admin approves their payment.
- **Access period:** 6 months from the date of approval.
- **Refunds:** not applicable. Stated on the landing page, the registration form (required checkbox) and the terms page. Printed books: damaged or wrong books are replaced free if reported within 7 days of delivery, with no other returns or refunds (shown before paying, on My books and in the terms).
- **Study material (`/study-material`):** printed books sold to anyone, no account needed. Maths Rs 2,500, English Rs 2,500, mock test Rs 1,000, or all three for Rs 5,000, delivery included. Admins change the prices in Settings → Books. Payment is by transfer and screenshot, checked by hand under Book orders. Students follow orders in My books; everyone else uses the private `/order/<id>` link in their email, which hides the address and phone number.
- **Devices:** an account can be logged in on at most 2 devices at a time.
- **Not affiliated with IBA Karachi.** This must be stated in the footer and on the registration page.

---

## 1. Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | **Next.js 15** (App Router, TypeScript, Server Components, Server Actions) | One codebase for student app, admin panel and API |
| Database, auth, files | **Supabase** (Postgres, Auth, Storage, Row Level Security) | Easy setup, auth + storage built in, RLS for security |
| Styling / UI | **Tailwind CSS** + **shadcn/ui** (Radix primitives) | Fast, accessible, consistent components |
| Forms / validation | **React Hook Form** + **Zod** | Same schemas on client and server |
| Maths rendering | **KaTeX** (via `react-katex` or a small wrapper) | Fast LaTeX rendering for fractions, exponents, roots |
| Bulk upload parsing | **SheetJS (`xlsx`)** for .xlsx, **Papa Parse** for .csv | Admins upload Excel or CSV |
| PDF export | **@react-pdf/renderer** (server-side route) | Builds PDFs from React components; maths pre-rendered (see §11) |
| Charts (stats) | **Recharts** | Admin stats and student progress charts |
| Email | **Resend** | Transactional emails (approval, rejection) |
| Server state | **TanStack Query** (client-side where needed) | Caching for dashboards and test state |
| Hosting | **Vercel** | Native Next.js hosting, custom subdomain |
| Monitoring | **Sentry** (free tier) | Catch errors during exam sessions |

---

## 2. User roles and account states

### Roles
- **Student**: uses the student panel.
- **Admin**: full access to the admin panel. Optionally a **Reviewer** role later (can edit questions and handle flags, but can't approve payments or see revenue).

### Student account states

| State | Meaning | Can log in? |
| --- | --- | --- |
| `pending` | Registered. Either hasn't paid yet (no payment waiting), or has sent a payment and is waiting for admin | No: sees the payment page (`/pay`) until they send a payment, then "We're verifying your payment" (`/pending`) |
| `approved` | Payment verified | Yes, full access until `access_expires_at` |
| `rejected` | Payment couldn't be verified | No: sees the reason and a "Resubmit payment" option |
| `suspended` | Blocked by admin (e.g. account sharing) | No |
| `expired` | Access period ended (end of admission cycle) | No: sees a renewal option |

---

## 3. Registration and payment flow

1. **Landing page** (`/`) explains the product and price.
2. **Registration form** (`/register`), with no payment needed:
   - Full name, email, phone (WhatsApp), password, city, school/college
   - Target program (BS CS, BBA, BS ACF, BS Economics, etc.) and target round (Round 1/2/3)
   - Optional ambassador / referral code
   - Required checkboxes: agrees to the terms, understands that **refunds are not applicable**, and the "not affiliated with IBA" notice
3. On submit: Supabase Auth user and `profiles` row are created with `status = pending`, the student is signed in and taken to `/pay`, and an email goes out with the payment accounts and a link to `/pay`.
4. **Payment page** (`/pay`), straight away or any time later after logging in: payment accounts (set by admin in Settings), payment method, transaction ID, amount, and the **payment screenshot** (image, max 5 MB, jpg/png/webp). The screenshot goes to the private `payment-proofs` bucket and a `payments` row is created. Admins see students who haven't paid as "Not paid".
5. Student sees `/pending`: "We're verifying your payment", and gets an email saying we have it.
6. **Admin reviews** in the Payments queue: views screenshot, checks transaction ID, approves or rejects with a reason.
7. **On approval:** status → `approved`, `access_expires_at` = approval date + 6 months, and an **approval email** is sent: "Your payment is verified — you can now log in" with a login link.
8. **On rejection:** status → `rejected`, **rejection email** with the reason and a link to resubmit (a new screenshot + transaction ID on `/resubmit`).
9. Duplicate protection: the same transaction ID can't be used twice; admins see a warning if a screenshot hash or transaction ID matches an earlier payment.

Login is blocked in middleware for every status except `approved`.

---

## 4. Site map

### Public
| Route | Page |
| --- | --- |
| `/` | Landing page: what it is, features, price, FAQ |
| `/register` | Registration form (no payment needed) |
| `/pay` | Payment accounts and screenshot upload, for students who haven't paid yet |
| `/login` | Login |
| `/forgot-password`, `/reset-password` | Password reset (Supabase Auth) |
| `/pending` | Waiting-for-approval screen |
| `/resubmit` | Resubmit payment after rejection |
| `/terms`, `/privacy` | Legal pages, including the non-affiliation notice |

### Student panel (`/app/...`, approved students only)
| Route | Page |
| --- | --- |
| `/app` | Dashboard |
| `/app/mocks` | Mock exam list |
| `/app/mocks/[testId]` | Mock exam intro (rules, timing, start) |
| `/app/attempt/[attemptId]` | **Test-taking screen** (shared by all test types) |
| `/app/attempt/[attemptId]/result` | Result screen |
| `/app/attempt/[attemptId]/review` | Question-by-question review |
| `/app/topicals` | Topic practice list |
| `/app/topicals/[topicId]` | Topic practice session |
| `/app/drills` | Speed drills |
| `/app/history` | All past attempts |
| `/app/progress` | Progress and analytics |
| `/app/flags` | Questions I've flagged, with status of each report |
| `/app/feedback` | Send general feedback |
| `/app/profile` | Profile, target program, password, access expiry |

### Admin panel (`/admin/...`, admins only)
| Route | Page |
| --- | --- |
| `/admin` | Stats dashboard |
| `/admin/payments` | Payment approval queue |
| `/admin/students` | Student list |
| `/admin/students/[id]` | Student detail |
| `/admin/questions` | Question bank |
| `/admin/questions/new`, `/admin/questions/[id]` | Question editor |
| `/admin/questions/import` | Bulk upload (CSV / Excel) |
| `/admin/tests` | Tests list (mocks, drills, topic sets) |
| `/admin/tests/[id]` | Test builder |
| `/admin/topics` | Subjects and topics |
| `/admin/cutoffs` | Past IBA cut-offs (for the predictor) |
| `/admin/flags` | Flagged-question review queue |
| `/admin/mail` | Emails sent to the support address, with replies |
| `/admin/feedback` | Feedback inbox |
| `/admin/announcements` | Banners shown on student dashboards |
| `/admin/settings` | Price, payment accounts, access period, email templates, timing defaults |
| `/admin/audit-log` | Every admin action |

---

## 5. Student panel in detail

### 5.1 Dashboard (`/app`)
- Greeting, target program, days left until their selected test round
- **"Next step" card**: one suggested action (resume an unfinished attempt, weakest topic, next mock)
- **Predicted standing**: latest mock score vs the latest cut-off for their program: *Safe / Borderline / Below*
- Quick stats: mocks taken, average score, accuracy in Maths and English, questions answered
- Weakest 3 topics with "Practise now" buttons
- Announcement banner (from admin)
- Unfinished attempts with "Resume"

### 5.2 Test types
All use the same test engine and the same attempt screen; they differ in settings.

| Type | Timed | Feedback during test | Typical size |
| --- | --- | --- | --- |
| **Mock exam** | Yes: 2 h 45 min, one shared timer, matching the IBA pattern | None until submitted | 90 questions (45 Maths + 45 English) |
| **Topical** | No | Instant: answer checked and explanation shown after each question | Any |
| **Speed drill** | Yes, short (e.g. 10 questions in 12 minutes) | None until submitted | 10–20 |

**Mock format follows the IBA test pattern:** 45 Maths + 45 English MCQs, 4 marks each (180 + 180 = 360), **no negative marking**, 2 hours 45 minutes for the whole paper, and students may move between sections freely. The 360-mark total comes from IBA's official result sheets, and IBA has officially discontinued negative marking ([IBA notice](https://iba.edu.pk/News/ImportantNotificationforProspectiveCandidates.pdf)). The 45 + 45 count and 2 h 45 min timing are what prep providers and past test-takers report, since IBA doesn't publish them. These stay as settings so they can be changed if IBA changes the pattern.

### 5.3 Test-taking screen (`/app/attempt/[attemptId]`)
**Layout (desktop):** question area on the left, question palette on the right. **Mobile:** palette in a bottom sheet.

- **Header:** test name, section, **countdown timer** (turns amber at 10 min, red at 2 min), Submit button
- **Question area:**
  - Question number and section (Maths / English)
  - Passage panel for reading-comprehension questions (shared passage shown beside or above its questions)
  - Question stem with **KaTeX maths** and an optional **image** (geometry, graphs)
  - 4 options (A–D), also KaTeX-capable; click to select, click again to clear
  - **Mark for review** toggle (bookmark to return to later, during the test)
  - **Report question** button (see §5.6), available during and after the test
  - Previous / Next buttons
- **Question palette:** a numbered grid, colour-coded: answered, not answered, marked for review, answered + marked, current. Filters: all / unanswered / marked.
- **Built-in scratchpad (optional):** none at launch. The real test is on paper, so students are told to use rough paper.
- **No calculator:** none provided, by design.

**Behaviour:**
- **Autosave** every answer change to the server (debounced), so a refresh or dropped connection loses nothing
- **Server-authoritative timer:** `started_at` and `duration` stored server-side; the client timer is display only. If time runs out, the attempt auto-submits; late answers are rejected by the server
- **Resume:** closing the tab and returning resumes with the correct remaining time
- **Submit confirmation:** shows counts of answered, unanswered and marked questions before final submit
- Time spent per question is tracked (for analytics and the result screen)

### 5.4 Result screen (`/app/attempt/[attemptId]/result`)
- **Score summary:** total and per section (e.g. Maths 112/180, English 128/180, Total 240/360), plus correct / wrong / skipped counts
- **Cut-off comparison:** score vs the latest cut-off for the student's target program, per section and total, with a *Safe / Borderline / Below* label and the round the cut-off is from
- **Time analysis:** total time used, average time per question, slowest questions
- **Topic breakdown:** accuracy per topic, sorted weakest first, with "Practise this topic" links
- **Retake comparison (score report):** when the student has taken this test before, a side-by-side of this attempt vs the previous one and vs their best: change in total and per-section score (e.g. Maths +16, English −4), change in correct / wrong / skipped, change in time used, topics that improved or got worse, and questions that went from wrong to right or right to wrong. A line chart shows the score across all attempts of this test
- **Buttons:** Review answers · Export PDF · Retake · Back to dashboard
- **Retakes are unlimited** for every test. Each retake is a new attempt; earlier attempts are kept for comparison

### 5.5 Review mode (`/app/attempt/[attemptId]/review`)
- Filter tabs: **All · Correct · Wrong · Skipped · Marked for review**
- Each question shows: stem, all options, **student's answer**, **correct answer**, **explanation** (KaTeX + optional image), time spent, topic
- **Report question** button on every question

### 5.6 Reporting a question ("I think this answer is wrong")
- Opens a small form: reason (dropdown: *Wrong answer key*, *Two correct options*, *Typo / unclear wording*, *Explanation is wrong*, *Image or maths not showing*, *Other*), an optional comment, and an optional suggested correct option
- Creates a `question_flags` row linked to the question and the attempt
- Student sees the flag's status in `/app/flags`: *Open → Under review → Fixed / No change needed*, with the admin's reply
- If a flag leads to an answer-key change, affected attempts can be **re-scored** (admin action, see §6.6), and those students are told their score changed

### 5.7 Export to PDF
Available from the result screen and review mode. Student chooses what to include:
- **All questions** / **Wrong only** / **Correct only** / **Skipped only** / **Marked for review** (any combination)
- Each question in the PDF: number, topic, stem (maths rendered), image, options, **their answer**, **correct answer**, **explanation**
- Cover page: student name, test name, date, scores per section, cut-off comparison
- Footer on every page: student's name and email (watermark to discourage sharing) and "Shahkar Prep — not affiliated with IBA Karachi"
- Generated server-side in a route handler (`/api/export/[attemptId]`); only the attempt's owner can download it

### 5.8 Topicals (`/app/topicals`)
- Grouped by subject → area → topic (e.g. *Maths → Algebra → Linear equations in 1 variable*)
- Each topic card: question count, progress (answered / total), accuracy, last practised
- Session: instant checking with explanation after each answer; "Reset topic progress" option
- Students can choose difficulty (Easy / Medium / Hard / Mixed)
- Questions used in a mock or speed drill (even a draft one) never appear here, so practice can't give away a test's answers

**Topics follow IBA's published syllabus** (SAT level, all undergraduate programs, applicable from the Fall 2027 admission tests). Nothing outside it is included.

| Subject | Area | Topics |
| --- | --- | --- |
| Maths | Geometry and Trigonometry | Area and volume formulas; Lines, angles, and triangles; Right triangles and trigonometry; Circles |
| Maths | Problem Solving & Data Analysis | Ratios, rates, proportional relationships, and units; Percentages; One-variable data; Two-variable data; Inference from sample statistics and margin of error; Evaluating statistical claims; Probability; Conditional probability |
| Maths | Algebra | Linear equations in 1 variable; Linear equations in 2 variables; Linear functions; Systems of 2 linear equations in 2 variables; Linear inequalities in 1 or 2 variables |
| Maths | Advanced Math | Equivalent expressions; Nonlinear equations in 1 variable; Systems of equations in 2 variables; Nonlinear functions |
| English | Reading | Reading comprehension |
| English | Vocabulary | Fill in the blanks; Synonyms; Antonyms |

### 5.9 (removed)
The No-Calculator Lab was dropped in December 2026. Every solution shows the hand method instead.

### 5.10 Speed drills (`/app/drills`)
- Short timed sets per subject or mixed
- Result shows questions per minute vs target pace (target = test duration ÷ question count)

### 5.11 History and progress
- `/app/history`: every attempt with type, date, score, duration; open result / review / export. Attempts of the same test are grouped, showing attempt number, best score and the change from the previous attempt
- `/app/progress`: score trend over mocks (line chart), accuracy per topic (bar chart), questions answered per day, average time per question by section

### 5.12 Feedback (`/app/feedback`)
- Category (Bug, Feature request, Content, Payment, Other), message, optional screenshot
- Student sees their past feedback and admin replies

### 5.13 Profile (`/app/profile`)
- Name, phone, city, target program and round (changes the cut-off comparison), change password, access expiry date (6 months from approval)
- **Active devices** (max 2): device name, last active, "Sign out this device"

---

## 6. Admin panel in detail

### 6.1 Stats dashboard (`/admin`)
**Top-line cards:**
- Total students (approved), pending approvals, rejected, revenue (sum of approved payments), new approvals today / this week
- Active students (logged in within 7 days), attempts today, total questions answered

**Website visitors:** page views, unique visitors (one per browser), the share who registered and the share who bought (an approved payment), plus visits per day. Counts the public pages only (`lib/visits.ts`), not login or logged-in people, and ignores the round filter.

**Charts:**
- Approvals and revenue per day (line)
- Attempts per day by type (stacked bars)
- Average mock score over time (line)
- Students by target program and city (bars)
- Referral / ambassador codes: sign-ups and revenue per code (table)

**Content health:**
- Questions by subject / topic / difficulty, and how many are published vs draft
- Open flags count, oldest open flag age
- **Hardest questions** (lowest % correct), **easiest**, and **suspicious** ones (e.g. a wrong option chosen more often than the correct one, a likely wrong answer key)
- Average time per question by topic

Filter all stats by date range and target round.

### 6.2 Payment approval queue (`/admin/payments`)
- Tabs: **Pending · Approved · Rejected**
- Each row: student name, email, phone, method, transaction ID, amount, referral code, submitted at, duplicate warnings
- Detail drawer: full-size screenshot (zoom), all registration data, buttons **Approve** / **Reject (with reason)**
- Bulk approve for verified rows
- Every decision records the admin and time in the audit log and triggers the email

### 6.3 Students (`/admin/students`)
- Search and filter by status, program, city, round, referral code, sign-up date
- Student detail: profile, payment history, attempts and scores, flags and feedback submitted, last login
- **Send reminder to all:** emails everyone who registered but hasn't paid, with the payment accounts and the `/pay` link; skips anyone reminded in the last 24 hours, and each reminder is in the audit log
- Actions: suspend / unsuspend, extend access, reset password email, change target program, export student list (CSV)

### 6.4 Question bank (`/admin/questions`)
- Table with search and filters: subject, topic, difficulty, status (draft / published / archived), source (manual / bulk import batch), has-open-flags, used-in-test
- Columns: ID, stem preview, topic, difficulty, % correct, times answered, open flags, status
- Bulk actions: publish, unpublish, archive, change topic/difficulty, add to a test

### 6.5 Question editor (`/admin/questions/new`, `/admin/questions/[id]`)
- Fields: subject, topic, difficulty, **stem** (textarea with KaTeX syntax `$...$` / `$$...$$`), **image upload** (optional), **passage** (pick an existing passage or create one, for reading comprehension), **4 options** (each KaTeX-capable, optional image), **correct option**, **explanation** (KaTeX + optional image), **method tag** (optional), estimated time (seconds), status
- **Live preview** exactly as students will see it, desktop and mobile
- Validation: exactly one correct option, no empty options, no duplicate options, KaTeX must parse without errors
- **Version history:** each save creates a `question_versions` row (who, when, what changed); answer-key changes are highlighted

### 6.6 Bulk upload (`/admin/questions/import`)
1. **Download template** (.xlsx and .csv) with these columns:
   `subject, topic, difficulty, passage_ref, stem, option_a, option_b, option_c, option_d, correct_option, explanation, image_filename, explanation_image_filename, method_tag, est_time_seconds, tags`
   - `correct_option` is A/B/C/D
   - Maths written in KaTeX syntax inside cells
   - `passage_ref` links several rows to one passage (passages go in a second sheet/file: `passage_ref, title, text`)
2. **Upload** the .xlsx / .csv, plus an optional **.zip of images** whose filenames match `image_filename`
3. **Validation preview:** every row parsed and checked (missing fields, invalid `correct_option`, unknown topic, KaTeX errors, missing images, **possible duplicates** of existing questions by normalised stem text). Rows shown as valid / warning / error, with rendered previews
4. Admin can fix errors in the file and re-upload, or import only valid rows
5. **Import as draft** (default) or publish immediately. Each import is saved as an **import batch** (who, when, file name, row counts) so a whole batch can be found, reviewed, published or rolled back together

### 6.7 Tests (`/admin/tests`, `/admin/tests/[id]`)
- Create a test: name, type (mock / topical set / speed drill), duration, sectioned or combined timer, section order, published or draft, visible from date. Retakes are always unlimited. Defaults for mocks follow the IBA pattern (90 questions, 2 h 45 min, one shared timer)
- **Add questions** manually (search the bank) or **auto-fill** by rules (e.g. "45 Maths: 10 algebra, 8 geometry…, 45 English: …", difficulty mix), then reorder
- Marks per question configurable per test. Default, matching IBA: **+4 correct, 0 wrong, 0 skipped** (no negative marking)
- Preview the test as a student
- Warn if the test uses unpublished questions or questions with open flags

### 6.8 Topics (`/admin/topics`)
Manage subjects → areas → topics (names, order, descriptions). Topics drive filtering, practice and analytics.

### 6.9 Cut-offs (`/admin/cutoffs`)
- Table of past IBA cut-offs: program, round, year, Maths cut-off, English cut-off, total cut-off, maximum marks, source URL
- Used by the result screen and dashboard predictor. Admin marks which entry is "current" per program
- Predictor bands configurable (e.g. *Safe* = total ≥ cut-off + 30, *Borderline* = within ±30, *Below* = under cut-off − 30, and any section below its cut-off = *Below*)

### 6.10 Flagged questions (`/admin/flags`)
- Grouped by question: number of reports, reasons, comments, suggested answers, % of students who chose each option
- Actions: **Fix question** (opens editor), **Mark no change needed** (with a reply to students), **Unpublish**
- If the answer key changes: **Re-score affected attempts** button. Recalculates scores for every attempt that included the question, logs the change, and notifies affected students in-app
- Replies are shown to every student who flagged it

### 6.11 Feedback inbox (`/admin/feedback`)
Filter by category and status (new / in progress / resolved), reply to the student, attach screenshot view.

**Mail (`/admin/mail`)**: emails sent to the support address, grouped by sender. Resend receives them and the server copies them into `support_mail` whenever an admin uses the panel. Shown as plain text only. Admins reply from the support address, in the same thread. Attachments stay at Resend for 30 days. The live site reads `support@prep.shahkar.store`; dev and local copies read `dev-support@prep.shahkar.store`.

### 6.12 Announcements (`/admin/announcements`)
Banner text, type (info / warning), active from–to dates. Shown on the student dashboard.

### 6.13 Settings (`/admin/settings`)
- Price (**Rs 1,000**), payment accounts shown on landing/registration (JazzCash, Easypaisa, bank)
- Access period (default **6 months** from approval)
- Maximum devices per account (default **2**)
- Refund policy text (default: refunds are not applicable)
- Referral codes (code, ambassador name, commission per sale, active)
- Email templates (approval, rejection) with preview
- Default test timing and marking scheme
- Admin users and roles

### 6.14 Audit log (`/admin/audit-log`)
Every admin action: approvals, rejections, question edits (especially answer-key changes), re-scores, suspensions, setting changes. Who, what, when, before/after.

---

## 7. Database schema (Supabase Postgres)

All tables have `id uuid primary key default gen_random_uuid()` and `created_at timestamptz default now()` unless noted.

**profiles** — one per auth user
`id (= auth.users.id)`, `full_name`, `email`, `phone`, `city`, `institution`, `target_program`, `target_round`, `role` (`student` | `admin` | `reviewer`), `status` (`pending` | `approved` | `rejected` | `suspended` | `expired`), `access_expires_at`, `referral_code_id`, `approved_at`, `approved_by`, `last_login_at`

**payments**
`user_id`, `method`, `transaction_id` (unique), `amount`, `screenshot_path`, `screenshot_hash`, `status` (`pending` | `approved` | `rejected`), `rejection_reason`, `reviewed_by`, `reviewed_at`

**referral_codes**
`code` (unique), `ambassador_name`, `commission`, `active`

**subjects** — `name`, `order`
**topics** — `subject_id`, `area`, `name`, `description`, `order`

**passages** — `title`, `text` (KaTeX-capable), `image_path`

**questions**
`subject_id`, `topic_id`, `passage_id` (nullable), `difficulty` (`easy` | `medium` | `hard`), `stem`, `stem_image_path`, `options` (jsonb: `[{key:"A", text, image_path}, ...]`), `correct_option` (A–D), `explanation`, `explanation_image_path`, `method_tag`, `est_time_seconds`, `tags` (text[]), `status` (`draft` | `published` | `archived`), `import_batch_id`, `version` (int), `created_by`, `updated_at`

**question_versions** — `question_id`, `version`, `snapshot` (jsonb), `changed_by`, `change_note`

**import_batches** — `file_name`, `uploaded_by`, `total_rows`, `imported_rows`, `error_rows`, `status`

**tests**
`name`, `type` (`mock` | `topical` | `speed`), `duration_seconds` (nullable; mocks default 9900 = 2 h 45 min), `sectioned` (bool, default false), `sections` (jsonb: order + per-section duration), `marks_correct` (default 4), `marks_wrong` (default 0), `marks_skipped` (default 0), `instant_feedback` (bool), `status`, `visible_from`

**test_questions** — `test_id`, `question_id`, `section`, `position`

**attempts**
`user_id`, `test_id` (nullable for ad-hoc topical sessions), `attempt_number` (1, 2, 3… per user per test), `type`, `status` (`in_progress` | `submitted` | `auto_submitted`), `started_at`, `deadline_at`, `submitted_at`, `score_total`, `score_by_section` (jsonb), `correct_count`, `wrong_count`, `skipped_count`, `rescored_at`

**attempt_answers**
`attempt_id`, `question_id`, `question_version`, `selected_option` (nullable), `is_correct`, `marked_for_review` (bool), `time_spent_seconds`, `answered_at`

**question_flags**
`question_id`, `attempt_id`, `user_id`, `reason`, `comment`, `suggested_option`, `status` (`open` | `under_review` | `fixed` | `no_change`), `admin_reply`, `resolved_by`, `resolved_at`

**feedback** — `user_id`, `category`, `message`, `screenshot_path`, `status`, `admin_reply`

**cutoffs** — `program`, `round`, `year`, `maths_cutoff`, `english_cutoff`, `total_cutoff`, `maths_max`, `english_max`, `total_max`, `source_url`, `is_current`

**announcements** — `text`, `type`, `active_from`, `active_to`

**settings** — key/value (jsonb) for price, payment accounts, access period, predictor bands, defaults

**user_sessions** — `user_id`, `session_id`, `device_label` (browser + OS), `ip`, `last_seen_at`, `revoked_at`

**audit_log** — `actor_id`, `action`, `entity`, `entity_id`, `before` (jsonb), `after` (jsonb)

**notifications** — `user_id`, `type` (e.g. `rescored`, `flag_resolved`), `payload`, `read_at`

**site_visitors** — `id` (random, from the `sp_visitor` cookie), `first_seen`, `user_id` (set on registration)

**page_views** — `visitor_id`, `path`, `viewed_at`

Useful **views / functions:**
- `site_stats(days)`: visits and conversion for the admin dashboard
- `question_stats` view: times answered, % correct, option distribution, avg time
- `topic_accuracy(user_id)` function for dashboards
- `attempt_comparison(attempt_id)` function: diff against the previous and best attempt of the same test (scores, counts, topics, questions that changed)
- `score_attempt(attempt_id)` and `rescore_question(question_id)` Postgres functions (scoring runs server-side only)

---

## 8. Storage buckets (Supabase Storage)

| Bucket | Access | Contents |
| --- | --- | --- |
| `payment-proofs` | Private: owner can upload; admins can read | Payment screenshots |
| `question-media` | Read for approved students (signed URLs), write for admins | Question, option, explanation and passage images |
| `feedback-media` | Private: owner + admins | Feedback screenshots |
| `imports` | Admins only | Uploaded CSV/XLSX/ZIP files for bulk import |

---

## 9. Security

- **Row Level Security on every table.** Students read/write only their own profile, attempts, answers, flags and feedback. Questions are readable only by approved students and only through the attempt flow.
- **Correct answers never sent to the client during a timed test.** `correct_option` and `explanation` are fetched only after submission (or per question in instant-feedback modes). Questions for an in-progress test are served through a server function that strips them.
- **Scoring is server-side** (Postgres function / server action), never trusted from the client.
- **Middleware** blocks `/app/*` for any status except `approved` (and access not expired), and `/admin/*` for non-admins.
- Admin actions go through server actions that re-check the role.
- Rate limits on login, registration and flag/feedback submission.
- **2 devices at a time:** each login registers a session in `user_sessions`. When a third device logs in, the oldest session is signed out, and the student sees "You were logged out because your account was used on another device." Students can see and sign out their devices in Profile; admins can see each student's devices and IPs and get a flag when an account keeps switching between many devices (likely sharing).
- PDF exports watermarked with the student's name and email.
- Uploads: file type and size checked on client and server; images re-encoded on upload.

---

## 10. Emails (Resend)

Every email uses one design, in `lib/email-template.ts`: the logo on navy, then a title, message and button, then a box with the details that matter (payment accounts, order, access date), then contact details. Replies to any email go to the support address and show on `/admin/mail`.

| Trigger | Email |
| --- | --- |
| Registration submitted | "Finish your registration": the price, our payment accounts and a link to `/pay` |
| First payment sent | "We've got your payment": we're checking it |
| Payment approved | "You're in — log in to Shahkar Prep" with login link and access expiry |
| Payment rejected | Reason + link to `/resubmit` |
| Password reset | Link that works for 1 hour |
| Book order placed or updated | Books, total, status, courier and tracking number, with a link to follow it |
| Payment reminder (sent by an admin) | Same details as "Finish your registration" |
| Books email (sent by an admin from Book orders) | Photos, prices and an order link. Skips suspended students, buyers, anyone emailed in the last 7 days and anyone who opted out; has a "Stop email offers" link to `/unsubscribe` |
| Reply from `/admin/mail` | The admin's message |
| Access expiring soon (optional) | 7 days before `access_expires_at` |

Sender: `no-reply@shahkar.store` (domain verified in Resend).

---

## 11. Maths and images

- Authors write maths in **KaTeX syntax**: inline `$\frac{3}{4}x + 2 = 11$`, block `$$x = \frac{-b \pm \sqrt{b^2-4ac}}{2a}$$`
- Rendered with KaTeX everywhere (test screen, review, editor preview, bulk-import preview)
- **PDF export:** KaTeX expressions are pre-rendered to SVG server-side (e.g. with MathJax's SVG output in the export route) and embedded as images in the PDF, since `@react-pdf/renderer` can't render HTML
- Images: stored in `question-media`, served via signed URLs, displayed responsively with a max height; admins can add alt text

---

## 12. Scoring and predictor logic

- Per test: `score = correct × marks_correct + wrong × marks_wrong + skipped × marks_skipped`, per section and total
- Mocks: 45 Maths + 45 English at +4 each → 180 + 180 = 360, matching IBA's result sheets. No negative marking, as IBA has discontinued it
- **Predictor:** compares section scores and total against the `is_current` cut-off for the student's `target_program`; any section under its cut-off → *Below*; otherwise the total decides *Safe / Borderline / Below* using the bands in Settings
- If a mock's maximum marks differ from IBA's, scores are scaled to the cut-off's maximum before comparing

---

## 13. Folder structure (Next.js App Router)

```
shahkar-prep/
├── app/
│   ├── (public)/
│   │   ├── page.tsx                 # landing
│   │   ├── register/  login/  pending/  resubmit/
│   │   ├── forgot-password/  reset-password/
│   │   └── terms/  privacy/
│   ├── app/                         # student panel
│   │   ├── layout.tsx               # sidebar + auth guard
│   │   ├── page.tsx                 # dashboard
│   │   ├── mocks/  topicals/  drills/
│   │   ├── attempt/[attemptId]/ (page, result/, review/)
│   │   ├── history/  progress/  flags/  feedback/  profile/
│   ├── admin/
│   │   ├── layout.tsx               # admin nav + role guard
│   │   ├── page.tsx                 # stats
│   │   ├── payments/  students/  questions/ (new/, [id]/, import/)
│   │   ├── tests/  topics/  cutoffs/  flags/  feedback/
│   │   ├── announcements/  settings/  audit-log/
│   └── api/
│       ├── export/[attemptId]/route.ts   # PDF export
│       └── import/route.ts               # bulk import processing
├── components/
│   ├── ui/                          # shadcn/ui
│   ├── test-engine/                 # QuestionView, Palette, Timer, OptionList, PassagePanel
│   ├── math/                        # KaTeX renderer
│   ├── charts/
│   └── admin/
├── lib/
│   ├── supabase/ (client.ts, server.ts, middleware.ts)
│   ├── validation/                  # Zod schemas
│   ├── scoring.ts  predictor.ts
│   ├── import/ (parse-xlsx.ts, parse-csv.ts, validate-rows.ts)
│   ├── pdf/ (AttemptPdf.tsx, render-math.ts)
│   └── email/ (templates/, send.ts)
├── supabase/
│   ├── migrations/                  # schema, RLS policies, functions
│   └── seed.sql                     # subjects, topics, cut-offs
├── middleware.ts                    # status + role gating
└── public/templates/                # bulk-import templates (.xlsx, .csv)
```

---

## 14. Non-functional requirements

- **Mobile-first:** the whole student panel, including the test screen, must work on a phone
- **Reliability during tests:** autosave, resume, server-side timer; no answers lost on refresh or connection drop
- **Performance:** test screen loads in under 2 seconds on 4G; questions and images preloaded for the next few questions
- **Accessibility:** keyboard navigation in the test (A–D keys to select, arrows to move, M to mark), visible focus states, sufficient contrast
- **Brand:** Trust Navy `#13315C`, Tick Amber `#F2A93B`, Ink `#0E1A2B`, Paper `#F7F8FA`; font Plus Jakarta Sans; hand-drawn tick logo
- **Legal:** "Not affiliated with IBA Karachi" in the footer and on the registration page; original questions only

---

## 15. Build phases

**Phase 1 (launch):** registration + payment approval + emails, login gating, question bank + editor + bulk upload, mock exams, test engine, result screen, review, flags, feedback, PDF export, basic admin stats, cut-offs + predictor.

**Phase 2:** topicals with instant feedback, speed drills, progress charts, re-scoring, announcements, referral analytics.

**Phase 3 (later):** interview prep module, leaderboards, reviewer role, access-expiry reminders.

---

## 16. Decisions

| Topic | Decision |
| --- | --- |
| Access period | 6 months from approval |
| Refunds | Not applicable (shown on landing, registration and terms) |
| Retakes | Unlimited, with a comparison report against previous attempts |
| Devices | 2 at a time; a third login signs out the oldest |
| Test format | IBA pattern: 45 Maths + 45 English, 4 marks each (360), no negative marking, 2 h 45 min shared timer. Kept as settings in case IBA changes it |
