# Fares Badri 2027 — Safe Evolution Plan

## Product direction

Build Fares Badri into one bilingual personal-business platform:
- Public portfolio and landing page remain the first experience.
- A secure owner/team Admin Control Center is the first implementation priority.
- Services, projects, bookings, customer records, articles, testimonials, media, analytics, team roles, academy/community/payments are added as connected modules.
- Visual direction: premium black / white / silver, restrained cinematic 3D depth, polished motion, excellent mobile performance.
- Arabic and English remain first-class, with correct RTL/LTR behavior.

## Non-negotiable preservation rules

1. Do not delete, rename, or replace existing working pages, assets, database tables, migrations, functions, or routes as part of a redesign.
2. Work additively and in small reviewable commits. Keep the current public landing page and existing admin entry point working.
3. Before modifying any existing file, inspect its current contents and dependencies, record its current SHA, and verify the new behavior against the old behavior.
4. Do not expose service-role keys, OAuth client secrets, database credentials, or private tokens in browser code or GitHub Pages.
5. Do not claim a feature is live until its backend, permissions, UI, deployment, and end-to-end test are verified.
6. Do not silently switch hosting providers or authentication providers. Confirm the live deployment architecture before changing it.

## Repository baseline found

Repository: `User-iDx1/FaresBadri`
Default branch: `main`
Existing public entry: `index.html`
Existing admin entry: `admin/index.html`
Existing browser modules include `assets/site.js`, `assets/admin.js`, `assets/admin-platform.js`, `assets/admin-team.js`, and additional admin modules.
The admin UI currently calls Supabase Edge Function endpoints:
- `/functions/v1/site-api/admin/*`
- `/functions/v1/site-control/*`

The repository also contains `supabase/config.toml` for project `cctfavuavrbhgmlgtahg`. The README still documents a Cloudflare Pages + D1 + Cloudflare Access route, which conflicts with the current Supabase browser code and must be reconciled against the actual deployed configuration before changing authentication or hosting. GitHub Pages alone cannot execute server-side APIs or securely protect an admin dashboard.

## Phase 0 — Baseline and safety gate

- Record current `main` commit and deployment settings.
- Inventory all root, assets, admin, Supabase functions, migrations, and GitHub Actions files.
- Confirm which Supabase Edge Functions and database migrations are deployed, not merely present in the repository.
- Run existing checks where available; add repeatable checks without changing production behavior.
- Smoke-test public home, language toggle, navigation, service/project rendering, booking form, support form, login redirect, admin access denial, and mobile layout.
- Establish a rollback point and keep all changes on a separate branch until reviewed.

Exit gate: a written inventory, working baseline, and known-failure list.

## Phase 1 — Admin Control Center (top priority)

### Dashboard overview
- Accurate live counts for bookings, customers, upcoming appointments, pending notifications, projects, services, and content.
- Recent activity, upcoming appointments, actionable empty states, and clear loading/error states.
- Date range and refresh behavior with no misleading placeholder metrics.

### Navigation and workspace
- Responsive sidebar and mobile navigation.
- Consistent page titles, breadcrumbs/context, keyboard focus, accessible dialogs, and Arabic/English labels.
- Search, filters, pagination, and safe empty states for larger datasets.

### Operations
- Bookings: inspect, confirm, reschedule, complete, cancel, and audit changes.
- Customers: view consented contact data and related booking history; enforce retention and safe deletion.
- Notifications: prepare WhatsApp text and manually mark sent only after the operator confirms; never claim delivery was verified.
- Projects/services/articles: create, edit, preview, publish/unpublish, and confirm public-site synchronization.
- Activity: append-only audit events for sensitive changes, actor, timestamp, and entity.
- Team: invitation flow and role enforcement for Founder, Admin, Editor, and View/Viewer.

### Role matrix
- Founder: owner-level control, team and security settings.
- Admin: operational administration, with owner protections preserved.
- Editor: content editing only.
- View/Viewer: read-only access.
- Enforce permissions on the server for every endpoint; hiding buttons in the browser is not authorization.
- Protect the primary owner identity and prevent self-demotion/removal where appropriate.

