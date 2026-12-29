-- Post-battle loot shared between the DM screen and the players' pop-ups (request a5c75a5c).
-- New objects only: one table and six functions. Reads are open like the rest of the app; every
-- change goes through a function that locks the row, so two taps at once take turns.
create table if not exists public.battle_loot (
  id uuid primary key default gen_random_uuid(),
  encounter_id text not null,
  session_number int,
  name text,
  where_found text,
  items jsonb not null default '[]',          -- [{id,name,qty,img,note,more,text,mount}]
  coin_each_cp int not null default 0 check (coin_each_cp >= 0),
  players text[] not null,                    -- character ids in the fight
  claims jsonb not null default '{}',         -- {item_id: {character_id: qty}}
  ready jsonb not null default '{}',          -- {character_id: true}
  status text not null default 'open' check (status in ('open','final','cancelled')),
  created_at timestamptz not null default now(),
  finalized_at timestamptz
);
create unique index if not exists battle_loot_one_open on public.battle_loot (encounter_id) where status = 'open';
alter table public.battle_loot enable row level security;
create policy battle_loot_read on public.battle_loot for select to anon using (true);

create or replace function public.loot_open(p_encounter text, p_session int, p_name text, p_items jsonb, p_coin int, p_players text[])
returns public.battle_loot language plpgsql security definer set search_path = public as $$
declare r battle_loot;
begin
  insert into battle_loot (encounter_id, session_number, name, where_found, items, coin_each_cp, players)
  values (p_encounter, p_session, p_name, p_name, p_items, p_coin, p_players)
  on conflict (encounter_id) where status = 'open' do nothing;
  select * into r from battle_loot where encounter_id = p_encounter and status = 'open';
  return r;
end $$;

-- One person's share of one item moves up or down, never past what the fight dropped.
create or replace function public.loot_claim(p_loot uuid, p_char text, p_item text, p_delta int)
returns public.battle_loot language plpgsql security definer set search_path = public as $$
declare r battle_loot; total int; mine int; others int; nv int; m jsonb;
begin
  select * into r from battle_loot where id = p_loot for update;
  if r.id is null or r.status <> 'open' then return r; end if;
  if not (p_char = any(r.players)) then raise exception 'not_in_fight'; end if;
  select (x->>'qty')::int into total from jsonb_array_elements(r.items) x where x->>'id' = p_item;
  if total is null then raise exception 'no_item'; end if;
  m := coalesce(r.claims->p_item, '{}');
  mine := coalesce((m->>p_char)::int, 0);
  select coalesce(sum(value::int),0) into others from jsonb_each_text(m) where key <> p_char;
  nv := greatest(0, least(mine + p_delta, total - others));
  if nv = 0 then m := m - p_char; else m := jsonb_set(m, array[p_char], to_jsonb(nv)); end if;
  update battle_loot set claims = jsonb_set(claims, array[p_item], m) where id = p_loot returning * into r;
  return r;
end $$;

-- "Share Equally": what is still free is split evenly between everyone in the fight.
create or replace function public.loot_share(p_loot uuid, p_item text)
returns public.battle_loot language plpgsql security definer set search_path = public as $$
declare r battle_loot; total int; taken int; share int; m jsonb; c text;
begin
  select * into r from battle_loot where id = p_loot for update;
  if r.id is null or r.status <> 'open' then return r; end if;
  select (x->>'qty')::int into total from jsonb_array_elements(r.items) x where x->>'id' = p_item;
  if total is null then raise exception 'no_item'; end if;
  m := coalesce(r.claims->p_item, '{}');
  select coalesce(sum(value::int),0) into taken from jsonb_each_text(m);
  share := (total - taken) / greatest(1, cardinality(r.players));
  if share > 0 then
    foreach c in array r.players loop
      m := jsonb_set(m, array[c], to_jsonb(coalesce((m->>c)::int,0) + share));
    end loop;
    update battle_loot set claims = jsonb_set(claims, array[p_item], m) where id = p_loot returning * into r;
  end if;
  return r;
