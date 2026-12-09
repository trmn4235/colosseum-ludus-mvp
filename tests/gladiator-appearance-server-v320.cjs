'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PGlite}=require(process.env.LUDUS_PGLITE_MODULE||'@electric-sql/pglite');
const root=path.resolve(__dirname,'..'),migrationPath=path.join(root,'supabase/migrations',fs.readdirSync(path.join(root,'supabase/migrations')).find(x=>x.endsWith('_gladiator_appearance_v320.sql')));
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',GA='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',GB='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',GC='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const defaults={version:1,model:'male_muscle',height:178,weight:.5,muscle:.65,bodyType:'athletic',jaw:0,nose:0,cheek:0,skinTone:.25,hair:'short',beard:'clean',brows:'natural',hairColor:'#34251e',beardColor:'#34251e'};

test('V320 real SQL protects identity, stores per-gladiator cosmetics and leaves combat state unchanged',async t=>{
 const db=new PGlite();t.after(()=>db.close());
 const q=async(sql,args=[])=>(await db.query(sql,args)).rows;
 await db.exec(`
  create role anon;create role authenticated;create schema auth;
  create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
  create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
  grant usage on schema auth to authenticated,anon;
  create table public.ludus_gladiators(id uuid primary key,owner_id uuid,name text not null check(char_length(name) between 1 and 32),class text,
   level int default 23,base_stats jsonb default '{"attack":77,"defense":66,"speed":55}',overall numeric default 67.5,
   fatigue_value numeric default 17,injury_level int default 0,status text default 'available',clan_roster_id uuid,market_listing_id uuid);
  alter table public.ludus_gladiators enable row level security;
  create policy gladiator_owner_read on public.ludus_gladiators for select to authenticated using(owner_id=(select auth.uid()));
  grant select on public.ludus_gladiators to authenticated;
  create table public.test_battle_snapshots(gladiator_id uuid,snapshot jsonb);
  create schema ludus_ranked_party_private;
  grant usage on schema ludus_ranked_party_private to authenticated;
  create table ludus_ranked_party_private.members_v244(room_id uuid,user_id uuid,gladiator_id uuid);
  create table public.ludus_items(id uuid,owner_id uuid,equipped_by uuid,kind text,model text,enhancement int,equipped_slot text);
  create function public.ludus_ranked_party_v244(text,uuid,uuid,uuid) returns jsonb language sql as
   $$select coalesce(nullif(current_setting('test.party',true),''),'{}')::jsonb$$;

  insert into public.ludus_gladiators(id,owner_id,name,class) values('${GA}','${A}','Titus','murmillo'),('${GB}','${B}','Marcus','thraex'),('${GC}','${A}','Victor','hoplomachus');
 `);
 await db.exec(fs.readFileSync(path.join(root,'supabase/migrations/20261109145444_ranked_lineup_v253.sql'),'utf8'));
 await db.exec(fs.readFileSync(migrationPath,'utf8'));
 const identity=async(id,anonymous=false,role='authenticated')=>{await db.exec('reset role');await q("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[id,JSON.stringify({is_anonymous:anonymous})]);await db.exec('set role '+role);};
 const admin=async fn=>{await db.exec('reset role');try{return await fn();}finally{await db.exec('set role authenticated');}};
 const read=async id=>(await q('select public.ludus_gladiator_appearance_v320($1) r',[id]))[0].r;
 const save=async(id,name,appearance={},revision=0)=>(await q('select public.ludus_save_gladiator_appearance_v320($1,$2,$3,$4) r',[id,name,JSON.stringify(appearance),revision]))[0].r;
 const err=code=>e=>e.code===code;
 await identity(A);
 let current;
 await t.test('legacy rows remain unchanged and readable through owner RLS',async()=>{
  current=await read(GA);assert.equal(current.name,'Titus');assert.deepEqual(current.appearance,{});assert.equal(current.revision,0);
  const rows=await q('select * from public.ludus_gladiators order by id');assert.equal(rows.length,2);assert(rows.every(g=>g.owner_id===A));
 });
 const before=current.gladiator;
 await t.test('atomic rename and appearance save normalizes defaults and unicode spaces',async()=>{
  current=await save(GA,'  TİTUS\u00a0  Magnus  ',{hair:'braid',beard:'full',hairColor:'#211b18',beardColor:'#ded9d0'});
  assert.equal(current.name,'TİTUS Magnus');assert.equal(current.revision,1);assert.equal(current.gladiator.appearance_revision,1);
  assert.deepEqual(current.appearance,{...defaults,hair:'braid',beard:'full',hairColor:'#211b18',beardColor:'#ded9d0'});
  const strip=g=>Object.fromEntries(Object.entries(g).filter(([k])=>!['name','appearance','appearance_revision'].includes(k)));
  assert.deepEqual(strip(current.gladiator),strip(before),'no combat, status, ownership or class field changes');
  assert.deepEqual(await read(GA),current,'new session/roster reads the persisted row');
 });
 await t.test('another gladiator keeps independent name and appearance',async()=>{
  const other=await read(GC);assert.equal(other.name,'Victor');assert.deepEqual(other.appearance,{});
  const changed=await save(GC,'Lorenzo',{hair:'bald',beard:'handlebar',height:186,bodyType:'custom',jaw:1,nose:-1,cheek:.3});
  assert.equal(changed.appearance.height,186);assert.equal((await read(GA)).name,'TİTUS Magnus');
 });
 await t.test('stale edits are rejected but an identical retry is idempotent',async()=>{
  const retry=await save(GA,current.name,current.appearance,0);assert.deepEqual(retry,current);
  await assert.rejects(()=>save(GA,'Outdated',{hair:'short'},0),err('40001'));
  await assert.rejects(()=>save(GA,'Missing revision',{},null),err('40001'));
  assert.deepEqual(await read(GA),current);
 });
 await t.test('cross-account read/save/private-helper calls are rejected without changes',async()=>{
  await assert.rejects(()=>read(GB),err('42501'));
  await assert.rejects(()=>save(GB,'Stolen',{},0),err('42501'));
  await assert.rejects(()=>q('select ludus_appearance_private.save_v320($1,$2,$3,$4)',[GB,'Stolen','{}',0]),err('42501'));
  await identity(B);const b=await read(GB);assert.equal(b.name,'Marcus');assert.deepEqual(b.appearance,{});await identity(A);
 });
 await t.test('anonymous role and anonymous authenticated accounts cannot edit',async()=>{
  await identity(A,false,'anon');await assert.rejects(()=>save(GA,'Anon',{},1),err('42501'));
  await identity(A,true);await assert.rejects(()=>save(GA,'Anon user',{},1),err('42501'));await assert.rejects(()=>read(GA),err('42501'));
  await identity('');await assert.rejects(()=>save(GA,'No session',{},1),err('42501'));await identity(A);
 });
 await t.test('direct table writes cannot bypass ownership, bounds, revision or combat isolation',async()=>{
  await assert.rejects(()=>q("update public.ludus_gladiators set name='Bypass' where id=$1",[GA]),err('42501'));
  await assert.rejects(()=>q("update public.ludus_gladiators set appearance='{}',appearance_revision=99 where id=$1",[GA]),err('42501'));
  await assert.rejects(()=>q("update public.ludus_gladiators set base_stats='{}' where id=$1",[GA]),err('42501'));
 });
 await t.test('invalid appearance values and extra combat keys reject the entire rename/save',async()=>{
  const invalid=[null,[],{}, {version:2},{model:'owner'},{height:169},{height:187},{height:178.5},{height:'178'},{weight:-.01},{weight:1.01},{muscle:null},{skinTone:'0.5'},{jaw:-1.01},{nose:1.01},{cheek:true},{bodyType:'giant'},{hair:'unknown'},{beard:'wizard'},{brows:'none'},{hairColor:'#ffffff'},{beardColor:'red'},{attack:999},{owner_id:B},{oversized:'x'.repeat(5000)}];
  // {} is valid; all remaining entries must fail without saving the new name.
  invalid.splice(2,1);
  for(const value of invalid)await assert.rejects(()=>save(GA,'Must not save',value,1),err('22023'));
  assert.deepEqual(await read(GA),current);
 });
 await t.test('blank, overlong, control, bidi and markup names reject without appearance writes',async()=>{
  for(const name of ['', '   ', 'x'.repeat(33), 'Bad\nName', 'Bad\tName', 'Bad\u0085Name', '<b>Titus</b>', 'Titus\u200b', 'Titus\u202e'])
   await assert.rejects(()=>save(GA,name,{height:170},1),err('22023'));
  assert.deepEqual(await read(GA),current);
 });
 await t.test('server canonical defaults and numeric precision match the actual appearance module',async()=>{
  const appearance=require('../gladiator-appearance-v320.js');
  assert.deepEqual(defaults,appearance.normalize({}));
  for(const raw of [{weight:.234567,muscle:.123456,jaw:-.45678,nose:.9999,cheek:-.0016,skinTone:.77777},
                   {jaw:-.4565,nose:.4565,cheek:-.0005}]){
   const rows=await admin(()=>q('select ludus_appearance_private.normalize_v320($1) value',[JSON.stringify(raw)]));
   assert.deepEqual(rows[0].value,JSON.parse(JSON.stringify(appearance.normalize(raw))));
  }
 });
 await t.test('unicode codepoint limits and punctuation names survive round trip',async()=>{
  current=await save(GA,'𐌀'.repeat(32),{height:170,weight:0,muscle:1,skinTone:1,jaw:-1,nose:1,cheek:-1},1);
  assert.equal(Array.from(current.name).length,32);assert.equal(current.revision,2);
  current=await save(GA,"O'Rian — Çınar",{},2);assert.equal(current.name,"O'Rian — Çınar");assert.equal(current.revision,3);
 });
 await t.test('saved battle snapshots retain the old identity after later edits',async()=>{
  await admin(()=>q('insert into test_battle_snapshots values($1,$2)',[GA,JSON.stringify({gladiator:current.gladiator})]));
  const older=current;current=await save(GA,'New Name',{beard:'goatee'},3);
  const snapshot=await admin(async()=>(await q('select snapshot from test_battle_snapshots where gladiator_id=$1',[GA]))[0].snapshot);
  assert.equal(snapshot.gladiator.name,older.name);assert.deepEqual(snapshot.gladiator.appearance,older.appearance);
 });
 await t.test('ranked equipment envelope keeps cosmetics nested and checks party membership',async()=>{
  const room='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  await admin(()=>q('insert into ludus_ranked_party_private.members_v244 values($1,$2,$3),($1,$4,$5)',[room,A,GA,B,GB]));
  await admin(()=>q("insert into ludus_items values($1,$2,$3,'weapon','gladius',7,'main_hand')",[GC,A,GA]));
  await q("select set_config('test.party',$1,false)",[JSON.stringify({party:{id:room,members:[{user_id:A,gladiator_id:GA},{user_id:B,gladiator_id:GB}]}})]);
  const party=async()=>(await q("select public.ludus_ranked_party_v253('state') r"))[0].r;
  const result=await party(),member=result.party.members[0];
  assert.deepEqual(Object.keys(member.appearance).sort(),['gladiator','items']);
  assert.equal(member.appearance.gladiator.name,current.name);
  assert.deepEqual(member.appearance.gladiator.appearance,current.appearance);
  assert.equal(member.appearance.gladiator.appearance_revision,current.revision);
  assert.equal(member.appearance.items[0].model,'gladius');assert.equal(member.appearance.items[0].enhancement,7);
  assert.equal(member.appearance.gladiator.owner_id,undefined,'full private row is not exposed to teammates');
  assert.equal(result.party.members[1].appearance.gladiator.name,'Marcus','authorized party member visible');
  await identity(A,true);await assert.rejects(party,/Önce hesabına giriş yap/);
  await identity(GC);await assert.rejects(party,/Takım üyeliği doğrulanamadı/);await identity(A);
 });
 await t.test('existing asset-lock triggers are respected and roll back both fields',async()=>{
  await admin(()=>db.exec(`create function public.test_existing_lock() returns trigger language plpgsql as $$begin if old.clan_roster_id is not null or old.market_listing_id is not null then raise exception 'Existing asset lock';end if;return new;end;$$;
   create trigger test_existing_asset_lock before update on public.ludus_gladiators for each row execute function public.test_existing_lock();`));
  await admin(()=>q('update ludus_gladiators set clan_roster_id=$1 where id=$2',[GC,GA]));
  const locked=await read(GA);await assert.rejects(()=>save(GA,'Locked Edit',{hair:'long'},4),/Existing asset lock/);assert.deepEqual(await read(GA),locked);
 });
 await t.test('public endpoints are invoker-only and private mutation helper has bounded execute grants',async()=>{
  const rows=await admin(()=>q("select n.nspname,p.proname,p.prosecdef,has_function_privilege('anon',p.oid,'EXECUTE') anon,has_function_privilege('authenticated',p.oid,'EXECUTE') authenticated from pg_proc p join pg_namespace n on n.oid=p.pronamespace where p.proname in ('ludus_save_gladiator_appearance_v320','ludus_gladiator_appearance_v320','save_v320','normalize_v320')"));
  for(const row of rows){assert.equal(row.anon,false);if(row.nspname==='public'){assert.equal(row.prosecdef,false);assert.equal(row.authenticated,true);}else if(row.proname==='normalize_v320'){assert.equal(row.prosecdef,false);assert.equal(row.authenticated,false);}else{assert.equal(row.prosecdef,true);assert.equal(row.authenticated,true);}}
 });
});