Exit gate: all visible admin actions map to real backend operations, server-side authorization is verified, and unauthorized users cannot read or mutate protected data.

## Phase 2 — Security and reliability

- Audit every Edge Function for authentication, role checks, schema validation, ownership checks, and safe error responses.
- Enable/verify Supabase Row Level Security on every exposed table; use least-privilege policies.
- Validate all inputs server-side; parameterize SQL; enforce booking conflict rules transactionally.
- Add rate limits and abuse controls to public booking/support endpoints.
- Keep private data out of public queries, logs, analytics, and client bundles.
- Review CORS, CSP, security headers, cache controls, redirect URLs, and session lifecycle.
- Add audit logging for team/role changes, publishing, deletions, and booking status changes.
- Define backup, retention, export, and deletion procedures.
- Rotate any credential that was ever committed or shared publicly; publishable Supabase keys are not service-role secrets, but still rely on correct RLS.

Exit gate: documented threat review and tested access-control matrix, with no privileged secrets in client code.

## Phase 3 — Premium visual system

- Preserve the current content and information architecture while refining presentation.
- Establish reusable tokens for black, white, graphite, silver, borders, typography, spacing, and restrained highlight color.
- Add a subtle 3D hero environment and depth effects only where they improve clarity.
- Use lightweight CSS/WebGL effects, lazy loading, responsive quality levels, and reduced-motion fallback.
- Upgrade dashboard cards, tables, charts, dialogs, forms, skeletons, and toasts as a coherent system.
- Keep touch targets large and layouts usable on Android-sized screens.
- Test contrast, focus states, keyboard navigation, RTL alignment, and low-end device performance.

Exit gate: visual QA on mobile and desktop; no core content hidden behind animation.

## Phase 4 — Public site and CMS integration

- Keep existing portfolio sections and URLs.
- Make admin-managed projects, services, and articles publish reliably to the public site.
- Add content preview and draft/published states.
- Improve SEO metadata, social previews, sitemap/robots, and canonical URLs after verifying the real production domain.
- Keep the public site usable if the admin API is temporarily unavailable.

## Phase 5 — Business and member modules

Deliver in separate releases after the admin/security foundation:
1. Leads and customer portal.
2. Booking and project request workflow.
3. Academy: courses, lessons, progress, access control.
4. Community: member profiles, moderation, announcements, private areas.
5. Payments: only after a verified payment provider, server-side webhook validation, refunds/receipts, and clear legal/business requirements.
6. AI assistant: only with a defined use case, protected server-side provider credentials, usage limits, and transparent costs.

Do not display nonfunctional buttons or represent mock data as live data.

## Phase 6 — Quality and release process

For each feature:
- Unit-test validation and permission helpers.
- Integration-test the relevant Edge Function and database policies.
- End-to-end test the public/admin user journey.
- Test Arabic/English and RTL/LTR.
- Test Android mobile, tablet, and desktop widths.
- Run accessibility and performance checks.
- Verify deployment result and inspect runtime errors.
- Document changed files, database migrations, environment variables, and rollback steps.

Release only when the feature passes its acceptance criteria. Keep changes additive and deploy in small batches.

## Immediate next implementation sequence

1. Finish the repository and deployed-backend inventory.
2. Reconcile the README hosting/auth instructions with the actual Supabase deployment.
3. Trace Admin UI actions to their Edge Function handlers and database schema.
4. Fix the highest-impact admin correctness/security gaps first.
5. Add automated smoke checks and a safe deployment workflow.
6. Upgrade admin UI visuals without replacing its existing data operations.
7. Continue into CMS and member/business modules in staged releases.

## Open verification items

- Actual GitHub Pages deployment status and any active alternate host.
- Whether `site-api` and `site-control` are deployed and which source version is live.
- Existing database tables, RLS policies, triggers, and migration history.
- Current OAuth providers, redirect URLs, allowed owner email, and team invitation mail configuration.
- Whether all dashboard modules currently shown in the UI have corresponding deployed endpoints.
