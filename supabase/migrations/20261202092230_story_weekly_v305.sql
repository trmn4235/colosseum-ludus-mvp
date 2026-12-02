-- V305: one weekly 1..200 Arena Yolu. Currency and reputation are server-owned;
-- combat reports retain the existing single-player trust model, not replay verification.
-- Story equipment is a read-only snapshot: no normal battle loot/locks/XP are changed.
create schema if not exists ludus_story_private;
revoke all on schema ludus_story_private from public, anon, authenticated;

create table ludus_story_private.progress_v305 (
  owner_id uuid not null references public.ludus_accounts(user_id) on delete cascade,
  week_id date not null,
  highest_completed integer not null default 0 check(highest_completed between 0 and 200),
  total_time_ms bigint not null default 0 check(total_time_ms >= 0),
  updated_at timestamptz not null default clock_timestamp(),
  primary key(owner_id, week_id)
);
create index story_weekly_ranking_v305 on ludus_story_private.progress_v305
  (week_id, highest_completed desc, total_time_ms, updated_at, owner_id);

create table ludus_story_private.recognition_v305 (
  owner_id uuid not null references public.ludus_accounts(user_id) on delete cascade,
  city_id text not null check(city_id in('capua','ostia','korint','efes','antakya','iskenderiye','kartaca','roma')),
  points integer not null default 0 check(points between 0 and 100),
  primary key(owner_id, city_id)
);

create table ludus_story_private.attempts_v305 (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.ludus_accounts(user_id) on delete cascade,
  gladiator_id uuid references public.ludus_gladiators(id) on delete set null,
  request_id uuid not null,
  week_id date not null,
  stage integer not null check(stage between 1 and 200),
  city_id text not null,
  champion_multiplier numeric(4,2) not null check(champion_multiplier between 1 and 2),
  snapshot jsonb not null,
  started_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null,
  finished_at timestamptz,
  receipt jsonb,
  unique(owner_id, request_id),
  check((finished_at is null) = (receipt is null))
);
create unique index story_one_active_attempt_v305 on ludus_story_private.attempts_v305(owner_id)
  where finished_at is null;
create index story_attempt_history_v305 on ludus_story_private.attempts_v305(owner_id, started_at desc);

create table ludus_story_private.clears_v305 (
  owner_id uuid not null references public.ludus_accounts(user_id) on delete cascade,
  week_id date not null,
  stage integer not null check(stage between 1 and 200),
  first_attempt_id uuid not null references ludus_story_private.attempts_v305(id),
  first_cleared_at timestamptz not null,
  best_time_ms integer not null check(best_time_ms between 1 and 7200000),
  best_stats jsonb not null,
  primary key(owner_id, week_id, stage)
);

alter table ludus_story_private.progress_v305 enable row level security;
alter table ludus_story_private.recognition_v305 enable row level security;
alter table ludus_story_private.attempts_v305 enable row level security;
alter table ludus_story_private.clears_v305 enable row level security;
revoke all on all tables in schema ludus_story_private from public, anon, authenticated;

create function ludus_story_private.week_v305(p_at timestamptz)
returns date language sql immutable set search_path = '' as $$
  select date_trunc('week', p_at at time zone 'Europe/Istanbul')::date
$$;

create function ludus_story_private.cities_v305()
returns table(id text, name text, multiplier numeric, first_stage integer, last_stage integer)
language sql immutable set search_path = '' as $$
  values ('capua','Capua',1.18,1,18),('ostia','Ostia',1.22,19,42),
    ('korint','Korint',1.26,43,67),('efes','Efes',1.30,68,93),
    ('antakya','Antakya',1.34,94,120),('iskenderiye','İskenderiye',1.38,121,147),
    ('kartaca','Kartaca',1.44,148,174),('roma','Roma',1.50,175,200)
$$;

create function ludus_story_private.assert_owner_v305()
returns uuid language plpgsql stable set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false)
     or not exists(select 1 from public.ludus_accounts where user_id=uid) then
    raise exception 'Arena Yolu için hesabına giriş yap.';
  end if;
  return uid;
end;
$$;

