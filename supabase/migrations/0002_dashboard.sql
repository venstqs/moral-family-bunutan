-- The organizer's dashboard: one entry per person, keyed by member id.
--
-- Who gives to whom comes only when p_names is true. That includes whether someone
-- has been picked yet: seen next to a fresh pull, it would give the pair away.

create function public.bunutan_dashboard(p_names boolean) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_object_agg(m.id, jsonb_build_object(
    'pulledAt', d.drawn_at,
    'ticket', d.ticket,
    'hasWishlist', m.wishlist <> '',
    'givesTo', case when p_names then d.receiver_id end
  )), '{}')
  from public.bunutan_members m
  left join public.bunutan_draws d on d.giver_id = m.id;
$$;

revoke all on function public.bunutan_dashboard(boolean) from public, anon, authenticated;
grant execute on function public.bunutan_dashboard(boolean) to service_role;
