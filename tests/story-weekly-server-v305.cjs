'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {PGlite}=require(process.env.LUDUS_PGLITE_MODULE||'@electric-sql/pglite');
const root=path.resolve(__dirname,'..');
const migration=fs.readFileSync(path.join(root,'supabase/migrations',fs.readdirSync(root+'/supabase/migrations').find(n=>n.endsWith('_story_weekly_v305.sql'))),'utf8');

(async()=>{
 const db=new PGlite();let checks=0;
 try{
  await db.exec(`
   create role anon;create role authenticated;create schema auth;create schema ludus_private;create schema ludus_food_private;
   create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
   create table ludus_accounts(user_id uuid primary key,username text,ludus_name text,gold bigint not null default 0);
   create table ludus_gladiators(id uuid primary key,owner_id uuid,name text,class text,level int default 1,
    base_stats jsonb default '{}',overall numeric default 50,stat_version int default 46,
    status text default 'available',fatigue_value numeric default 0,training_ends_at timestamptz,injured_until timestamptz,
    clan_roster_id uuid,market_listing_id uuid);
   create table ludus_items(id uuid primary key,owner_id uuid,kind text,model text,enhancement int default 0,
    equipped_by uuid,equipped_slot text,locked_battle_id uuid,clan_roster_id uuid,clan_vault_id uuid,market_listing_id uuid,
    stat_version int default 10,natural_rule_version int default 2,natural_stats jsonb default '{}',natural_percentages jsonb default '{}',emeralds jsonb default '[]');
   create table ludus_battles(id uuid primary key,gladiator_id uuid,finished_at timestamptz);
   create function ludus_private.v7_settle(uuid) returns void language sql as $$select$$;
   create function ludus_food_private.combat_snapshot_v77(uuid) returns jsonb language sql as $$select '{"combat_morale":50,"combat_stamina_bonus":5}'::jsonb$$;
  `);
  await db.exec(migration);
  const q=async(sql,args=[])=>(await db.query(sql,args)).rows;
  const asAdmin=async fn=>{await db.exec('reset role');try{return await fn();}finally{await db.exec('set role authenticated');}};
  const identity=async(id,anonymous=false)=>{await q("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[id,JSON.stringify({is_anonymous:anonymous})]);};
  const A=randomUUID(),B=randomUUID(),C=randomUUID(),G=randomUUID(),GB=randomUUID(),W=randomUUID(),WB=randomUUID(),HELMET=randomUUID();
  for(const [id,name]of [[A,'Ludus Tırman'],[B,'Ludus İkinci'],[C,'Ludus Üçüncü']])await q('insert into ludus_accounts(user_id,username,ludus_name) values($1,$2,$2)',[id,name]);
  for(const [id,owner]of [[G,A],[GB,B]])await q("insert into ludus_gladiators(id,owner_id,name,class) values($1,$2,'Test','murmillo')",[id,owner]);
  for(const [id,owner,kind,model]of [[W,A,'weapon','gladius'],[WB,B,'weapon','gladius'],[HELMET,A,'helmet','gold']])
   await q('insert into ludus_items(id,owner_id,kind,model,enhancement) values($1,$2,$3,$4,7)',[id,owner,kind,model]);
  await identity(A);await db.exec('set role authenticated');
  const state=async()=>(await q('select ludus_story_state_v305() r'))[0].r;
  const start=async(stage=1,slots={main_hand:W},request=randomUUID(),gladiator=G)=>(await q('select ludus_story_start_v305($1,$2,$3,$4) r',[gladiator,stage,JSON.stringify(slots),request]))[0].r;
  const attempt=async id=>(await q('select ludus_story_attempt_v305($1) r',[id]))[0].r;
  const stats=(duration=2)=>({duration,damage:123.5,damageTaken:19,hits:4,kills:1,blocks:2,dodges:3,parries:1});
  const finish=async(id,won=true,report=stats())=>(await q('select ludus_story_finish_v305($1,$2,$3) r',[id,won,JSON.stringify(report)]))[0].r;
  const age=async(id,seconds=20)=>asAdmin(()=>q("update ludus_story_private.attempts_v305 set started_at=clock_timestamp()-$2*interval '1 second' where id=$1",[id,seconds]));
  let s=await state();assert.equal(s.highest_completed,0);assert.deepEqual(s.completed,[]);assert.equal(s.unlocked,1);assert.equal(s.cities.length,8);assert.equal(s.rank,null);assert.equal(s.cities[0].multiplier,1.18);checks++;
  await assert.rejects(()=>q('select * from ludus_story_private.progress_v305'),/permission denied/);
  await assert.rejects(()=>q("update ludus_accounts set gold=gold+5"),/permission denied/);
  await assert.rejects(()=>start(2),/Önce/);await assert.rejects(()=>start(201),/Geçerli/);checks++;
  await assert.rejects(()=>start(1,{main_hand:WB}),/Eşya/);
  await assert.rejects(()=>start(1,{main_hand:W,off_hand:W}),/iki yuvaya/);
  await assert.rejects(()=>start(1,{main_hand:HELMET}),/yuvaya/);
  await assert.rejects(()=>start(1,{forged:W}),/Geçersiz/);
  await assert.rejects(()=>start(1,{},randomUUID(),GB),/Gladyatör/);checks++;
  for(const field of ['locked_battle_id','clan_roster_id','clan_vault_id','market_listing_id']){
   await asAdmin(()=>q(`update ludus_items set ${field}=$2 where id=$1`,[W,randomUUID()]));
   await assert.rejects(()=>start(),/Eşya/);await asAdmin(()=>q(`update ludus_items set ${field}=null where id=$1`,[W]));
  }
  await asAdmin(()=>q('update ludus_items set equipped_by=$2 where id=$1',[W,GB]));await assert.rejects(()=>start(),/Eşya/);
  await asAdmin(()=>q('update ludus_items set equipped_by=null where id=$1',[W]));checks++;
  const request=randomUUID();let a=await start(1,{main_hand:W,helmet:HELMET},request);
  assert.equal(a.owner_id,A);assert.equal(a.mode,'4x5');assert.equal(a.city_id,'capua');assert.equal(a.champion_multiplier,1.18);
  assert.equal(a.snapshot.items.length,2);assert(a.snapshot.items.every(i=>i.enhancement===7));assert.equal(a.snapshot.gladiator.combat_stamina_bonus,5);
  assert.deepEqual(await start(1,{main_hand:W},request),a,'same request keeps its original snapshot');
  assert.deepEqual(await attempt(a.id),a);assert.equal((await state()).active_attempt,a.id);
  await assert.rejects(()=>start(2,{main_hand:W},request),/başka/);checks++;
  await identity(B);await assert.rejects(()=>finish(a.id),/bulunamadı/);await assert.rejects(()=>attempt(a.id),/bulunamadı/);await identity(A);checks++;
  const old=a;a=await start();assert.equal((await attempt(old.id)).receipt.cancelled,true);assert.equal((await finish(old.id)).denarius,0);
  assert.equal(await asAdmin(async()=>(await q('select count(*)::int n from ludus_story_private.attempts_v305 where owner_id=$1 and finished_at is null',[A]))[0].n),1);checks++;
  await age(a.id);
  for(const bad of [{...stats(),damage:-1},{...stats(),duration:9000},{...stats(),hits:'4'},{...stats(),damage:1e12}])
   await assert.rejects(()=>finish(a.id,true,bad),/istatisti|aralık/);
  await assert.rejects(()=>finish(a.id,true,stats(100)),/süresi/);checks++;
  // Legitimate one-hit duels below one second remain eligible; elapsed wall time is only an upper bound.
  let r=await finish(a.id,true,stats(.35));assert.equal(r.first_clear,true);assert.equal(r.denarius,5);assert.equal(r.balance,5);
  assert.equal(r.recognition_before,0);assert.equal(r.recognition_after,2);assert.deepEqual(r.completed,[1]);assert.equal(r.stats.damage,123.5);
  assert.deepEqual(await finish(a.id,false,{}),r,'receipt is immutable even if retry payload changes');checks++;
  a=await start(1);await age(a.id);let replay=await finish(a.id,true,stats(.2));assert.equal(replay.first_clear,false);assert.equal(replay.denarius,0);assert.equal(replay.recognition_gain,0);assert.equal(replay.balance,5);
  assert.equal((await state()).total_time_ms,200);a=await start(1);await age(a.id);await finish(a.id,true,stats(5));assert.equal((await state()).total_time_ms,200);checks++;
  a=await start(2);await age(a.id);r=await finish(a.id,false,{...stats(),alive:false});assert.equal(r.won,false);assert.equal(r.denarius,0);assert.equal(r.highest_completed,1);assert.equal(r.stats.alive,false);assert.equal((await state()).unlocked,2);checks++;
  a=await start(2);await asAdmin(()=>q("update ludus_story_private.attempts_v305 set expires_at=clock_timestamp()-interval '1 second' where id=$1",[a.id]));
  r=await finish(a.id);assert.equal(r.expired,true);assert.equal(r.accepted,false);assert.equal(r.won,false);assert.equal(r.denarius,0);assert.equal(r.unlocked,2);checks++;
  a=await start(2);await asAdmin(()=>q('update ludus_story_private.attempts_v305 set week_id=week_id-7 where id=$1',[a.id]));
  r=await finish(a.id);assert.equal(r.expired,true);assert.equal(r.denarius,0);assert.equal((await state()).unlocked,2);checks++;
  // Real RPC progression through all 200 stages; replaying stages cannot farm currency/recognition.
  for(let stage=2;stage<=200;stage++){
   a=await start(stage);await age(a.id);r=await finish(a.id,true,stats(2));
   assert.equal(r.denarius,5);assert.equal(r.highest_completed,stage);assert.equal(r.unlocked,Math.min(200,stage+1));
   if(stage===19){assert.equal(a.city_id,'ostia');assert.equal(r.recognition_before,0);assert.equal(r.recognition_after,2);}
   if(stage===190){assert.equal(a.city_id,'roma');assert.equal(a.champion_multiplier,1.5);}
  }
  s=await state();assert.equal(s.highest_completed,200);assert.equal(s.completed.length,200);assert.equal(s.gold,1000);assert.equal(s.unlocked,200);assert.equal(s.rank,1);assert.equal(s.cities[0].recognition,36);assert.equal(s.cities[7].recognition,52);checks++;
  a=await start(200);await age(a.id);r=await finish(a.id,true,stats(1));assert.equal(r.denarius,0);assert.equal(r.recognition_gain,0);assert.equal(r.balance,1000);checks++;
  // Ranking has stage priority, then cumulative BEST winning combat duration; ties share rank.
  await asAdmin(async()=>{
   await q('insert into ludus_story_private.progress_v305(owner_id,week_id,highest_completed,total_time_ms) values($1,$2,200,$3)',[B,s.week_id,(await state()).total_time_ms]);
   await q('insert into ludus_story_private.progress_v305(owner_id,week_id,highest_completed,total_time_ms) values($1,$2,199,1)',[C,s.week_id]);
  });
  let board=(await q('select ludus_story_leaderboard_v305() r'))[0].r;
  assert.equal(board.entries.length,3);assert.deepEqual(board.entries.map(e=>e.rank),[1,1,3]);assert.equal(board.self.rank,1);checks++;
  // A new week derives an empty route without deleting prior records or persistent recognition.
  await asAdmin(async()=>{
   await q('update ludus_story_private.progress_v305 set week_id=week_id-7 where owner_id=$1',[A]);
   await q('update ludus_story_private.clears_v305 set week_id=week_id-7 where owner_id=$1',[A]);
   await q('update ludus_story_private.attempts_v305 set week_id=week_id-7 where owner_id=$1',[A]);
  });
  s=await state();assert.equal(s.highest_completed,0);assert.equal(s.unlocked,1);assert.equal(s.gold,1000);assert.equal(s.cities[0].recognition,36);checks++;
  await asAdmin(()=>q("update ludus_story_private.recognition_v305 set points=99 where owner_id=$1 and city_id='capua'",[A]));
  a=await start();await age(a.id);r=await finish(a.id);assert.equal(r.denarius,5);assert.equal(r.recognition_after,100);assert.equal(r.recognition_gain,1);
  a=await start(2);await age(a.id);r=await finish(a.id);assert.equal(r.recognition_after,100);assert.equal(r.recognition_gain,0);checks++;
  await identity(A,true);await assert.rejects(state,/giriş/);await assert.rejects(()=>start(),/giriş/);await identity(A);
  await db.exec('reset role;set role anon');await assert.rejects(state,/permission denied/);await db.exec('reset role;set role authenticated');
  await identity(randomUUID());await assert.rejects(state,/giriş/);await identity(A);checks++;
  await asAdmin(async()=>{
   const boundaries=(await q("select ludus_story_private.week_v305('2026-11-29T20:59:59Z')::text before,ludus_story_private.week_v305('2026-11-29T21:00:00Z')::text after"))[0];
   assert.equal(boundaries.before,'2026-11-23');assert.equal(boundaries.after,'2026-11-30');
   const themes=await q("select ludus_story_private.state_v305($1,('2026-11-29T21:00:00Z'::timestamptz+n*interval '7 days'))->>'theme_index' i from generate_series(0,8)n",[A]);
   assert.deepEqual(themes.map(x=>Number(x.i)),[0,1,2,3,4,5,6,7,0]);
   assert.equal((await q("select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='ludus_story_private' and c.relkind='r' and c.relrowsecurity"))[0].n,4);
   assert.equal((await q('select enhancement from ludus_items where id=$1',[W]))[0].enhancement,7,'Story never mutates equipment');
   assert.equal((await q('select count(*)::int n from ludus_battles'))[0].n,0,'Normal battle rewards stay isolated');
  });checks++;
  console.log(`PASS V305 weekly server: ${checks} scenarios, all 200 authenticated stage settlements, one active attempt, immutable retries, 1000 denarius cap per weekly route, +2 persistent city recognition, 8-week themes, ranking best durations, owner/anonymous/gear isolation and week expiry.`);
 } finally {await db.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
