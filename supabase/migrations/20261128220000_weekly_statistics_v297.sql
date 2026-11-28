-- V297: weekly singleplayer standings and automatic, replay-safe prize settlement.
-- Existing finished-battle archive is the source. No retroactive prizes or client totals.
begin;
create schema if not exists ludus_weekly_private;
revoke all on schema ludus_weekly_private from public,anon,authenticated;

create table if not exists ludus_weekly_private.settings_v297(
 singleton boolean primary key default true check(singleton), activated_at timestamptz not null default clock_timestamp()
);
insert into ludus_weekly_private.settings_v297(singleton) values(true) on conflict do nothing;
create table if not exists ludus_weekly_private.events_v297(
 battle_id uuid primary key, owner_id uuid not null, gladiator_id uuid not null,
 gladiator_name text not null,ludus_name text not null,clan_name text,
 mode text not null check(mode in('solo20','4x5','survival')),
 week_start timestamptz not null,recorded_at timestamptz not null,finished_at timestamptz not null,
 won boolean,kills numeric,deaths numeric,assists numeric,damage numeric,damage_taken numeric
);
create index if not exists weekly_events_period_v297 on ludus_weekly_private.events_v297(week_start,mode,gladiator_id);
create table if not exists ludus_weekly_private.periods_v297(
 week_start timestamptz not null,mode text not null,rows jsonb not null,settled_at timestamptz not null default clock_timestamp(),
 primary key(week_start,mode)
);
create table if not exists ludus_weekly_private.awards_v297(
 week_start timestamptz not null,mode text not null,gladiator_id uuid not null,owner_id uuid not null,
 rank integer not null,prize jsonb not null,stones jsonb not null,paid_at timestamptz not null default clock_timestamp(),
 primary key(week_start,mode,gladiator_id,owner_id)
);
alter table ludus_weekly_private.settings_v297 enable row level security;
alter table ludus_weekly_private.events_v297 enable row level security;
alter table ludus_weekly_private.periods_v297 enable row level security;
alter table ludus_weekly_private.awards_v297 enable row level security;
revoke all on all tables in schema ludus_weekly_private from public,anon,authenticated;

create or replace function ludus_weekly_private.week_start_v297(p_time timestamptz)
returns timestamptz language sql immutable strict set search_path='' as $$
 select (date_trunc('week',p_time at time zone 'Europe/Istanbul'-interval '1 minute')+interval '1 minute') at time zone 'Europe/Istanbul'
$$;
create or replace function ludus_weekly_private.prizes_v297() returns jsonb
language sql immutable set search_path='' as $$
 select '[{"rank":1,"diamonds":10,"sapphire":20,"emerald":20,"ruby":5,"denarius":1000},{"rank":2,"diamonds":8,"sapphire":16,"emerald":16,"ruby":4,"denarius":500},{"rank":3,"diamonds":6,"sapphire":12,"emerald":12,"ruby":3,"denarius":250}]'::jsonb
$$;

create or replace function ludus_weekly_private.capture_v297() returns trigger
language plpgsql security definer set search_path='' as $$
declare ts timestamptz;activation timestamptz;
begin
 if new.mode not in('solo20','4x5','survival') or coalesce(new.stats->>'game_mode','')='naval4x5' then return new;end if;
 select activated_at into activation from ludus_weekly_private.settings_v297 where singleton;
 if new.finished_at<activation then return new;end if;
 -- A result and week closure share one lock. Receipt time is captured AFTER the
 -- lock, so a result racing the boundary belongs wholly to exactly one open week.
 perform pg_advisory_xact_lock(297000);
 ts:=clock_timestamp();
 insert into ludus_weekly_private.events_v297(
 battle_id,owner_id,gladiator_id,gladiator_name,ludus_name,clan_name,mode,week_start,recorded_at,finished_at,won,kills,deaths,assists,damage,damage_taken)
 select new.id,g.owner_id,g.id,g.name,coalesce(a.ludus_name,a.username,''),c.name,new.mode,
 ludus_weekly_private.week_start_v297(ts),ts,new.finished_at,
 case when new.mode='survival' then null else new.won end,
 ludus_career_private.number(new.stats->'kills'),
 case when new.stats->>'abandoned'='true' then null when new.stats->>'alive'='true' then 0 when new.stats->>'alive'='false' then 1 else ludus_career_private.number(new.stats->'deaths') end,
 ludus_career_private.number(new.stats->'assists'),ludus_career_private.number(new.stats->'damage'),ludus_career_private.number(new.stats->'damageTaken')
 from public.ludus_gladiators g join public.ludus_accounts a on a.user_id=g.owner_id
 left join public.ludus_clan_members cm on cm.user_id=g.owner_id left join public.ludus_clans c on c.id=cm.clan_id
 where g.id=new.gladiator_id on conflict(battle_id)do nothing;
 return new;
