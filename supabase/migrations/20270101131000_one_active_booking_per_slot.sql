-- Reserve a slot while a booking request is new or confirmed.
-- Cancelled and completed requests no longer block future availability.
drop index if exists public.one_confirmed_booking_per_slot;
create unique index one_active_booking_per_slot
on public.bookings (booking_date, booking_time)
where status in ('new','confirmed');
