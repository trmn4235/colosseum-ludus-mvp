/* Execute the production weekly SQL against isolated Postgres (PGlite). */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { PGlite } = require(process.env.LUDUS_PGLITE_MODULE || '@electric-sql/pglite');
const migration = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261128220000_weekly_statistics_v297.sql'), 'utf8');
async function main() {
 const db = new PGlite();
 const q = async (s, a=[]) => (await db.query(s,a)).rows;
 const scalar = async (s,a=[]) => (await q(s,a))[0].v;
 const uid = randomUUID(), other = randomUUID();
 try {
  await db.exec(`
   set timezone='UTC';
   create role anon;create role authenticated;create role service_role;
   create schema auth;create function auth.uid()returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   create table public.ludus_accounts(user_id uuid primary key,username text,ludus_name text,gold bigint not null default 0,diamonds int not null default 0,stones_version int not null default 0);
   create table public.ludus_gladiators(id uuid primary key,owner_id uuid not null,name text);
   create table public.ludus_clans(id uuid primary key,name text);
   create table public.ludus_clan_members(user_id uuid primary key,clan_id uuid);
   create table public.ludus_stone_catalog(family text,stone_id int,primary key(family,stone_id));
   create table public.ludus_stones(owner_id uuid,family text,stone_id int,quantity int,primary key(owner_id,family,stone_id));
   insert into public.ludus_stone_catalog values('sapphire',1),('sapphire',2),('emerald',1),('ruby',1);
   create schema ludus_career_private;
   create function ludus_career_private.number(j jsonb)returns numeric language sql immutable as $$select case when jsonb_typeof(j)='number' then greatest(0,least(1000000000,j::text::numeric))end$$;
   create table ludus_career_private.battles(id uuid primary key,gladiator_id uuid not null,mode text,won bool,stats jsonb,finished_at timestamptz);
  `);
  await db.exec(migration);
  const activation = await scalar('select activated_at::text v from ludus_weekly_private.settings_v297');
  await db.exec(migration); // re-apply must not restart eligibility or drop events
  assert.equal(await scalar('select activated_at::text v from ludus_weekly_private.settings_v297'),activation);
  assert.equal(await scalar("select ludus_weekly_private.week_start_v297('2026-11-30 00:00:59.999+03')::text v"),'2026-11-22 21:01:00+00');
  assert.equal(await scalar("select ludus_weekly_private.week_start_v297('2026-11-29 21:01:00+00')::text v"),'2026-11-29 21:01:00+00');
  await q('insert into ludus_accounts(user_id,username,ludus_name)values($1,$2,$3),($4,$5,$6)',[uid,'owner','Aquila',other,'other','Fortis']);
  await q("select set_config('request.jwt.claim.sub',$1,false)",[uid]);
  const ids = Array.from({length:5},randomUUID);
  for (let i=0;i<ids.length;i++) await q('insert into ludus_gladiators values($1,$2,$3)',[ids[i],i===4?other:uid,['Lorenzo','Marcus','Cassius','Lucius','Gaius'][i]]);
  const add = async (g,won,damage=100,mode='solo20',extra={}) => {
   const id=randomUUID();await q('insert into ludus_career_private.battles values($1,$2,$3,$4,$5,clock_timestamp())',[id,g,mode,won,{kills:2,assists:1,alive:true,damage,damageTaken:40,...extra}]);return id;
  };
  await q("insert into ludus_career_private.battles values($1,$2,'solo20',true,'{}',now()-interval '100 days')",[randomUUID(),ids[0]]);
  assert.equal(await scalar('select count(*)::int v from ludus_weekly_private.events_v297'),0,'no retroactive source backfill');
  await add(ids[0],true,100);await add(ids[0],true,300); // 2 wins, average200
  await add(ids[1],true,500); // 1 win higher damage still second
  await add(ids[2],true,500); // equal tie receives SAME rank
  const sourceId=await add(ids[3],false,800);
  await add(ids[0],true,1000,'4x5');await add(ids[1],true,500,'4x5');await add(ids[4],true,0,'4x5');
  await add(ids[4],true,900,'4x5',{game_mode:'naval4x5'}); // excluded
  await add(ids[4],true,50,'survival'); // existing endless mode has no win outcome
  const read=async mode=>(await scalar('select public.ludus_weekly_stats_v297($1) v',[mode]));
  let data=await read('solo20');
  assert.deepEqual(data.rows.map(x=>[x.gladiator_name,x.rank,x.wins,x.matches,x.avg_damage]),[['Lorenzo',1,2,2,200],['Cassius',2,1,1,500],['Marcus',2,1,1,500],['Lucius',4,0,1,800]]);
  assert.equal(data.rows[0].kd,4);assert.equal(data.rows[0].kda,6);
  assert.equal(data.rows[0].avg_taken,40);assert.equal(data.rows[0].clan_name,null);
  assert.ok(data.rows.every(r=>!('owner_id'in r)),'private owner ID not exposed');
  assert.equal((await read('4x5')).rows[0].matches,1);
  assert.equal((await read('survival')).rows[0].wins,0);assert.equal((await read('survival')).rows[0].losses,0);
  assert.equal((await read('campaign')).available,false);assert.deepEqual((await read('campaign')).rows,[]);
  await assert.rejects(()=>read('multiplayer'),/Geçersiz oyun modu/);
  await assert.rejects(()=>q("select public.ludus_weekly_stats_v297('solo20',now()+interval '14 days')"),/Geçersiz hafta/);
  // Duplicate finish notification cannot count twice: archive ID already exists.
  await q("update ludus_career_private.battles set won=true where id=$1",[sourceId]);
  assert.equal((await read('solo20')).rows.find(x=>x.gladiator_name==='Lucius').wins,0);
  // A transfer or account rename cannot redirect already earned prize ownership.
  await q('update ludus_gladiators set owner_id=$1 where id=$2',[other,ids[0]]);
  assert.equal(await scalar('select owner_id::text v from ludus_weekly_private.events_v297 where gladiator_id=$1 limit 1',[ids[0]]),uid);
  // Place accepted events into a completed period in this isolated fixture.
  const week=data.week_start;
  const previous=await scalar('select ($1::timestamptz-interval \'7 days\')::text v',[week]);
  await q("update ludus_weekly_private.events_v297 set week_start=$1,recorded_at=$1::timestamptz+interval '1 hour'",[previous]);
  assert.equal(await scalar('select ludus_weekly_private.settle_v297() v'),7,'3 solo winners incl shared second + three team + one survival');
  assert.equal(await scalar('select ludus_weekly_private.settle_v297() v'),0,'retries issue no duplicate credits');
  assert.equal(await scalar('select gold::int v from ludus_accounts where user_id=$1',[uid]),3500);
  assert.equal(await scalar('select diamonds v from ludus_accounts where user_id=$1',[uid]),44);
  assert.equal(await scalar("select sum(quantity)::int v from ludus_stones where owner_id=$1 and family='sapphire'",[uid]),88);
  assert.equal(await scalar("select sum(quantity)::int v from ludus_stones where owner_id=$1 and family='emerald'",[uid]),88);
  assert.equal(await scalar("select sum(quantity)::int v from ludus_stones where owner_id=$1 and family='ruby'",[uid]),22);
  assert.equal(await scalar('select count(*)::int v from ludus_weekly_private.periods_v297'),3);
  assert.equal(await scalar('select count(*)::int v from ludus_weekly_private.awards_v297'),7);
  const archive=await scalar('select public.ludus_weekly_stats_v297($1,$2) v',['solo20',previous]);
  assert.equal(archive.rows.length,4);assert.deepEqual((await read('solo20')).rows,[],'new weekly period is empty while old rows preserved');
  await q("update ludus_accounts set ludus_name='Changed' where user_id=$1",[uid]);
  assert.equal((await scalar('select public.ludus_weekly_stats_v297($1,$2) v',['solo20',previous])).rows[0].ludus_name,'Aquila');
  // Missing telemetry stays unknown, no false zeros or ratios.
  await add(ids[4],false,10,'solo20',{damage:null,kills:null,assists:null,alive:null,damageTaken:null});
  const incomplete=(await read('solo20')).rows[0];
  for(const key of ['kills','deaths','assists','kd','kda','avg_damage','avg_taken'])assert.equal(incomplete[key],null,key);
  // A failing gem catalogue rolls back the entire period, including earlier credits.
  await q("update ludus_weekly_private.events_v297 set week_start=$1::timestamptz-interval '14 days' where gladiator_id=$2 and week_start=$1",[week,ids[4]]);
  await db.exec("delete from ludus_stone_catalog where family='ruby'");
  const money=await q('select user_id,gold,diamonds from ludus_accounts order by user_id');
  await assert.rejects(()=>q('select ludus_weekly_private.settle_v297()'),/taş kataloğu eksik/);
  assert.deepEqual(await q('select user_id,gold,diamonds from ludus_accounts order by user_id'),money);
  assert.equal(await scalar('select count(*)::int v from ludus_weekly_private.periods_v297'),3);
  // No anonymous reads or direct authenticated payout/ledger writes.
  assert.equal(await scalar("select has_function_privilege('anon','public.ludus_weekly_stats_v297(text,timestamptz)','execute') v"),false);
  assert.equal(await scalar("select has_function_privilege('authenticated','ludus_weekly_private.settle_v297()','execute') v"),false);
  assert.equal(await scalar("select has_table_privilege('authenticated','ludus_weekly_private.events_v297','insert') v"),false);
  await q("select set_config('request.jwt.claim.sub','',false)");
  await assert.rejects(()=>read(),/Hesabına giriş yap/);
  assert.ok(migration.includes("cron.schedule('ludus-weekly-v297','* * * * *'"));
  console.log('V297 weekly SQL: boundaries, source idempotency, rank/ties, mode isolation, archives, complete payouts, retry rollback and permissions passed.');
 } finally { await db.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