end $$;

create or replace function public.loot_ready(p_loot uuid, p_char text, p_done boolean)
returns public.battle_loot language plpgsql security definer set search_path = public as $$
declare r battle_loot;
begin
  update battle_loot set ready = jsonb_set(ready, array[p_char], to_jsonb(p_done))
   where id = p_loot and status = 'open' and p_char = any(players) returning * into r;
  return r;
end $$;

create or replace function public.loot_cancel(p_loot uuid)
returns void language sql security definer set search_path = public as $$
  update battle_loot set status = 'cancelled' where id = p_loot and status = 'open';
$$;

-- The DM finishes: every claim goes into that character's inventory and each gets their coin, all in
-- one transaction. A second call changes nothing. Live animals are left for the DM screen to add as
-- companions.
create or replace function public.loot_finalize(p_loot uuid, p_where text)
returns public.battle_loot language plpgsql security definer set search_path = public as $$
declare r battle_loot; it jsonb; c text; q int; taken int; note text; tok text; inv inventory;
begin
  select * into r from battle_loot where id = p_loot for update;
  if r.id is null or r.status <> 'open' then return r; end if;
  for it in select * from jsonb_array_elements(r.items) loop
    select coalesce(sum(value::int),0) into taken from jsonb_each_text(coalesce(r.claims->(it->>'id'), '{}'));
    if taken <> (it->>'qty')::int then raise exception 'unassigned: %', it->>'name'; end if;
  end loop;
  note := 'From: ' || coalesce(nullif(trim(p_where),''), r.name, 'a fight') || coalesce(' (Session ' || r.session_number || ')', '');
  for it in select * from jsonb_array_elements(r.items) loop
    continue when coalesce((it->>'mount')::boolean, false);
    for c, q in select key, value::int from jsonb_each_text(coalesce(r.claims->(it->>'id'), '{}')) loop
      continue when q <= 0;
      select * into inv from inventory where character_id = c and item_id = it->>'id' and custom_name is null
        order by created_at limit 1 for update;
      if inv.id is null then
        select token into tok from player_characters where id = c;
        insert into inventory (character_id, token, item_id, quantity, is_favorite, sort_order, dm_granted, notes)
        values (c, coalesce(tok,''), it->>'id', q, false, 999, true, note);
      else
        update inventory set quantity = coalesce(inv.quantity,0) + q,
          notes = case when coalesce(inv.notes,'') = '' then note
                       when position(note in inv.notes) > 0 then inv.notes
                       else inv.notes || '; ' || note end
          where id = inv.id;
      end if;
    end loop;
  end loop;
  if r.coin_each_cp > 0 then
    foreach c in array r.players loop perform adjust_gold(c, r.coin_each_cp); end loop;
  end if;
  update battle_loot set status = 'final', finalized_at = now(), where_found = p_where where id = p_loot returning * into r;
  return r;
end $$;

-- "Leave the rest behind": the DM drops what nobody took, then the fight finishes as usual.
create or replace function public.loot_leave(p_loot uuid, p_where text)
returns public.battle_loot language plpgsql security definer set search_path = public as $$
declare r battle_loot;
begin
  select * into r from battle_loot where id = p_loot for update;
  if r.id is null or r.status <> 'open' then return r; end if;
  update battle_loot set items = coalesce((
    select jsonb_agg(jsonb_set(x, '{qty}', to_jsonb(t.n)) order by ord)
    from jsonb_array_elements(r.items) with ordinality as e(x, ord),
    lateral (select coalesce(sum(value::int), 0)::int as n from jsonb_each_text(coalesce(r.claims->(x->>'id'), '{}'))) t
    where t.n > 0), '[]')
  where id = p_loot;
  return loot_finalize(p_loot, p_where);
end $$;
