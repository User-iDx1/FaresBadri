# Fares Badri Creator Platform — Foundation Plan

## Product decisions (approved)
- Course sales: one-time purchases and recurring subscriptions.
- Languages: Arabic and English, with per-course and per-lesson localized content.
- Community: first-party integrated community, not an external Discord dependency.
- Deployment: existing GitHub Pages project and existing Supabase project. Preserve the current portfolio, authentication, team roles, articles, analytics, bookings, and admin dashboard.

## Product areas

### Public experience
- Academy catalog with search, category filters, course previews, pricing, language and instructor details.
- Course detail pages with curriculum, outcomes, prerequisites, preview lessons, FAQs and clear purchase/subscription calls to action.
- Public creator/community landing page, announcements and events.
- Account area for profile, purchases, active subscriptions, learning progress, certificates and community access.

### Learning
- Courses → sections → lessons, with draft/published/archived states.
- Lesson formats: hosted video, external video provider, text, downloadable resource, quiz and assignment.
- Enrollment and entitlement checks on every protected lesson/resource request.
- Progress tracking, resume learning, quizzes, assignment submissions, instructor feedback and completion certificates.
- Do not store paid video files in a public GitHub Pages path or public Storage bucket. Use private storage and short-lived signed URLs or a video platform with access controls.

### Commerce
- Products: one-time course access and recurring membership plans.
- Orders, payment attempts, provider references, refunds, subscription lifecycle and entitlement ledger.
- Payment provider integration must be selected and configured before accepting real money. Never treat a client-side success redirect as proof of payment; verify signed provider webhooks server-side.
- Currency, tax, refund and invoice rules are configurable; no payment gateway or pricing is assumed in this foundation.

### Integrated community
- Spaces, channels, threads/posts, replies, reactions, memberships and moderation reports.
- Direct messages and real-time presence are a later milestone, after channel authorization and abuse controls are proven.
- Course cohorts can have private channels gated by active enrollment or membership entitlement.
- Voice/video rooms are not in the initial release; they require a separate real-time provider and operational safeguards.

### Administration
- Central dashboard sections: Academy, courses, sections, lessons, students, enrollments, orders, subscriptions, coupons, community, moderation, instructors, reports, team, audit log, security and settings.
- Roles: owner, founder, admin, finance, instructor, editor, moderator, support and viewer.
- Existing owner/founder/admin/editor/viewer roles must remain compatible. New permissions should be additive and least-privilege; finance must not automatically gain team or security administration.

## Data model proposal
- courses, course_sections, course_lessons, lesson_resources
- course_entitlements, enrollments, lesson_progress, quiz_attempts, assignment_submissions, certificates
- products, orders, order_items, payment_events, subscriptions, coupons
- community_spaces, community_channels, community_memberships, community_posts, community_replies, community_reactions, moderation_reports
- audit_log and narrowly scoped role/permission mappings

All exposed tables require RLS. Course content visibility must be based on publication state plus an authoritative server-side entitlement check. Never authorize from user-editable metadata or a browser-supplied price/role. Service-role credentials remain server-side only.

## Security and operational requirements
- Keep the current Supabase Auth flow and team invitation system intact.
- Enforce authorization in Edge Functions and RLS, not by hiding buttons in the UI.
- Validate request schemas, ownership, status transitions, limits and content lengths on the server.
- Rate-limit authentication-sensitive, purchase, messaging and upload operations.
- Add idempotency to payment/webhook processing and audit all privileged actions.
- Private storage buckets, short-lived signed downloads, file type/size validation and malware scanning where available.
- Add backup/restore runbooks, monitoring and alerting before public commerce launch.
- Enable leaked-password protection in Supabase Auth settings before password-based login is offered. Review the existing SECURITY DEFINER warnings carefully; do not blindly revoke functions required by the current team/auth flow.
- No platform can be guaranteed 100% secure. Security must be continuously tested.

## Delivery sequence

1. **Foundation (this branch):** preserve current production, establish product spec, permission matrix, migration conventions and validation checks.
2. **Academy MVP:** bilingual course catalog, course details, admin course/section/lesson CRUD, draft/publish workflow and private lesson authorization.
3. **Learning workspace:** enrollments, lesson progress, resources, quizzes and certificates.
4. **Commerce:** provider selection, verified webhook flow, orders, one-time access and subscriptions.
5. **Community MVP:** spaces, channels, posts, replies, reactions, membership gating and moderation.
6. **Operations:** student management, finance views, audit log, analytics, backups and security review.
7. **Launch hardening:** mobile accessibility, performance, abuse testing, payment test-mode verification and production checklist.

## Acceptance criteria
- Existing website and admin login remain functional.
- Unauthorized users cannot read paid lessons/resources by changing IDs or calling APIs directly.
- A course purchase is not granted until a verified server-side payment event succeeds.
- Subscription expiry/refund/revocation removes the corresponding entitlement.
- Each community channel enforces its own membership policy server-side.
- Arabic and English content can coexist without duplicating course records.
- Every privileged mutation is attributed to an authenticated actor and written to an audit trail.
- Automated syntax and security checks pass before merging to main.