end $$;
drop trigger if exists weekly_capture_v297 on ludus_career_private.battles;
create trigger weekly_capture_v297 after insert on ludus_career_private.battles for each row execute function ludus_weekly_private.capture_v297();

create or replace function ludus_weekly_private.rows_v297(p_mode text,p_week timestamptz) returns jsonb
language sql stable set search_path='' as $$
 with totals as (
 select e.gladiator_id,e.owner_id,
 (array_agg(e.gladiator_name order by e.recorded_at desc,e.battle_id))[1] gladiator_name,
 (array_agg(e.ludus_name order by e.recorded_at desc,e.battle_id))[1] ludus_name,
 (array_agg(e.clan_name order by e.recorded_at desc,e.battle_id))[1] clan_name,
 count(*) matches,count(*)filter(where e.won is true) wins,count(*)filter(where e.won is false) losses,
 case when count(e.kills)=count(*)then sum(e.kills)end kills,
 case when count(e.deaths)=count(*)then sum(e.deaths)end deaths,
 case when count(e.assists)=count(*)then sum(e.assists)end assists,
 case when count(e.damage)=count(*)then avg(e.damage)end avg_damage,
 case when count(e.damage_taken)=count(*)then avg(e.damage_taken)end avg_taken
 from ludus_weekly_private.events_v297 e where e.mode=p_mode and e.week_start=p_week
 group by e.gladiator_id,e.owner_id
 ),rated as (
 select t.*,rank()over(order by wins desc,avg_damage desc nulls last)::integer rank,
 case when deaths is not null then kills/greatest(1,deaths)end kd,case when deaths is not null then (kills+assists)/greatest(1,deaths)end kda from totals t
 ) select coalesce(jsonb_agg(to_jsonb(r)order by r.rank,r.gladiator_name,r.gladiator_id),'[]'::jsonb) from rated r
$$;
-- NULL deaths must remain unknown; PostgreSQL greatest ignores NULL.
create or replace function ludus_weekly_private.public_rows_v297(p_rows jsonb)returns jsonb
language sql immutable set search_path='' as $$
 select coalesce(jsonb_agg((r-'owner_id')||case when r->'deaths'='null'::jsonb then '{"kd":null,"kda":null}'::jsonb else '{}'::jsonb end order by n),'[]'::jsonb)
 from jsonb_array_elements(p_rows)with ordinality a(r,n)
$$;

create or replace function ludus_weekly_private.settle_v297()returns integer
language plpgsql security definer set search_path='' as $$
declare boundary timestamptz;period record;row_data jsonb;prize jsonb;prizes jsonb:=ludus_weekly_private.prizes_v297();rows_data jsonb;
 f text;sid integer;quantity integer;j integer;stones jsonb;u uuid;paid integer:=0;
