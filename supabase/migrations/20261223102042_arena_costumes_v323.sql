-- V323. Free preview collection. No currency, stat, item, market or timer operations.
-- Locking the owner row serializes the two numbered claims across tabs/devices.
create schema if not exists ludus_costume_private;
revoke all on schema ludus_costume_private from public, anon, authenticated;
grant usage on schema ludus_costume_private to authenticated;

create table ludus_costume_private.wardrobe_v323 (
  owner_id uuid not null references public.ludus_accounts(user_id) on delete cascade,
  chest smallint not null check (chest between 1 and 2),
  design text not null check (design in ('samurai','kipcak')),
  tier smallint not null check (tier between 0 and 5),
  opened_at timestamptz not null default now(),
  primary key (owner_id, chest),
  unique (owner_id, design)
);
alter table ludus_costume_private.wardrobe_v323 enable row level security;
revoke all on ludus_costume_private.wardrobe_v323 from public, anon, authenticated;
create policy wardrobe_owner_read on ludus_costume_private.wardrobe_v323 for select
  to authenticated using (owner_id = (select auth.uid()));

-- Existing arena snapshots copy the gladiator, including this small presentation field.
alter table public.ludus_gladiators add column costume_v323 jsonb;
revoke update (costume_v323), insert (costume_v323) on public.ludus_gladiators from public,anon,authenticated;
create function ludus_costume_private.clear_transfer_v323() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  new.costume_v323 := null;
  return new;
end $$;
revoke all on function ludus_costume_private.clear_transfer_v323() from public,anon,authenticated;
create trigger clear_costume_transfer_v323 before update of owner_id on public.ludus_gladiators
for each row when (old.owner_id is distinct from new.owner_id)
execute function ludus_costume_private.clear_transfer_v323();

create function ludus_costume_private.manage_v323(p_action text,p_gladiator uuid,p_chest integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  chosen jsonb;
  rewards jsonb;
  first_design text;
  design_id text;
  roll integer;
  grade smallint;
begin
  if uid is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' then
    raise exception using errcode='42501',message='Oturum açmalısın.';
  end if;
  if p_action is null or p_action not in ('state','open','wear','remove') then
    raise exception using errcode='22023',message='Geçersiz işlem.';
  end if;
  if p_action<>'state' then
    perform 1 from public.ludus_accounts where user_id=uid for update;
    if not found then raise exception using errcode='42501',message='Hesap bulunamadı.'; end if;
  end if;
  select g.costume_v323 into chosen from public.ludus_gladiators g where g.id=p_gladiator and g.owner_id=uid;
  if not found then raise exception using errcode='42501',message='Gladyatör bulunamadı.'; end if;

  if p_action in ('open','wear') and (p_chest is null or p_chest not in (1,2)) then
    raise exception using errcode='22023',message='Geçersiz sandık.';
  end if;
  if p_action='open' and not exists (
    select 1 from ludus_costume_private.wardrobe_v323 where owner_id=uid and chest=p_chest
  ) then
    if p_chest=1 then
      design_id := case when random()<0.5 then 'samurai' else 'kipcak' end;
    else
      select design into first_design from ludus_costume_private.wardrobe_v323 where owner_id=uid and chest=1;
      if not found then raise exception using errcode='22023',message='Önce ilk sandığı aç.'; end if;
      design_id := case first_design when 'samurai' then 'kipcak' else 'samurai' end;
    end if;
    roll := floor(random()*1000)::integer;
    grade := case when roll<550 then 0 when roll<820 then 1 when roll<940 then 2
                  when roll<990 then 3 when roll<999 then 4 else 5 end;
    insert into ludus_costume_private.wardrobe_v323(owner_id,chest,design,tier)
    values (uid,p_chest,design_id,grade);
  elsif p_action in ('wear','remove') then
    chosen := null;
    if p_action='wear' then
      select jsonb_build_object('design',design,'tier',tier) into chosen
        from ludus_costume_private.wardrobe_v323 where owner_id=uid and chest=p_chest;
      if not found then raise exception using errcode='42501',message='Bu kostüm henüz açılmadı.'; end if;
    end if;
    update public.ludus_gladiators set costume_v323=chosen
      where id=p_gladiator and owner_id=uid and market_listing_id is null;
    if not found then raise exception using errcode='42501',message='Bu gladyatörün kostümü değiştirilemiyor.'; end if;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('chest',chest,'design',design,'tier',tier) order by chest),'[]'::jsonb)
    into rewards from ludus_costume_private.wardrobe_v323 where owner_id=uid;
  return jsonb_build_object('collection',rewards,'worn',chosen);
end $$;
revoke all on function ludus_costume_private.manage_v323(text,uuid,integer) from public,anon,authenticated;
grant execute on function ludus_costume_private.manage_v323(text,uuid,integer) to authenticated;
create function public.ludus_costumes_v323(p_action text,p_gladiator uuid,p_chest integer default null)
returns jsonb language sql security invoker set search_path='' as $$
  select ludus_costume_private.manage_v323(p_action,p_gladiator,p_chest)
$$;
revoke all on function public.ludus_costumes_v323(text,uuid,integer) from public,anon,authenticated;
grant execute on function public.ludus_costumes_v323(text,uuid,integer) to authenticated;
