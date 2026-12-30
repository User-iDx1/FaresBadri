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
4. Configure Google sign-in in **Cloudflare Zero Trust → Settings →
   Authentication → Login methods**:
   - In Google Cloud Console, create an OAuth client ID for a web application
     and configure the OAuth consent screen. Add the owner's Google account as
     a test user if the consent screen is still in testing.
   - In Cloudflare, add Google as a login method. Use the exact redirect URI
     shown by Cloudflare when configuring the Google OAuth client, then enter
     the Google client ID and client secret in Cloudflare's Google provider
     settings. Do not put either value in this repository, site code, or a
     public GitHub Actions variable.
   - In Cloudflare Zero Trust, create self-hosted Access applications for
     `/admin*` and `/api/admin/*`. Set Google as the login method and apply an
     allow policy for the single owner email. Do not create a public signup or
     an allow-all policy. Keep `/api/bookings` public so visitors can submit
     consented requests.
5. After deployment, open `https://faresbadri.pages.dev/admin/` (or your
   configured custom domain with `/admin/`). GitHub Pages does not run the D1
   API or protect the admin dashboard; use the Cloudflare Pages domain for the
   working admin system.

There is no separate dashboard username/password or public registration.
Google authenticates the account through Cloudflare Access; the Access
application policy and `ADMIN_EMAIL` restrict dashboard use to the owner.
Cloudflare Access issues the identity token verified by the API, so the app
does not need a separate Google API key or a password stored in D1. Treat the
OAuth client secret, Cloudflare API token, and database credentials as secrets;
rotate them in their provider settings if exposed.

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
