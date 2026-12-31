-- Correct email syntax validation using a literal dot character class.
alter table public.newsletter_subscribers drop constraint if exists newsletter_subscribers_email_check;
alter table public.newsletter_subscribers add constraint newsletter_subscribers_email_check check (email = lower(email) and email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$');
