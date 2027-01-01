# Fares Badri — Personal Platform

A bilingual Arabic/English portfolio and personal-business platform for Fares Badri. The public website is hosted on GitHub Pages; private application data and authenticated operations use Supabase.

## Production destinations

- Public website: https://user-idx1.github.io/FaresBadri/
- Admin dashboard: https://user-idx1.github.io/FaresBadri/admin/
- Academy: https://user-idx1.github.io/FaresBadri/academy/
- Learning area: https://user-idx1.github.io/FaresBadri/learn/
- Community: https://user-idx1.github.io/FaresBadri/community/
- Community rooms: https://user-idx1.github.io/FaresBadri/rooms/

## Architecture

### Frontend and hosting
- Static HTML, CSS, and JavaScript pages deployed by GitHub Actions to GitHub Pages.
- Public routes are kept as separate folders so existing links remain stable.
- The deployment workflow validates JavaScript syntax and checks required public entry points before publishing.
- No Cloudflare Pages or D1 runtime is required by the current GitHub Pages deployment.

### Supabase backend
The connected Supabase project is configured in `supabase/config.toml`. Active Edge Functions include:
- `site-api`: public catalog and article reads, booking requests, authenticated admin operations, student and community APIs.
- `site-control`: analytics, testimonials, newsletter, settings, and team invitation/role administration.
- `paypal-checkout`: payment checkout workflow.

The browser uses a Supabase publishable key. Private service-role and payment-provider credentials must remain in Supabase server-side secrets and must never be committed to this repository or embedded in browser JavaScript.

### Authentication and permissions
- Admin sessions are managed by Supabase Auth.
- Admin entry checks the current team role and invitation acceptance.
- The backend must enforce permissions independently of UI visibility.
- Supported team roles include owner/founder, admin, editor, and viewer.
- The primary owner account must remain protected from accidental removal or demotion.
- Configure provider redirect URLs in Supabase Auth and keep the production GitHub Pages origin allow-listed.

### Database
- Database schema changes are tracked under `supabase/migrations/`.
- Existing tables include portfolio content, bookings, customer records, audit/activity data, team roles, academy, community, payment transactions, and related platform modules.
- Row Level Security is enabled on the current public tables. Keep it enabled and verify policies whenever schema or access behavior changes.
- Never run destructive migrations against production without an explicit backup and review.

## Deployment

The `.github/workflows/pages.yml` workflow deploys the static website when changes reach `main`, or when manually dispatched from GitHub Actions.

It performs:
1. JavaScript syntax checks.
2. Required public-route checks.
3. Packaging of all existing public page folders and shared assets.
4. GitHub Pages artifact upload and deployment.

Changes should be developed on a separate branch and reviewed before merging to `main`. A successful static deployment does not prove that every authenticated backend feature works; verify the relevant Supabase function, database permissions, and user journey separately.

## Development and safety rules

1. Preserve existing routes, working features, database tables, migrations, and Edge Functions unless a reviewed change specifically requires otherwise.
2. Prefer additive, small changes with a clear rollback path.
3. Inspect the current deployed function and schema before changing backend behavior.
4. Validate all inputs server-side and enforce role checks on every protected endpoint.
5. Do not expose personal customer data in public pages, analytics, logs, or client bundles.
6. Do not claim a payment, email, WhatsApp message, or booking is completed unless the provider/backend confirms the relevant state.
7. Test Arabic RTL, English LTR, mobile Android layouts, keyboard access, reduced-motion behavior, and desktop layouts.
8. Keep public pages usable if an admin-only service is unavailable.

## Current implementation roadmap

See [docs/FARES-BADRI-2027-IMPLEMENTATION-PLAN.md](docs/FARES-BADRI-2027-IMPLEMENTATION-PLAN.md) for the staged 2027 plan and acceptance gates.
