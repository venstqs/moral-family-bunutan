-- The organizer can read the wishlists too. The family page says so where people write them.
-- Replacing the function keeps its permissions: only the server can run it.

create or replace function public.bunutan_dashboard(p_names boolean) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_object_agg(m.id, jsonb_build_object(
    'pulledAt', d.drawn_at,
    'ticket', d.ticket,
    'hasWishlist', m.wishlist <> '',
    'wishlist', m.wishlist,
    'givesTo', case when p_names then d.receiver_id end
  )), '{}')
  from public.bunutan_members m
  left join public.bunutan_draws d on d.giver_id = m.id;
$$;
