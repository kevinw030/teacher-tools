-- ED Sidekick: security fixes from the November 30, 2026 check.
-- Paste ALL of this into Supabase: SQL Editor > New query > Run. Safe to run more than once.
--
-- 1. Class-code games: only the teacher's screen can send game messages.
--    The teacher's screen saves the public half of a fresh key each game here (assets/live-sign.js).
--    Students' devices look it up by class code and ignore any message that isn't signed with it.
--    Nothing about students is stored: just the code, the key, the teacher's account and the time.
-- 2. The visit counter can't be flooded by a script.
-- 3. has_plus() can no longer be called from the browser.

-- ---------- 1. Game keys ----------
create table if not exists public.live_keys (
  topic text primary key check (topic ~ '^[a-z]{2,8}-[A-Z0-9-]{4,12}$'),
  teacher_id uuid not null references auth.users on delete cascade,
  pubkey text not null check (char_length(pubkey) between 40 and 200),
  updated_at timestamptz not null default now()
);
create index if not exists live_keys_teacher on public.live_keys (teacher_id);
alter table public.live_keys enable row level security;
-- No policies on purpose: only the two functions below read or write this table.

-- The teacher's screen: save my key for this game. Returns false if another account holds the code.
create or replace function public.live_claim(p_topic text, p_key text) returns boolean
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t text := coalesce(p_topic, ''); n int;
begin
  if uid is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  if t !~ '^[a-z]{2,8}-[A-Z0-9-]{4,12}$' or coalesce(char_length(p_key), 0) not between 40 and 200 then
    raise exception 'bad_key';
  end if;
  -- Keys are only needed while a game runs; old ones are cleared out.
  delete from public.live_keys where updated_at < now() - interval '3 days';
  -- Sidekick Live classes: only the class's own teacher can sign its games.
  if t like 'live-%' and not exists (select 1 from public.lab_classes where code = substr(t, 6) and teacher_id = uid) then
    return false;
  end if;
  select count(*) into n from public.live_keys where teacher_id = uid;
  if n >= 100 then raise exception 'too_many'; end if;
  insert into public.live_keys as k (topic, teacher_id, pubkey) values (t, uid, p_key)
  on conflict (topic) do update set pubkey = excluded.pubkey, updated_at = now()
    where k.teacher_id = uid;
  return found;
end; $$;
revoke all on function public.live_claim(text, text) from public, anon;
grant execute on function public.live_claim(text, text) to authenticated;

-- A student's device: the teacher's key for this class code (or nothing).
create or replace function public.live_key(p_topic text) returns text
language sql stable security definer set search_path = public as $$
  select pubkey from public.live_keys where topic = p_topic and updated_at > now() - interval '3 days';
$$;
revoke all on function public.live_key(text) from public;
grant execute on function public.live_key(text) to anon, authenticated;

-- ---------- 2. Visit counter limits ----------
-- Real visits are never near these numbers. Extra rows are quietly skipped (no error on the page).
create index if not exists site_events_visitor on public.site_events (visitor, at);
create or replace function public.site_events_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.site_events where visitor = new.visitor and at > now() - interval '1 hour') >= 300 then
    return null;
  end if;
  if (select count(*) from public.site_events where at > now() - interval '1 minute') >= 2000 then
    return null;
  end if;
  return new;
end; $$;
drop trigger if exists site_events_limit on public.site_events;
create trigger site_events_limit before insert on public.site_events
  for each row execute procedure public.site_events_limit();

-- ---------- 3. Tidy-up ----------
-- has_plus() is for server checks only; the site reads plans from the account itself.
revoke all on function public.has_plus(uuid) from public, anon, authenticated;
