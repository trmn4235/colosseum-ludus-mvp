-- V301 selected items use their existing armor kind's stats, upgrades and recipe balance.
-- No player inventory, balance or learned papyrus state is changed.
insert into public.ludus_shop_catalog(sku,category,name,kind,model,price) values
 ('roman-chest','Göğüs Zırhı','Roma göğüs zırhı','chest','roman_chest',100),
 ('manica-support','Kolluk / omuzluk','Destekli deri kolluk','gloves','manica_support',100)
on conflict(sku) do update set category=excluded.category,name=excluded.name,kind=excluded.kind,model=excluded.model,price=excluded.price;

insert into ludus_supply_private.production_recipes_v118(sku,name,kind,model,ingredients,output_type,output_quantity,sort_order)
select c.sku,c.name,c.kind,c.model,
 case c.sku when 'roman-chest' then '{"iron":18,"leather":8,"linen":5,"wool_cloth":3}'::jsonb
 else '{"leather":4,"iron":1,"wool_cloth":1}'::jsonb end,'equipment',1,
 case c.sku when 'roman-chest' then 260 else 261 end
from public.ludus_shop_catalog c where c.sku in ('roman-chest','manica-support')
on conflict(sku) do update set name=excluded.name,kind=excluded.kind,model=excluded.model,ingredients=excluded.ingredients,
 output_type=excluded.output_type,output_quantity=excluded.output_quantity,sort_order=excluded.sort_order;

insert into ludus_supply_private.recipes(sku,ingredients)
select sku,ingredients from ludus_supply_private.production_recipes_v118 where sku in ('roman-chest','manica-support')
on conflict(sku) do update set ingredients=excluded.ingredients;

-- Ranked arm coverage:
-- Preserve the V290 formula and learned rates; include the selected right forearm guard.
create or replace function ludus_staff_private.ranked_damage_v290(a jsonb,v jsonb,base numeric,weapon text,region text,normal boolean,critical boolean,secondary boolean)returns numeric
language plpgsql immutable set search_path='' as $$
declare up numeric:=0;down numeric:=0;id text;slot text;
begin
 if weapon='spear'then up:=up+ludus_staff_private.ranked_effect_v290(a,'doctore_002');end if;
 if weapon='warhammer'then up:=up+ludus_staff_private.ranked_effect_v290(a,'doctore_007');end if;
 if weapon='halberd'and secondary then up:=up+ludus_staff_private.ranked_effect_v290(a,'doctore_005');end if;
 if normal and weapon='whip'then up:=up+ludus_staff_private.ranked_effect_v290(a,'doctore_024');end if;
 if normal and weapon in('mace','heavy_mace')then up:=up+ludus_staff_private.ranked_effect_v290(a,'doctore_025');end if;
 if critical and weapon in('gladius','sica','spatha')then base:=base*(1+ludus_staff_private.ranked_effect_v290(a,'doctore_016'));end if;
 if region='head'then slot:='helmet';id:='doctore_012';elsif region='chest'then slot:='chest';id:='doctore_013';
 elsif region in('legs','leftLeg','rightLeg')then slot:='legs';id:='doctore_015';
 elsif region='rightArm'then slot:='gloves';id:='doctore_014';end if;
 if exists(select 1 from jsonb_array_elements(coalesce(v->'items','[]'))i where i->>'equipped_slot'=slot and i->>'kind'=slot and (slot<>'gloves'or i->>'model'in('manica_segmented','manica_leather','manica_lion','manica_support')))then down:=ludus_staff_private.ranked_effect_v290(v,id);end if;
 return base*(1+up)*(1-down);
end $$;
