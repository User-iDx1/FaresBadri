# ARABESQUE ERP 2027 — deployment notes

This workspace is embedded at /arabesque/ in the Fares Badri site. Its business data must remain isolated from the site's other products.

## Current state
- Premium responsive ERP interface, Arabic-first.
- HR employee records, attendance, leave requests, payroll drafts, employee advances, notifications and audit views.
- Operational modules for inventory, production, sales, procurement, quality and finance.
- Confirmation prompts for sensitive actions.
- Optional Supabase Auth, database reads/writes and Realtime subscription when a dedicated project is configured.
- Without a configured backend, records are local in page memory only. Do not enter real employee or payroll data in this mode.

## Dedicated database required
Create a separate Supabase project named ARABESQUE. Do not apply the migration to the existing EmoryVix project. Apply supabase/arabesque/20270102000000_arabesque_erp_core.sql to the dedicated project's SQL editor after reviewing it.

The first owner role must be assigned by a trusted project administrator using the new Auth user's UUID:

    insert into public.arabesque_user_roles (user_id, role)
    values ('AUTH-USER-UUID', 'owner');

Never allow users to self-assign roles. Create additional roles only through a trusted admin workflow.

## Frontend connection
1. In GitHub repository Settings → Secrets and variables → Actions, add ARABESQUE_SUPABASE_URL and ARABESQUE_SUPABASE_PUBLISHABLE_KEY.
2. The Pages workflow injects config.js at deploy time. config.js is gitignored and must never be committed.
3. Use only the dedicated project's publishable key. Never add a service-role/secret key to GitHub Actions variables or browser code.
4. Configure Supabase Auth redirect URLs for the exact GitHub Pages origin and /FaresBadri/arabesque/ path as required by the chosen auth flow.
5. Enable Realtime for the public tables prefixed arabesque_.

## Security and production checklist
- RLS is enabled on all ERP tables. The role helper uses database role records, not editable user metadata.
- Browser code must use only a publishable key. Never expose service-role keys.
- TLS protects data in transit. Supabase-managed encryption at rest applies at the project/storage layer; highly sensitive employee identifiers or documents may require application-level field encryption and a key-management design before collection.
- Payroll and advance approval/payment should be finalized through audited server-side transactional functions before real money is moved. The current UI flow is a workflow shell, not a bank/payment integration.
- Configure backups, MFA for privileged users, short session lifetimes, and test every role with separate accounts.
- Review RLS policies and database advisors before production use.