create function ludus_story_private.ticket_v305(a ludus_story_private.attempts_v305)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('version',305,'id',a.id,'owner_id',a.owner_id,
    'week_id',a.week_id,'stage',a.stage,'storyChapter',a.stage,'storyOwner',a.owner_id,
    'mode','4x5','snapshot',a.snapshot,'city_id',a.city_id,
    'champion_multiplier',a.champion_multiplier,'started_at',a.started_at,'expires_at',a.expires_at,
    'finished',a.finished_at is not null,'receipt',a.receipt,
    'expired',a.week_id<>ludus_story_private.week_v305(clock_timestamp()) or clock_timestamp()>=a.expires_at)
$$;

create function ludus_story_private.state_v305(p_owner uuid, p_at timestamptz)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  wk date := ludus_story_private.week_v305(p_at);
  p ludus_story_private.progress_v305;
  n integer;
  rank_value bigint;
  city_rows jsonb;
  active_id uuid;
  balance bigint;
begin
  select * into p from ludus_story_private.progress_v305 where owner_id=p_owner and week_id=wk;
  n:=coalesce(p.highest_completed,0);
  select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'multiplier',c.multiplier,
    'first_stage',c.first_stage,'last_stage',c.last_stage,'recognition',coalesce(r.points,0)) order by c.first_stage),'[]')
  into city_rows from ludus_story_private.cities_v305() c
  left join ludus_story_private.recognition_v305 r on r.owner_id=p_owner and r.city_id=c.id;
  select id into active_id from ludus_story_private.attempts_v305
    where owner_id=p_owner and week_id=wk and finished_at is null and expires_at>p_at;
  select gold into balance from public.ludus_accounts where user_id=p_owner;
  if n>0 then
    select 1+count(*) into rank_value from ludus_story_private.progress_v305 other
    where other.week_id=wk and (other.highest_completed>n or
      (other.highest_completed=n and other.total_time_ms<p.total_time_ms));
  end if;
  return jsonb_build_object('version',305,'owner_id',p_owner,'server_time',p_at,'week_id',wk,
    'week_start',wk::timestamp at time zone 'Europe/Istanbul',
    'week_end',(wk+7)::timestamp at time zone 'Europe/Istanbul',
    'theme_index',(((wk-date '2026-11-30')/7)%8+8)%8,
    'completed',(select coalesce(jsonb_agg(i),'[]') from generate_series(1,n) i),
    'highest_completed',n,'unlocked',least(200,n+1),'total_time_ms',coalesce(p.total_time_ms,0),
    'rank',rank_value,'cities',city_rows,'active_attempt',active_id,'gold',balance);
end;
$$;

-- Public entry points intentionally use SECURITY DEFINER to transact private tables
-- and the existing account wallet; fixed search_path + auth owner checks limit access.
create function public.ludus_story_state_v305()
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  return ludus_story_private.state_v305(ludus_story_private.assert_owner_v305(),clock_timestamp());
end;
$$;

