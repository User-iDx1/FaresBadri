-- Reconcile the already-applied production policy migration with the local CLI history.
-- Preserve authenticated users' ability to read their own transactions while allowing
-- the private admin predicate to authorize privileged team members.
drop policy if exists payment_transactions_owner_read on public.payment_transactions;
create policy payment_transactions_owner_read
on public.payment_transactions
for select
to authenticated
using (
  user_id = (select auth.uid())
  or (select private.is_admin())
);
