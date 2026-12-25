-- Moral Family Bunutan
--
-- Everything the site does to the data goes through the functions below, so the
-- rules of the draw live in one place. The tables have row level security on and
-- no policies: only the server, using the service role key, can reach them.
--
-- Errors meant for people are raised as 'bunutan:<code>'; lib/errors.ts has the wording.

create table public.bunutan_event (
  id int primary key default 1 check (id = 1),
  title text not null default 'Moral Family Bunutan',
  event_date date,
  event_time text not null default '',
  place text not null default '',
  budget text not null default '',
  note text not null default '',
  is_open boolean not null default false
);
insert into public.bunutan_event default values;

create table public.bunutan_clusters (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 60),
  -- Keeps lists in the order they were typed.
  position bigint generated always as identity
);
create unique index bunutan_clusters_name on public.bunutan_clusters (lower(name));

create table public.bunutan_members (
  id uuid primary key default gen_random_uuid(),
  cluster_id uuid not null references public.bunutan_clusters on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  pin_hash text,
  wishlist text not null default '' check (length(wishlist) <= 500),
  -- Keeps lists in the order they were typed.
  position bigint generated always as identity
);
create unique index bunutan_members_name on public.bunutan_members (cluster_id, lower(name));

create table public.bunutan_draws (
  giver_id uuid primary key references public.bunutan_members on delete restrict,
  receiver_id uuid not null unique references public.bunutan_members on delete restrict,
  ticket int not null unique check (ticket > 0),
  drawn_at timestamptz not null default now(),
  check (giver_id <> receiver_id)
);

create table public.bunutan_attempts (
  key text primary key,
  tries int not null,
  window_ends timestamptz not null
);

alter table public.bunutan_event enable row level security;
alter table public.bunutan_clusters enable row level security;
alter table public.bunutan_members enable row level security;
alter table public.bunutan_draws enable row level security;
alter table public.bunutan_attempts enable row level security;

-- ---------------------------------------------------------------------------
-- Rules
-- ---------------------------------------------------------------------------

-- Every write that affects the draw takes this row lock first, so two people
-- pulling in the same instant are handled one after the other.
create function public.bunutan_lock() returns public.bunutan_event
language sql set search_path = '' as $$
  select * from public.bunutan_event where id = 1 for update;
$$;

-- Can everyone who has yet to pull still get a name from another cluster?
-- With N people left to pull (and so N names left), that holds exactly when, for
-- every cluster, its people left to pull + its names left <= N.
create function public.bunutan_is_feasible() returns boolean
language sql stable set search_path = '' as $$
  with m as (
    select cluster_id,
      count(*) filter (where not exists (select 1 from public.bunutan_draws d where d.giver_id = x.id)) as g,
      count(*) filter (where not exists (select 1 from public.bunutan_draws d where d.receiver_id = x.id)) as r
    from public.bunutan_members x group by cluster_id
  )
  select coalesce(bool_and(g + r <= (select sum(g) from m)), true) from m;
$$;

-- Once the draw is open or under way, a roster change must keep it finishable.
create function public.bunutan_guard_roster() returns void
language plpgsql set search_path = '' as $$
begin
  if ((select is_open from public.bunutan_event where id = 1)
      or exists (select 1 from public.bunutan_draws))
     and not public.bunutan_is_feasible() then
    raise exception 'bunutan:would_break_draw';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Family
-- ---------------------------------------------------------------------------

-- Never says which name a ticket held or who holds which ticket.
create function public.bunutan_board() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'event', (select to_jsonb(e) - 'id' from public.bunutan_event e where id = 1),
    'tickets', (select coalesce(jsonb_agg(ticket order by ticket), '[]') from public.bunutan_draws),
    'feasible', public.bunutan_is_feasible(),
    'clusters', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id,
        'name', c.name,
        'members', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'id', m.id,
            'name', m.name,
            'hasPin', m.pin_hash is not null,
            'hasPulled', exists (select 1 from public.bunutan_draws d where d.giver_id = m.id)
          ) order by m.position), '[]')
          from public.bunutan_members m where m.cluster_id = c.id)
      ) order by c.position), '[]')
      from public.bunutan_clusters c)
  );
$$;