begin
 perform pg_advisory_xact_lock(297000);
 boundary:=ludus_weekly_private.week_start_v297(clock_timestamp());
 for period in select distinct e.week_start,e.mode from ludus_weekly_private.events_v297 e
 where e.week_start<boundary and not exists(select 1 from ludus_weekly_private.periods_v297 p where p.week_start=e.week_start and p.mode=e.mode)
 order by e.week_start,e.mode loop
  rows_data:=ludus_weekly_private.rows_v297(period.mode,period.week_start);
  -- Archive and credits are a single transaction. A retry either sees this row,
  -- or reruns the entire still-uncommitted period, never a partial prize list.
  insert into ludus_weekly_private.periods_v297(week_start,mode,rows)values(period.week_start,period.mode,ludus_weekly_private.public_rows_v297(rows_data));
  for row_data in select value from jsonb_array_elements(rows_data) where (value->>'rank')::integer<=3 order by value->>'owner_id',value->>'gladiator_id' loop
   u:=(row_data->>'owner_id')::uuid;
   select value into prize from jsonb_array_elements(prizes)where (value->>'rank')::integer=(row_data->>'rank')::integer;
   if prize is null then continue;end if;
   -- Battle settlement may already hold this account while waiting on the
   -- receipt lock. Never wait in reverse lock order: roll back and let cron retry.
   perform 1 from public.ludus_accounts where user_id=u for update skip locked;
   if not found then
    if exists(select 1 from public.ludus_accounts where user_id=u)then raise exception 'Haftalık ödül hesabı meşgul; otomatik yeniden denenecek.';end if;
    continue;
   end if;
   stones:='[]'::jsonb;
   foreach f in array array['sapphire','emerald','ruby']loop
    quantity:=(prize->>f)::integer;
    for j in 1..quantity loop
     select stone_id into sid from public.ludus_stone_catalog where family=f order by random()limit 1;
     if sid is null then raise exception 'Haftalık ödül taş kataloğu eksik: %',f;end if;
     insert into public.ludus_stones(owner_id,family,stone_id,quantity)values(u,f,sid,1)
     on conflict(owner_id,family,stone_id)do update set quantity=public.ludus_stones.quantity+1;
     stones:=stones||jsonb_build_array(jsonb_build_object('family',f,'id',sid,'quantity',1));
    end loop;
   end loop;
   update public.ludus_accounts set gold=gold+(prize->>'denarius')::integer,
    diamonds=diamonds+(prize->>'diamonds')::integer,stones_version=stones_version+1 where user_id=u;
   insert into ludus_weekly_private.awards_v297(week_start,mode,gladiator_id,owner_id,rank,prize,stones)
    values(period.week_start,period.mode,(row_data->>'gladiator_id')::uuid,u,(row_data->>'rank')::integer,prize,stones);
   paid:=paid+1;
  end loop;
 end loop;
 return paid;
end $$;

create or replace function public.ludus_weekly_stats_v297(p_mode text,p_week timestamptz default null)returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid();ts timestamptz:=now();current_start timestamptz;selected timestamptz;rows_data jsonb;weeks_data jsonb;
begin
 if u is null or not exists(select 1 from public.ludus_accounts where user_id=u)then raise exception 'Hesabına giriş yap.';end if;
 if p_mode not in('solo20','4x5','survival','campaign') or p_mode is null then raise exception 'Geçersiz oyun modu.';end if;
 current_start:=ludus_weekly_private.week_start_v297(ts);
 selected:=coalesce(p_week,current_start);
 if selected<>ludus_weekly_private.week_start_v297(selected) or selected>current_start then raise exception 'Geçersiz hafta.';end if;
 select p.rows into rows_data from ludus_weekly_private.periods_v297 p where p.week_start=selected and p.mode=p_mode;
 if rows_data is null then rows_data:=ludus_weekly_private.public_rows_v297(ludus_weekly_private.rows_v297(p_mode,selected));end if;
 select coalesce(jsonb_agg(jsonb_build_object('week_start',s,'week_end',s+interval '7 days')order by s desc),'[]'::jsonb)
 into weeks_data from(select current_start s union select e.week_start from ludus_weekly_private.events_v297 e where e.mode=p_mode union select p.week_start from ludus_weekly_private.periods_v297 p where p.mode=p_mode)w;
 return jsonb_build_object('version',297,'mode',p_mode,'server_now',ts,'current_week',current_start,'week_start',selected,'week_end',selected+interval '7 days',
 'weeks',weeks_data,'rows',rows_data,'rewards',ludus_weekly_private.prizes_v297(),'available',p_mode<>'campaign',
 'ranking',jsonb_build_array('wins','avg_damage'),'shared_ties',true,'activated_at',(select activated_at from ludus_weekly_private.settings_v297 where singleton));
end $$;
revoke all on all functions in schema ludus_weekly_private from public,anon,authenticated;
revoke all on function public.ludus_weekly_stats_v297(text,timestamptz)from public,anon;
grant execute on function public.ludus_weekly_stats_v297(text,timestamptz)to authenticated;

-- The minute worker settles at the first Monday 00:01 Istanbul tick and retries
-- automatically after outages. No client has permission to invoke the payout.
do $$begin
 if exists(select 1 from pg_extension where extname='pg_cron')then
  perform cron.schedule('ludus-weekly-v297','* * * * *','select ludus_weekly_private.settle_v297()');
 end if;
end $$;
commit;
