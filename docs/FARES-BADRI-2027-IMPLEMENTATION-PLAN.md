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

The repository contains `supabase/config.toml` for the active Supabase project `cctfavuavrbhgmlgtahg`. The verified production architecture is GitHub Pages for static frontend delivery plus Supabase Auth, Postgres/RLS, and three active Edge Functions (`site-api`, `site-control`, and `paypal-checkout`). GitHub Pages does not execute server-side APIs; authenticated operations are handled by Supabase. The README has been corrected to describe this architecture.

## Phase 0 — Baseline and safety gate

Verified on 2027-01-01:
- Supabase project is active and healthy in `eu-central-1`.
- 39 public tables are present and all 39 report RLS enabled.
- 20 database migrations are recorded.
- Three Edge Functions are active: `site-api` (version 23), `site-control` (version 5), and `paypal-checkout` (version 3).
- GitHub Pages is the active static deployment workflow; recent main-branch deployment runs completed successfully.
- The existing deployment workflow omitted several existing public route folders and did not syntax-check `assets/site.js`.
- A missing closing brace in the public project list caused the earlier platform validation workflow to fail at `assets/site.js:84`.

First safe implementation batch:
- Fixed the missing brace without changing project content.
- Updated the Pages workflow to validate public/admin scripts and package all existing public routes and shared assets.
- Updated the README to remove obsolete Cloudflare Pages/D1 setup instructions.
- Added a matching pull-request validation check for the same script set and public routes.
- Kept all changes on a separate branch and opened draft PR #22; the initial validation run passed.

Outstanding baseline/security findings:
- Supabase security checks report leaked-password protection disabled.
- Four `SECURITY DEFINER` functions are flagged for authenticated execution. Their current definitions were inspected: the team-role helpers and invitation acceptance are scoped to the signed-in user, while the portal-member helper checks admin authorization. Review function grants and execution paths before changing them.
- Supabase also reports performance warnings for repeated auth-function evaluation in RLS policies and multiple permissive policies. These are optimization/audit items, not evidence of a confirmed data breach.
- A role-scope review found that the admin payments endpoint and the `payment_transactions_owner_read` RLS policy currently rely on `is_site_admin()`, which returns true for any active team role. A server-side role check was added to the branch's `site-api` source, and the payments navigation is limited to owner/founder/admin. The production RLS policy still needs a reviewed migration to use the narrower `private.is_admin()` predicate; until that migration is applied and verified, do not invite Editor or Viewer accounts that should not see payment records.

Remaining Phase 0 work:
- Smoke-test public home, language toggle, navigation, service/project rendering, booking form, support form, login redirect, admin access denial, and mobile layout.
- Verify the deployed payment flow and team invitation email delivery without creating test payments or sending unsolicited invitations.
- Keep all changes on the separate review branch until validation and review are complete.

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

1. Complete browser-level smoke tests for public and admin journeys.
2. Review Supabase security warnings and verify the role matrix against every Edge Function route.
3. Verify that every admin module shown in the UI has a matching deployed endpoint and appropriate server-side role enforcement.
4. Confirm the payment provider configuration and webhook verification without creating real charges.
5. Improve Admin Control Center usability and premium visual design in additive UI-only batches.
6. Add test coverage for CMS publishing, team invitations, and public content synchronization.
7. Continue into the member/business modules in staged releases.

## Open verification items

- Browser-level verification of login, team invitation acceptance, dashboard data loading, and mobile navigation.
- Whether the deployed OAuth provider and redirect allow-list match the current GitHub Pages origin.
- Payment provider sandbox configuration and webhook behavior.
- Supabase password breach protection setting and review of flagged function grants.
- Whether the existing dashboard modules are fully wired to deployed endpoints with the intended Founder/Admin/Editor/Viewer restrictions.


## Follow-up audit — 2027-01-01

- Confirmed that the current `assets/admin-team.js` calls `site-control/team` for listing, inviting, updating, and removing team members, but the current `supabase/functions/site-control/index.ts` has no `team` route. The team screen therefore cannot be considered operational; implement and test the endpoint before relying on invitations or role changes.
- Added server-side role enforcement to the existing `site-control` routes: Owner/Founder/Admin retain full control; Editor is limited to testimonial management; Viewer is limited to analytics and testimonial reads. UI hiding remains a usability measure only.
- The team endpoint remains a release blocker. It must validate Owner/Founder authority server-side, protect the primary owner, constrain allowed roles/status transitions, and use a trusted server-side invitation mechanism. Do not simulate successful invitations or store privileged keys in browser code.
- Production database RLS still requires a separately reviewed migration; this branch has not changed production policies or deployed Edge Functions.


## Team management implementation — 2027-01-01

- Implemented the missing `site-control/team` endpoint on the working branch using a server-side Supabase Auth admin client and the existing `team_members` table.
- Team list, invitation, role/status update, and removal operations are restricted to Owner/Founder; Founder cannot assign or modify Founder/Owner roles. The primary owner is protected from update/removal, and a user cannot remove their own membership.
- Invitations use Supabase Auth `inviteUserByEmail` with a redirect to the existing GitHub Pages admin route. The existing admin bootstrap calls `accept_team_invitation` after sign-in, which activates a pending membership.
- The endpoint requires the Edge Function server environment to provide `SUPABASE_SERVICE_ROLE_KEY`. The secret is only read server-side and must never be placed in browser assets. If the key is unavailable, the endpoint fails closed with HTTP 503.
- This is code-only work on the draft branch. It has not been deployed to Supabase, and invitation delivery, redirect allow-list configuration, and end-to-end role tests remain pending. The existing production RLS policy gap for payment records also remains a separate release blocker.

- Verification completed: GitHub Actions run `53130218980` passed JavaScript syntax checks, `deno check` for `supabase/functions/site-control/index.ts`, and required platform-file checks. This validates static code only; it does not verify live invitation email delivery or deployed runtime behavior.
