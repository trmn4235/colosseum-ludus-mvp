-- V321: Medusa is a four-piece armor set: helmet, chest, gloves and legs.
-- Each piece remains an independent item. No hand-slot equipment or set bonus.
-- Reuse existing kind-based stats, upgrades, sockets, papyri, prices and recipes.
-- No user inventory, balance, learned knowledge or existing recipe is changed.

-- Refuse a partial installation if a required source row is absent.
do $$
begin
 if (select count(*) from public.ludus_shop_catalog
      where (sku,kind) in (('helmet-gold','helmet'),('chest-plate','chest'),
                          ('manica-segmented','gloves'),('legs','legs'))) <> 4
    or (select count(*) from ludus_supply_private.production_recipes_v118
        where (sku,kind,output_type) in (('helmet-gold','helmet','equipment'),
              ('chest-plate','chest','equipment'),('manica-segmented','gloves','equipment'),
              ('legs','legs','equipment'))) <> 4 then
  raise exception 'Medusa V321: required armor catalog/recipe baseline is missing';
 end if;
end $$;

insert into public.ludus_shop_catalog(sku,category,name,kind,model,price,subcategory)
select v.sku,c.category,v.name,c.kind,v.model,c.price,c.subcategory
from (values
 ('helmet-medusa','Medusa miğferi','medusa_helmet','helmet-gold'),
 ('chest-medusa','Medusa göğüs zırhı','medusa_chest','chest-plate'),
 ('manica-medusa','Medusa kol koruması','medusa_manica','manica-segmented'),
 ('legs-medusa','Medusa bacak koruması','medusa_greaves','legs')
) v(sku,name,model,baseline_sku)
join public.ludus_shop_catalog c on c.sku=v.baseline_sku
on conflict(sku) do update set category=excluded.category,name=excluded.name,
 kind=excluded.kind,model=excluded.model,price=excluded.price,subcategory=excluded.subcategory;

insert into ludus_supply_private.production_recipes_v118
 (sku,name,kind,model,ingredients,output_type,output_quantity,sort_order)
select c.sku,c.name,c.kind,c.model,r.ingredients,r.output_type,r.output_quantity,v.sort_order
from (values
 ('helmet-medusa','helmet-gold',262),
 ('chest-medusa','chest-plate',263),
 ('manica-medusa','manica-segmented',264),
 ('legs-medusa','legs',265)
) v(sku,baseline_sku,sort_order)
join public.ludus_shop_catalog c on c.sku=v.sku
join ludus_supply_private.production_recipes_v118 r on r.sku=v.baseline_sku
on conflict(sku) do update set name=excluded.name,kind=excluded.kind,model=excluded.model,
 ingredients=excluded.ingredients,output_type=excluded.output_type,
 output_quantity=excluded.output_quantity,sort_order=excluded.sort_order;

insert into ludus_supply_private.recipes(sku,ingredients)
select sku,ingredients from ludus_supply_private.production_recipes_v118
where sku in ('helmet-medusa','chest-medusa','manica-medusa','legs-medusa')
on conflict(sku) do update set ingredients=excluded.ingredients;

-- The new articulated manica follows the same learned arm-coverage rule as the
-- existing segmented manica. Preserve the V301 formula and all learned rates.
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
 if exists(select 1 from jsonb_array_elements(coalesce(v->'items','[]'))i where i->>'equipped_slot'=slot and i->>'kind'=slot and (slot<>'gloves'or i->>'model'in('manica_segmented','manica_leather','manica_lion','manica_support','medusa_manica')))then down:=ludus_staff_private.ranked_effect_v290(v,id);end if;
 return base*(1+up)*(1-down);
end $$;
