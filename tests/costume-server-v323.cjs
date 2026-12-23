'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {PGlite}=require(process.env.LUDUS_PGLITE_MODULE||'@electric-sql/pglite');
const dir='supabase/migrations/';
const sql=['arena_costumes','costume_owner_policy','costume_jwt_init'].map(name=>
 fs.readFileSync(dir+fs.readdirSync(dir).find(x=>x.endsWith('_'+name+'_v323.sql')),'utf8')
).join('\n');
const [a,b,ga,gb,g2]=[1,2,3,4,5].map(i=>'00000000-0000-4000-a000-00000000000'+i);
test('V323: ownership, two durable claims, replay, transfer and role protections',async t=>{
 const db=new PGlite();t.after(()=>db.close());
 await db.exec(`
  create role anon; create role authenticated;
  create schema auth;
  create function auth.uid() returns uuid language sql as $$select current_setting('test.uid',true)::uuid$$;
  create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('is_anonymous',current_setting('test.anon',true))$$;
  create table public.ludus_accounts(user_id uuid primary key);
  create table public.ludus_gladiators(id uuid primary key,owner_id uuid,market_listing_id uuid);
  insert into public.ludus_accounts values ('${a}'),('${b}');
  insert into public.ludus_gladiators values ('${ga}','${a}',null),('${gb}','${b}',null),('${g2}','${a}',null);
 `);
 await db.exec(sql);
 const rpc=async (action,chest=null,g=ga)=>(await db.query('select public.ludus_costumes_v323($1,$2,$3) as r',[action,g,chest])).rows[0].r;
 await db.exec("set role anon");await assert.rejects(rpc('state'),/permission denied/);
 await db.exec(`set role authenticated;set test.uid='${a}';set test.anon='true'`);
 await assert.rejects(rpc('state'),/Oturum/);await db.exec("set test.anon='false'");
 await assert.rejects(db.exec('select * from ludus_costume_private.wardrobe_v323'),/permission denied/);
 await assert.rejects(rpc('open',1,gb),/Gladyatör/);
 await assert.rejects(rpc('open',2),/ilk sandığı/);
 await assert.rejects(rpc('wear',1),/açılmadı/);
 for(const i of [null,0,3,-1])await assert.rejects(rpc('open',i),/Geçersiz/);
 assert.deepEqual(await rpc('state'),{collection:[],worn:null});
 const first=await rpc('open',1);
 assert.deepEqual(first,await rpc('open',1));
 const both=await rpc('open',2);
 assert.deepEqual(both,await rpc('open',1));
 assert.deepEqual(both,await rpc('open',2));
 assert.deepEqual(both.collection.map(x=>x.design).sort(),['kipcak','samurai']);
 for(const row of both.collection){
  assert.ok(Number.isInteger(row.tier)&&row.tier>=0&&row.tier<=5);
  const worn=await rpc('wear',row.chest);assert.deepEqual(worn.worn,{design:row.design,tier:row.tier});
  assert.deepEqual(worn,await rpc('state'));assert.equal((await rpc('state',null,g2)).worn,null);
 }
 assert.equal((await rpc('remove')).worn,null);
 await rpc('wear',1);
 await db.exec(`reset role;update public.ludus_gladiators set owner_id='${b}' where id='${ga}';set role authenticated;set test.uid='${b}'`);
 assert.deepEqual(await rpc('state'),{collection:[],worn:null});
 await assert.rejects(rpc('wear',1),/açılmadı/);
 await assert.rejects(rpc('sell'),/Geçersiz/);
 // Even if a future admin grants SELECT, the policy must exclude guests and other users.
 await db.exec('reset role;grant usage on schema auth to authenticated;grant select on ludus_costume_private.wardrobe_v323 to authenticated;set role authenticated');
 const count=async()=>Number((await db.query('select count(*) from ludus_costume_private.wardrobe_v323')).rows[0].count);
 assert.equal(await count(),0);
 await db.exec(`set test.uid='${a}'`);assert.equal(await count(),2);
 await db.exec("set test.anon='true'");assert.equal(await count(),0);
});
