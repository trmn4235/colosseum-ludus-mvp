-- V320: per-gladiator cosmetics and name. Combat fields never participate.
-- Existing SELECT * / to_jsonb(gladiator) snapshots carry these new columns.
create schema if not exists ludus_appearance_private;
revoke all on schema ludus_appearance_private from public, anon, authenticated;
grant usage on schema ludus_appearance_private to authenticated;

create or replace function ludus_appearance_private.normalize_v320(p_value jsonb)
returns jsonb language plpgsql immutable security invoker set search_path = '' as $$
declare
 result jsonb := '{"version":1,"model":"male_muscle","height":178,"weight":0.5,"muscle":0.65,"bodyType":"athletic","jaw":0,"nose":0,"cheek":0,"skinTone":0.25,"hair":"short","beard":"clean","brows":"natural","hairColor":"#34251e","beardColor":"#34251e"}';
 key text; value jsonb; n numeric; s text;
begin
 if p_value is null or jsonb_typeof(p_value) <> 'object' or pg_column_size(p_value) > 4096 then
  raise exception using errcode='22023', message='Geçerli bir gladyatör görünümü seç.';
 end if;
 for key,value in select * from jsonb_each(p_value) loop
  if key in ('height','weight','muscle','jaw','nose','cheek','skinTone','version') then
   if jsonb_typeof(value) <> 'number' then raise exception using errcode='22023',message='Görünüm ölçüleri sayı olmalı.';end if;
   n := (value #>> '{}')::numeric;
   if (key='height' and (n<170 or n>186 or n<>trunc(n)))
    or (key in ('weight','muscle','skinTone') and (n<0 or n>1))
    or (key in ('jaw','nose','cheek') and (n< -1 or n>1))
    or (key='version' and n<>1) then
    raise exception using errcode='22023',message='Görünüm ölçüsü izin verilen aralıkta değil.';
   end if;
   value := to_jsonb(case when key in ('height','version') then n else floor(n*1000+0.5)/1000 end);
  elsif key in ('model','bodyType','hair','beard','brows','hairColor','beardColor') then
   if jsonb_typeof(value) <> 'string' then raise exception using errcode='22023',message='Geçerli bir görünüm seçeneği seç.';end if;
   s := value #>> '{}';
   if (key='model' and s<>'male_muscle')
    or (key='bodyType' and s not in ('slim','athletic','broad','stocky','custom'))
    or (key='hair' and s not in ('short','crop','curls','long','swept','parted','bob','waves','ponytail','braid','bald'))
    or (key='beard' and s not in ('clean','full','goatee','moustache','scruffy','handlebar'))
    or (key='brows' and s not in ('natural','fine','thick','arched','straight','wide','angled'))
    or (key in ('hairColor','beardColor') and s not in ('#211b18','#34251e','#74513b','#b99a65','#d6c59b','#9e5636','#a8a3a0','#ded9d0')) then
    raise exception using errcode='22023',message='Geçerli bir görünüm seçeneği seç.';
   end if;
  else
   raise exception using errcode='22023',message='Bu görünüm alanı desteklenmiyor.';
  end if;
  result := result || jsonb_build_object(key,value);
 end loop;
 return result;
end;
$$;
revoke all on function ludus_appearance_private.normalize_v320(jsonb) from public,anon,authenticated;

alter table public.ludus_gladiators
 add column if not exists appearance jsonb not null default '{}'::jsonb,
 add column if not exists appearance_revision integer not null default 0;
alter table public.ludus_gladiators
 add constraint gladiator_appearance_v320_object check (jsonb_typeof(appearance)='object' and pg_column_size(appearance)<=4096),
 add constraint gladiator_appearance_v320_revision check (appearance_revision>=0);
-- Keep the established owner SELECT policy and server-only UPDATE grants.
-- All writes from this feature go through the authenticated, ownership-checked API.

create or replace function ludus_appearance_private.save_v320(
 p_gladiator uuid,p_name text,p_appearance jsonb,p_expected_revision integer
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 uid uuid := auth.uid(); g public.ludus_gladiators; normalized jsonb; new_name text;
begin
 if uid is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' then
  raise exception using errcode='42501',message='Gladyatörünü düzenlemek için hesabına giriş yap.';
 end if;
 if p_name is null or p_name ~ '[[:cntrl:]<>]' or
    p_name ~ U&'[\0080-\009F\200B-\200F\202A-\202E\2060-\206F\FEFF]' then
  raise exception using errcode='22023',message='İsim kontrol karakteri veya işaretleme içeremez.';
 end if;
 -- Collapse visible spaces, including Unicode no-break and typographic spaces.
 new_name := btrim(regexp_replace(translate(p_name,
  U&'\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\202F\205F\3000',repeat(' ',16)),
  '[[:space:]]+',' ','g'));
 if char_length(new_name)<1 or char_length(new_name)>32 then
  raise exception using errcode='22023',message='Gladyatör ismi 1–32 karakter olmalı.';
 end if;
 normalized := ludus_appearance_private.normalize_v320(p_appearance);
 select * into g from public.ludus_gladiators where id=p_gladiator and owner_id=uid for update;
 if not found then raise exception using errcode='42501',message='Gladyatör bulunamadı.';end if;
 -- An identical network retry is harmless and returns the already saved receipt.
 if g.name=new_name and g.appearance=normalized then
  return jsonb_build_object('gladiator',to_jsonb(g),'appearance',g.appearance,'name',g.name,'revision',g.appearance_revision);
 end if;
 if p_expected_revision is null or p_expected_revision<>g.appearance_revision then
  raise exception using errcode='40001',message='Gladyatör başka bir ekranda değiştirildi. Güncel görünümü yeniden açıp dene.';
 end if;
 if g.appearance_revision=2147483647 then
  raise exception using errcode='22003',message='Görünüm kaydı güncellenemedi.';
 end if;
 update public.ludus_gladiators set name=new_name,appearance=normalized,appearance_revision=appearance_revision+1
  where id=g.id and owner_id=uid returning * into g;
 return jsonb_build_object('gladiator',to_jsonb(g),'appearance',g.appearance,'name',g.name,'revision',g.appearance_revision);
end;
$$;
revoke all on function ludus_appearance_private.save_v320(uuid,text,jsonb,integer) from public,anon,authenticated;
grant execute on function ludus_appearance_private.save_v320(uuid,text,jsonb,integer) to authenticated;

create or replace function public.ludus_save_gladiator_appearance_v320(
 p_gladiator uuid,p_name text,p_appearance jsonb,p_expected_revision integer default null
) returns jsonb language sql security invoker set search_path = '' as $$
 select ludus_appearance_private.save_v320(p_gladiator,p_name,p_appearance,p_expected_revision);
$$;
revoke all on function public.ludus_save_gladiator_appearance_v320(uuid,text,jsonb,integer) from public,anon,authenticated;
grant execute on function public.ludus_save_gladiator_appearance_v320(uuid,text,jsonb,integer) to authenticated;

create or replace function public.ludus_gladiator_appearance_v320(p_gladiator uuid)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare g public.ludus_gladiators;uid uuid:=auth.uid();
begin
 if uid is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' then
  raise exception using errcode='42501',message='Gladyatörünü görmek için hesabına giriş yap.';
 end if;
 select * into g from public.ludus_gladiators where id=p_gladiator and owner_id=uid;
 if not found then raise exception using errcode='42501',message='Gladyatör bulunamadı.';end if;
 return jsonb_build_object('gladiator',to_jsonb(g),'appearance',g.appearance,'name',g.name,'revision',g.appearance_revision);
end;
$$;
revoke all on function public.ludus_gladiator_appearance_v320(uuid) from public,anon,authenticated;
grant execute on function public.ludus_gladiator_appearance_v320(uuid) to authenticated;

comment on column public.ludus_gladiators.appearance is 'V320 cosmetic Male Muscle appearance only. Never use height, shape, skin or hair in combat/stat calculations.';
comment on function public.ludus_save_gladiator_appearance_v320(uuid,text,jsonb,integer) is 'Atomic owned-gladiator rename/cosmetics save with optimistic revision. Stats, equipment, currency and combat snapshots are not changed.';

-- Existing party appearance is the equipment envelope. Cosmetics stay nested on its gladiator.
-- Preserve the established party membership check and expose no additional private row fields.
create or replace function ludus_ranked_party_private.lineup_v253(p_action text,p_peer uuid,p_gladiator uuid,p_invite uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();result jsonb;mine uuid;decorated jsonb;
begin
 if u is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then raise exception 'Önce hesabına giriş yap.';end if;
 result:=public.ludus_ranked_party_v244(p_action,p_peer,p_gladiator,p_invite);
 if result->'party' is null or result->'party'='null'::jsonb then return result;end if;
 select m.room_id into mine from ludus_ranked_party_private.members_v244 m where m.user_id=u;
 if mine is null or mine is distinct from (result->'party'->>'id')::uuid then raise exception 'Takım üyeliği doğrulanamadı.';end if;
 select coalesce(jsonb_agg(entry.value||jsonb_build_object('appearance',jsonb_build_object(
  'gladiator',jsonb_build_object('id',g.id,'name',g.name,'class',g.class,'overall',g.overall,
    'level',to_jsonb(g)->'level','stat_version',to_jsonb(g)->'stat_version','base_stats',to_jsonb(g)->'base_stats',
    'appearance',g.appearance,'appearance_revision',g.appearance_revision),
  'items',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'kind',i.kind,'model',i.model,
    'enhancement',i.enhancement,'equipped_slot',i.equipped_slot) order by i.equipped_slot,i.id)
   from public.ludus_items i where i.owner_id=m.user_id and i.equipped_by=m.gladiator_id
    and i.equipped_slot in ('main_hand','off_hand','helmet','chest','gloves','legs')),'[]'::jsonb)))
  order by entry.ordinality),'[]'::jsonb) into decorated
 from jsonb_array_elements(result->'party'->'members') with ordinality entry(value,ordinality)
 join ludus_ranked_party_private.members_v244 m on m.room_id=mine and m.user_id=(entry.value->>'user_id')::uuid
 join public.ludus_gladiators g on g.id=m.gladiator_id and g.owner_id=m.user_id;
 return jsonb_set(result,'{party,members}',decorated);
end;$$;
revoke all on function ludus_ranked_party_private.lineup_v253(text,uuid,uuid,uuid) from public,anon;
grant execute on function ludus_ranked_party_private.lineup_v253(text,uuid,uuid,uuid) to authenticated;
notify pgrst,'reload schema';
