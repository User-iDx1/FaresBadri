# Fares Badri — Google and PayPal setup

## Google sign-in
1. Open Google Cloud Console → Google Auth Platform → Clients.
2. Create an OAuth client ID of type **Web application**.
3. Add this Authorized JavaScript origin:
   `https://user-idx1.github.io`
4. Add this Authorized redirect URI:
   `https://cctfavuavrbhgmlgtahg.supabase.co/auth/v1/callback`
5. Copy the client ID and client secret into Supabase Dashboard → Authentication → Sign In / Providers → Google, then enable Google.
6. Keep the existing Supabase Site URL and the allowed redirect URL for `https://user-idx1.github.io/FaresBadri/admin/`.

## PayPal sandbox
1. Use a PayPal account registered in Jordan with the ability to receive commercial payments. PayPal's seller eligibility table lists Jordan for Business sellers using PayPal Checkout; casual/personal sellers are not eligible for this integration.
2. Open PayPal Developer Dashboard → Apps & Credentials → Sandbox → Create App.
3. Copy the Sandbox Client ID and Secret.
4. In Supabase Dashboard → Project Settings → Edge Functions → Secrets, add:
   - `PAYPAL_CLIENT_ID` = sandbox client ID
   - `PAYPAL_CLIENT_SECRET` = sandbox secret
   - `PAYPAL_ENV` = `sandbox`
5. Test using PayPal Sandbox buyer and seller accounts. Do not use live credentials for tests.

## PayPal live
After sandbox tests succeed, create/use a Live app and replace the two PayPal credentials in Supabase Secrets. Set `PAYPAL_ENV` to `live`. Confirm your Jordanian PayPal account is verified and can receive commercial payments before enabling real checkout.

## Pricing
Course prices remain in JOD. Checkout currently converts the course price using the configured JOD/USD peg (1 USD = 0.709 JOD) and charges USD. The checkout stores both original JOD price and USD amount. This is a conversion estimate; PayPal may apply its own account conversion or receiving fees.

## Current scope
- PayPal one-time course checkout: server-side order creation and capture verification, then automatic course entitlement.
- Admin payments list in the admin dashboard.
- Recurring subscriptions are not enabled yet. They require PayPal Billing Plans, subscription lifecycle webhooks, and a configured PayPal plan ID per subscription course.
- PayPal credentials must never be placed in GitHub or browser JavaScript.
