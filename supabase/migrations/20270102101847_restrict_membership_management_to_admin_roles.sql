drop policy if exists membership_plans_public_read on public.membership_plans;
drop policy if exists membership_plans_authenticated_read on public.membership_plans;
create policy membership_plans_public_read on public.membership_plans
  for select to anon using (is_active = true);
create policy membership_plans_authenticated_read on public.membership_plans
  for select to authenticated
  using (is_active = true or (select private.current_team_role()) in ('owner','founder','admin'));
drop policy if exists membership_plans_admin_manage on public.membership_plans;
create policy membership_plans_admin_manage on public.membership_plans
  for all to authenticated
  using ((select private.current_team_role()) in ('owner','founder','admin'))
  with check ((select private.current_team_role()) in ('owner','founder','admin'));
drop policy if exists membership_subscriptions_owner_read on public.membership_subscriptions;
create policy membership_subscriptions_owner_read on public.membership_subscriptions
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.current_team_role()) in ('owner','founder','admin'));
drop policy if exists membership_trial_claims_owner_read on public.membership_trial_claims;
create policy membership_trial_claims_owner_read on public.membership_trial_claims
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.current_team_role()) in ('owner','founder','admin'));
