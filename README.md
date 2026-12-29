# FaresBadri

Responsive Arabic/English portfolio with service estimates, project enquiries,
selected work, a booking calendar, and a private `/admin` dashboard. The admin
system uses Cloudflare Pages Functions, D1, and Cloudflare Access. The existing
GitHub Pages site remains the public fallback until Cloudflare is provisioned
and deployed.

## What the admin system does

- Saves a booking and creates its notification only after the visitor agrees
  to store their details.
- Provides an owner dashboard for bookings, a monthly calendar, customer
  contacts, notification status, services, projects, and an activity log.
- Lets the owner prepare a WhatsApp message, send it manually, and then mark
  it sent. The site cannot verify that WhatsApp actually delivered a message.
- Publishes service and project changes from D1 to the public portfolio.
- Prevents two bookings from being confirmed for the same date and time.

Deleting a contact also deletes their bookings and related notifications.
Request details are personal data; configure account access carefully, retain
only what is needed, and delete records that are no longer required.

## Cloudflare setup

1. In Cloudflare, create or confirm the Pages project named `faresbadri` and
   create a D1 database named `faresbadri-admin`. Copy its database UUID.
2. In GitHub repository **Settings → Secrets and variables → Actions**, add
   `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, and
   `CLOUDFLARE_D1_DATABASE_ID`. The token should be limited to this account and
   have Cloudflare Pages Edit and D1 Edit permissions. The deployment workflow
   applies the SQL migrations and deploys the site when all three secrets are
   present; it can also be started from **Actions → Deploy portfolio and admin
   to Cloudflare Pages → Run workflow**.
3. In the Pages project settings, bind the D1 database to the Functions
   variable named `DB` for production and preview. Add these Functions
   variables/secrets:
   - `ACCESS_TEAM_DOMAIN`: the Cloudflare Access team domain, without `https://`.
   - `ACCESS_AUD`: the audience tag for the `/api/admin/*` Access application.
   - `ADMIN_EMAIL`: the exact owner email allowed into the dashboard.
4. In Cloudflare Zero Trust, create self-hosted Access applications for
   `/admin*` and `/api/admin/*`. Apply an allow policy for the owner email only.
   Keep `/api/bookings` public so visitors can submit consented requests.
5. After deployment, open `https://faresbadri.pages.dev/admin/` (or your
   configured custom domain with `/admin/`). GitHub Pages does not run the D1
   API or protect the admin dashboard; use the Cloudflare Pages domain for the
   working admin system.

The Cloudflare workflow skips deployment with a notice if the required GitHub
secrets have not been added. Until Cloudflare setup and Access policies are
complete, the current GitHub Pages site continues to work without saving
visitor booking data.

## Security notes

The admin API verifies Cloudflare Access JWTs through Cloudflare's identity
endpoint and checks the authorized owner email. Mutations are same-origin,
validated, parameterized D1 queries; responses are non-cacheable. Public
booking data is stored only after explicit consent. Configure a Cloudflare rate
limit for `POST /api/bookings` before accepting public traffic at scale.

No site can be guaranteed unhackable. Protect Cloudflare and GitHub accounts
with unique credentials and multi-factor authentication. `_headers` provides
response-header policy on Cloudflare Pages; GitHub Pages ignores that file.