create function public.bunutan_pin_hash(p_member uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', id, 'pinHash', pin_hash)
  from public.bunutan_members where id = p_member;
$$;

create function public.bunutan_claim(p_member uuid, p_hash text) returns boolean
language plpgsql set search_path = '' as $$
begin
  update public.bunutan_members set pin_hash = p_hash where id = p_member and pin_hash is null;
  return found;
end $$;

create function public.bunutan_me(p_member uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', m.id, 'name', m.name, 'cluster', c.name, 'wishlist', m.wishlist,
    'bunot', (
      select jsonb_build_object('name', r.name, 'cluster', rc.name, 'wishlist', r.wishlist, 'ticket', d.ticket)
      from public.bunutan_draws d
      join public.bunutan_members r on r.id = d.receiver_id
      join public.bunutan_clusters rc on rc.id = r.cluster_id
      where d.giver_id = m.id)
  )
  from public.bunutan_members m join public.bunutan_clusters c on c.id = m.cluster_id
  where m.id = p_member;
$$;

create function public.bunutan_save_wishlist(p_member uuid, p_text text) returns boolean
language plpgsql set search_path = '' as $$
begin
  update public.bunutan_members set wishlist = left(trim(p_text), 500) where id = p_member;
  return found;
end $$;

create function public.bunutan_draw(p_giver uuid, p_ticket int) returns jsonb
language plpgsql set search_path = '' as $$
declare
  ev public.bunutan_event;
  giver public.bunutan_members;
  chosen uuid;
  total int;
begin
  ev := public.bunutan_lock();
  select * into giver from public.bunutan_members where id = p_giver;
  if giver.id is null then raise exception 'bunutan:no_member'; end if;
  -- Pulling twice is harmless: you get the name you already have.
  if exists (select 1 from public.bunutan_draws where giver_id = p_giver) then
    return public.bunutan_me(p_giver);
  end if;
  if not ev.is_open then raise exception 'bunutan:closed'; end if;
  select count(*) into total from public.bunutan_members;
  if p_ticket is null or p_ticket < 1 or p_ticket > total then
    raise exception 'bunutan:bad_ticket';
  end if;
  if exists (select 1 from public.bunutan_draws where ticket = p_ticket) then
    raise exception 'bunutan:ticket_taken';
  end if;

  -- A random untaken name from another cluster, leaving out any name that would
  -- strand someone who has yet to pull. gen_random_uuid() is cryptographically random.
  with left_over as (
    select c.id,
      (select count(*) from public.bunutan_members m where m.cluster_id = c.id
        and not exists (select 1 from public.bunutan_draws d where d.giver_id = m.id)) as g,
      (select count(*) from public.bunutan_members m where m.cluster_id = c.id
        and not exists (select 1 from public.bunutan_draws d where d.receiver_id = m.id)) as r
    from public.bunutan_clusters c
  ), n as (select sum(g) as total from left_over)
  select y.id into chosen
  from public.bunutan_members y
  where y.cluster_id <> giver.cluster_id
    and not exists (select 1 from public.bunutan_draws d where d.receiver_id = y.id)
    and not exists (
      select 1 from left_over l, n
      where (l.g - (l.id = giver.cluster_id)::int) + (l.r - (l.id = y.cluster_id)::int) > n.total - 1)
  order by gen_random_uuid()
  limit 1;

  if chosen is null then raise exception 'bunutan:no_name_left'; end if;
  insert into public.bunutan_draws (giver_id, receiver_id, ticket) values (p_giver, chosen, p_ticket);
  return public.bunutan_me(p_giver);
end $$;

-- Counts a try and says whether it is allowed. Counting before checking the code
-- means many guesses sent at once cannot slip past the limit.
create function public.bunutan_take_attempt(p_key text, p_max int, p_minutes int) returns boolean
language plpgsql set search_path = '' as $$
declare n int;
begin
  insert into public.bunutan_attempts as a (key, tries, window_ends)
  values (p_key, 1, now() + make_interval(mins => p_minutes))
  on conflict (key) do update set
    tries = case when a.window_ends < now() then 1 else a.tries + 1 end,
    window_ends = case when a.window_ends < now() then excluded.window_ends else a.window_ends end
  returning tries into n;
  return n <= p_max;
end $$;

create function public.bunutan_clear_attempts(p_key text) returns void
language sql set search_path = '' as $$
  delete from public.bunutan_attempts where key = p_key;
$$;

-- ---------------------------------------------------------------------------
-- Organizer
-- ---------------------------------------------------------------------------

create function public.bunutan_save_event(p jsonb) returns void
language sql set search_path = '' as $$
  update public.bunutan_event set
    title = coalesce(nullif(left(trim(p->>'title'), 60), ''), title),
    event_date = nullif(p->>'event_date', '')::date,
    event_time = left(coalesce(p->>'event_time', ''), 40),
    place = left(coalesce(p->>'place', ''), 120),
    budget = left(coalesce(p->>'budget', ''), 40),
    note = left(coalesce(p->>'note', ''), 300)
  where id = 1;
$$;

create function public.bunutan_set_open(p_open boolean) returns void
language plpgsql set search_path = '' as $$
begin
  perform public.bunutan_lock();
  if p_open and ((select count(*) from public.bunutan_members) < 2 or not public.bunutan_is_feasible()) then
    raise exception 'bunutan:cannot_open';
  end if;
  update public.bunutan_event set is_open = p_open where id = 1;
end $$;

-- p: [{"name": "Cluster", "members": ["A", "B"]}]. Adds to what is there; names
-- already in the cluster are skipped. Returns how many people were added.
create function public.bunutan_add_people(p jsonb) returns int
language plpgsql set search_path = '' as $$
declare
  item jsonb; person text; cid uuid; added int := 0;
begin
  perform public.bunutan_lock();
  for item in select * from jsonb_array_elements(p) loop
    select id into cid from public.bunutan_clusters where lower(name) = lower(trim(item->>'name'));
    if cid is null then
      insert into public.bunutan_clusters (name) values (trim(item->>'name')) returning id into cid;
    end if;
    for person in select trim(value) from jsonb_array_elements_text(item->'members') loop
      if not exists (select 1 from public.bunutan_members where cluster_id = cid and lower(name) = lower(person)) then
        insert into public.bunutan_members (cluster_id, name) values (cid, person);
        added := added + 1;
      end if;
    end loop;
  end loop;
  perform public.bunutan_guard_roster();
  return added;
end $$;

create function public.bunutan_rename(p_kind text, p_id uuid, p_name text) returns void
language plpgsql set search_path = '' as $$
begin
  if p_kind = 'cluster' then
    update public.bunutan_clusters set name = trim(p_name) where id = p_id;
  else
    update public.bunutan_members set name = trim(p_name) where id = p_id;
  end if;
exception when unique_violation then raise exception 'bunutan:name_used';
end $$;

create function public.bunutan_remove(p_kind text, p_id uuid) returns void
language plpgsql set search_path = '' as $$
begin
  perform public.bunutan_lock();
  if exists (
    select 1 from public.bunutan_draws d
    join public.bunutan_members m on m.id in (d.giver_id, d.receiver_id)
    where case when p_kind = 'cluster' then m.cluster_id = p_id else m.id = p_id end
  ) then raise exception 'bunutan:in_draw'; end if;
  if p_kind = 'cluster' then
    delete from public.bunutan_clusters where id = p_id;
  else
    delete from public.bunutan_members where id = p_id;
  end if;
  perform public.bunutan_guard_roster();
end $$;

create function public.bunutan_reset_pin(p_member uuid) returns void
language sql set search_path = '' as $$
  update public.bunutan_members set pin_hash = null where id = p_member;
  delete from public.bunutan_attempts where key = 'pin:' || p_member;
$$;

create function public.bunutan_reset_draw() returns void
language plpgsql set search_path = '' as $$
begin
  perform public.bunutan_lock();
  delete from public.bunutan_draws where true;
  update public.bunutan_event set is_open = false where id = 1;
end $$;

create function public.bunutan_pairs() returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'giver', g.name, 'giverCluster', gc.name, 'receiver', r.name, 'receiverCluster', rc.name
  ) order by gc.position, g.position), '[]')
  from public.bunutan_draws d
  join public.bunutan_members g on g.id = d.giver_id
  join public.bunutan_clusters gc on gc.id = g.cluster_id
  join public.bunutan_members r on r.id = d.receiver_id
  join public.bunutan_clusters rc on rc.id = r.cluster_id;
$$;

-- ---------------------------------------------------------------------------
-- Supabase lets its public roles run new functions by default. Take that away.
-- ---------------------------------------------------------------------------
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'bunutan\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
revoke all on public.bunutan_event, public.bunutan_clusters, public.bunutan_members,
  public.bunutan_draws, public.bunutan_attempts from anon, authenticated;
grant select, insert, update, delete on public.bunutan_event, public.bunutan_clusters,
  public.bunutan_members, public.bunutan_draws, public.bunutan_attempts to service_role;