create function public.ludus_story_attempt_v305(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid:=ludus_story_private.assert_owner_v305(); a ludus_story_private.attempts_v305;
begin
  select * into a from ludus_story_private.attempts_v305 where id=p_attempt and owner_id=uid;
  if not found then raise exception 'Arena Yolu savaş kaydı bulunamadı.'; end if;
  return ludus_story_private.ticket_v305(a);
end;
$$;

create function public.ludus_story_start_v305(p_gladiator uuid,p_stage integer,p_slots jsonb,p_request uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid:=ludus_story_private.assert_owner_v305();
  ts timestamptz:=clock_timestamp(); wk date;
  a ludus_story_private.attempts_v305;
  g public.ludus_gladiators;
  it public.ludus_items;
  kv record; city record; n integer; snap jsonb;
  gear jsonb:='[]'; used uuid[]:='{}'; balance bigint;
begin
  if p_request is null or p_gladiator is null or p_stage is null or p_stage not between 1 and 200 then
    raise exception 'Geçerli gladyatör, karşılaşma ve işlem kimliği gerekli.';
  end if;
  select gold into balance from public.ludus_accounts where user_id=uid for update;
  -- Serialize all attempts/rewards per account, including concurrent tabs/retries.
  select * into a from ludus_story_private.attempts_v305 where owner_id=uid and request_id=p_request;
  if found then
    if a.stage<>p_stage or a.gladiator_id is distinct from p_gladiator then
      raise exception 'Bu işlem kimliği başka bir karşılaşmaya ait.';
    end if;
    return ludus_story_private.ticket_v305(a);
  end if;
  ts:=clock_timestamp(); wk:=ludus_story_private.week_v305(ts);
  select coalesce(highest_completed,0) into n from ludus_story_private.progress_v305
    where owner_id=uid and week_id=wk;
  n:=coalesce(n,0);
  if p_stage>least(200,n+1) then raise exception 'Önce önceki karşılaşmayı tamamla.'; end if;
  if p_slots is null or jsonb_typeof(p_slots)<>'object' or (select count(*) from jsonb_object_keys(p_slots))>6 then
    raise exception 'Geçerli ekipman seçimi gerekli.';
  end if;
  perform ludus_private.v7_settle(uid);
  select * into g from public.ludus_gladiators where id=p_gladiator and owner_id=uid for update;
  if not found then raise exception 'Gladyatör bulunamadı.'; end if;
  if g.status<>'available' or g.fatigue_value>=100 or g.training_ends_at>ts or g.injured_until>ts
     or g.clan_roster_id is not null or g.market_listing_id is not null
     or exists(select 1 from public.ludus_battles where gladiator_id=g.id and finished_at is null) then
    raise exception 'Gladyatör savaşa hazır değil.';
  end if;
  for kv in select * from jsonb_each_text(p_slots) loop
    if kv.key not in('main_hand','off_hand','helmet','chest','gloves','legs') then
      raise exception 'Geçersiz ekipman yuvası.';
    end if;
    if kv.value is null then continue; end if;
    select * into it from public.ludus_items where id=kv.value::uuid and owner_id=uid for update;
    if not found or it.locked_battle_id is not null or it.clan_roster_id is not null
       or it.clan_vault_id is not null or it.market_listing_id is not null
       or (it.equipped_by is not null and it.equipped_by<>g.id) then
      raise exception 'Eşya sana ait değil veya şu anda kullanılamıyor.';
    end if;
    if it.id=any(used) then raise exception 'Bir eşya iki yuvaya takılamaz.'; end if;
    if not ((kv.key='main_hand' and it.kind='weapon' and it.model in
      ('gladius','sica','spatha','spear','trident','trident_gladiator','mace','heavy_mace','warhammer','whip','axe','halberd'))
      or (kv.key='off_hand' and it.kind in('weapon','shield'))
      or (kv.key=it.kind and kv.key in('helmet','chest','gloves','legs'))) then
      raise exception 'Eşya bu yuvaya uygun değil.';
    end if;
    used:=array_append(used,it.id);
    gear:=gear||jsonb_build_array(to_jsonb(it)||jsonb_build_object('equipped_by',g.id,'equipped_slot',kv.key));
  end loop;
  select * into city from ludus_story_private.cities_v305() where p_stage between first_stage and last_stage;
  snap:=jsonb_build_object('gladiator',to_jsonb(g)||ludus_food_private.combat_snapshot_v77(uid),
    'items',gear,'story_week',wk,'story_stage',p_stage,'rules_version',305,
    'city_id',city.id,'champion_multiplier',city.multiplier);
  -- A fresh start deliberately replaces an abandoned attempt. Existing receipts stay immutable.
  update ludus_story_private.attempts_v305 set finished_at=ts,receipt=jsonb_build_object(
    'attempt_id',id,'week_id',week_id,'stage',stage,'won',false,'accepted',false,'cancelled',true,
    'expired',week_id<>wk or expires_at<=ts,'first_clear',false,'denarius',0,'gold',0,
    'balance',balance,'city_id',city_id,'recognition_gain',0,
    'highest_completed',n,'unlocked',least(200,n+1),'stats','{}'::jsonb)
    where owner_id=uid and finished_at is null;
  insert into ludus_story_private.attempts_v305(owner_id,gladiator_id,request_id,week_id,stage,
    city_id,champion_multiplier,snapshot,started_at,expires_at)
  values(uid,g.id,p_request,wk,p_stage,city.id,city.multiplier,snap,ts,
    least(ts+interval '2 hours',(wk+7)::timestamp at time zone 'Europe/Istanbul')) returning * into a;
  return ludus_story_private.ticket_v305(a);
end;
$$;

create function public.ludus_story_finish_v305(p_attempt uuid,p_won boolean,p_stats jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid:=ludus_story_private.assert_owner_v305();
  ts timestamptz; wk date; a ludus_story_private.attempts_v305;
  p ludus_story_private.progress_v305;
  r jsonb; stats jsonb:='{}'; k text; val numeric;
  expired boolean; won boolean; first_clear boolean:=false;
  before_points integer:=0; after_points integer:=0;
  duration_ms integer:=0; previous_ms integer; n integer:=0; reward integer:=0; balance bigint;
begin
  select gold into balance from public.ludus_accounts where user_id=uid for update;
  select * into a from ludus_story_private.attempts_v305 where id=p_attempt and owner_id=uid for update;
  if not found then raise exception 'Arena Yolu savaş kaydı bulunamadı.'; end if;
  if a.finished_at is not null then return a.receipt; end if;
  ts:=clock_timestamp(); wk:=ludus_story_private.week_v305(ts);
  expired:=a.week_id<>wk or ts>=a.expires_at;
  won:=coalesce(p_won,false) and not expired;
  if not expired then
    if p_stats is null or jsonb_typeof(p_stats)<>'object' or pg_column_size(p_stats)>16384 then
      raise exception 'Savaş istatistikleri geçersiz.';
    end if;
    foreach k in array array['duration','damage','damageTaken','hits','kills','blocks','dodges','parries'] loop
      if coalesce(jsonb_typeof(p_stats->k),'number')<>'number' then
        raise exception 'Savaş istatistiği sayı olmalı: %',k;
      end if;
      val:=coalesce((p_stats->>k)::numeric,0);
      if val<0 or val>(case when k='duration' then 7200 else 100000000 end) then
        raise exception 'Savaş istatistiği aralık dışında: %',k;
      end if;
      stats:=stats||jsonb_build_object(k,val);
    end loop;
    if p_stats ? 'alive' then
      if jsonb_typeof(p_stats->'alive')<>'boolean' then raise exception 'Savaşçı durumu geçersiz.'; end if;
      stats:=stats||jsonb_build_object('alive',p_stats->'alive');
    end if;
    duration_ms:=greatest(1,round((stats->>'duration')::numeric*1000)::integer);
    if won and ((stats->>'duration')::numeric<0.001
       or (stats->>'duration')::numeric>extract(epoch from ts-a.started_at)+2) then
      raise exception 'Savaş süresi doğrulanamadı. Aynı sonucu yeniden gönder.';
    end if;
  end if;
  select coalesce(points,0) into before_points from ludus_story_private.recognition_v305
    where owner_id=uid and city_id=a.city_id;
  before_points:=coalesce(before_points,0); after_points:=before_points;
  select * into p from ludus_story_private.progress_v305 where owner_id=uid and week_id=a.week_id for update;
  n:=coalesce(p.highest_completed,0);
  if won then
    if a.stage>least(200,n+1) then raise exception 'Karşılaşma sırası doğrulanamadı.'; end if;
    select best_time_ms into previous_ms from ludus_story_private.clears_v305
      where owner_id=uid and week_id=a.week_id and stage=a.stage;
    first_clear:=not found;
    if first_clear then
      -- Also assert contiguous first clears: no client/local save can skip progress.
      if a.stage<>n+1 then raise exception 'Karşılaşma ilerlemesi doğrulanamadı.'; end if;
      insert into ludus_story_private.clears_v305(owner_id,week_id,stage,first_attempt_id,first_cleared_at,best_time_ms,best_stats)
        values(uid,a.week_id,a.stage,a.id,ts,duration_ms,stats);
      reward:=5; n:=a.stage;
      update public.ludus_accounts set gold=gold+reward where user_id=uid returning gold into balance;
      insert into ludus_story_private.recognition_v305 as recognition(owner_id,city_id,points)
      values(uid,a.city_id,2) on conflict(owner_id,city_id) do update set points=least(100,recognition.points+2)
      returning points into after_points;
    elsif duration_ms<previous_ms then
      update ludus_story_private.clears_v305 set best_time_ms=duration_ms,best_stats=stats
      where owner_id=uid and week_id=a.week_id and stage=a.stage;
    end if;
    insert into ludus_story_private.progress_v305(owner_id,week_id,highest_completed,total_time_ms,updated_at)
    values(uid,a.week_id,n,(select coalesce(sum(best_time_ms),0) from ludus_story_private.clears_v305
      where owner_id=uid and week_id=a.week_id),ts)
    on conflict(owner_id,week_id) do update set highest_completed=excluded.highest_completed,
      total_time_ms=excluded.total_time_ms,updated_at=excluded.updated_at;
  end if;
  r:=jsonb_build_object('version',305,'attempt_id',a.id,'week_id',a.week_id,'stage',a.stage,
    'won',won,'accepted',not expired,'expired',expired,'cancelled',false,'first_clear',first_clear,
    'denarius',reward,'gold',reward,'balance',balance,'city_id',a.city_id,
    'recognition_before',before_points,'recognition_after',after_points,'recognition_gain',after_points-before_points,
    'stats',stats,'completed',(select coalesce(jsonb_agg(i),'[]') from generate_series(1,n) i),
    'highest_completed',n,'unlocked',least(200,n+1),'finished_at',ts,
    'total_time_ms',(select coalesce(total_time_ms,0) from ludus_story_private.progress_v305 where owner_id=uid and week_id=a.week_id));
  update ludus_story_private.attempts_v305 set finished_at=ts,receipt=r where id=a.id;
  return r;
end;
$$;

create function public.ludus_story_leaderboard_v305()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid:=ludus_story_private.assert_owner_v305();
  wk date:=ludus_story_private.week_v305(clock_timestamp()); entries jsonb; own jsonb;
begin
  with ranked as (
    select p.owner_id,a.ludus_name,p.highest_completed,p.total_time_ms,p.updated_at,
      rank() over(order by p.highest_completed desc,p.total_time_ms) as rank
    from ludus_story_private.progress_v305 p join public.ludus_accounts a on a.user_id=p.owner_id
    where p.week_id=wk and p.highest_completed>0
  ), top_rows as (select * from ranked order by rank,updated_at,owner_id limit 50)
  select coalesce(jsonb_agg(jsonb_build_object('rank',rank,'owner_id',owner_id,'ludus_name',ludus_name,
    'highest_completed',highest_completed,'total_time_ms',total_time_ms) order by rank,updated_at,owner_id),'[]')
    into entries from top_rows;
  own:=ludus_story_private.state_v305(uid,clock_timestamp());
  return jsonb_build_object('version',305,'week_id',wk,'entries',entries,
    'self',jsonb_build_object('rank',own->'rank','owner_id',uid,'highest_completed',own->'highest_completed',
      'total_time_ms',own->'total_time_ms'));
end;
$$;

revoke all on all functions in schema ludus_story_private from public, anon, authenticated;
revoke all on function public.ludus_story_state_v305() from public, anon;
revoke all on function public.ludus_story_attempt_v305(uuid) from public, anon;
revoke all on function public.ludus_story_start_v305(uuid,integer,jsonb,uuid) from public, anon;
revoke all on function public.ludus_story_finish_v305(uuid,boolean,jsonb) from public, anon;
revoke all on function public.ludus_story_leaderboard_v305() from public, anon;
grant execute on function public.ludus_story_state_v305() to authenticated;
grant execute on function public.ludus_story_attempt_v305(uuid) to authenticated;
grant execute on function public.ludus_story_start_v305(uuid,integer,jsonb,uuid) to authenticated;
grant execute on function public.ludus_story_finish_v305(uuid,boolean,jsonb) to authenticated;
grant execute on function public.ludus_story_leaderboard_v305() to authenticated;

comment on function public.ludus_story_finish_v305(uuid,boolean,jsonb) is
  'V305 single-player reported combat result with authenticated server ticket, timing bounds and idempotent weekly progression/reward settlement. Does not authoritatively replay combat.';
