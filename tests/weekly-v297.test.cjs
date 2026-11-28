'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {sorted,csv,formatted,normalise}=require('../weekly-stats-v297.js');
test('weekly award ranks stay attached when the player changes display sorting',()=>{
 const rows=[{rank:2,gladiator_name:'Marcus',wins:4,avg_damage:200},{rank:1,gladiator_name:'Lorenzo',wins:5,avg_damage:150}];
 assert.deepEqual(sorted(rows).map(r=>r.rank),[1,2]);
 assert.deepEqual(sorted(rows,'avg_damage',true).map(r=>r.rank),[2,1]);
 assert.deepEqual(rows.map(r=>r.rank),[2,1]);
});
test('missing historical metrics stay unknown and sort last in either direction',()=>{
 const rows=[{rank:1,kda:null},{rank:2,kda:4},{rank:3,kda:0}];
 assert.deepEqual(sorted(rows,'kda').map(r=>r.rank),[3,2,1]);
 assert.deepEqual(sorted(rows,'kda',true).map(r=>r.rank),[2,3,1]);
 assert.equal(formatted(null,'kills'),'—');assert.equal(formatted(0,'kills'),'0');assert.equal(formatted(2.5,'kda'),'2,50');
});
test('search uses Turkish case folding across gladiator, ludus and clan names',()=>{
 const rows=[{rank:1,gladiator_name:'İSMAİL',ludus_name:'Aquila',clan_name:'Invicta'},{rank:2,gladiator_name:'Lorenzo',ludus_name:'IŞIK',clan_name:'Roma'}];
 assert.equal(sorted(rows,'rank',false,'ismail')[0].rank,1);
 assert.equal(sorted(rows,'rank',false,'ışık')[0].rank,2);
 assert.equal(sorted(rows,'rank',false,' roma ')[0].rank,2);
});
test('Excel CSV uses BOM, CRLF and quotes fields, neutralising formulas in account names',()=>{
 const content=csv([{rank:1,gladiator_name:' =HYPERLINK("https://bad")',ludus_name:'+1+1',clan_name:'@SUM(A1)'}]);
 assert.ok(content.startsWith('\uFEFF'));assert.ok(content.includes('\r\n'));
 assert.ok(content.includes('"\' =HYPERLINK(""https://bad"")"'));
 assert.ok(content.includes('"\'+1+1"'));assert.ok(content.includes('"\'@SUM(A1)"'));
 assert.ok(content.includes('"Zafer";"Mağlubiyet";"Kill"'));
 assert.equal(content.split('\r\n').length,2);
});
test('RPC rows and weekly period contract preserve explicit zero values',()=>{
 const result={version:297,current_week:'2026-11-22T21:01:00Z',week_start:'2026-11-22T21:01:00Z',weeks:[{week_start:'2026-11-22T21:01:00Z'}],rows:[{rank:1,gladiator_name:'Lorenzo',clan_name:null,avg_damage:0,avg_taken:null}]};
 const data=normalise(result);assert.equal(data.rows[0].avg_damage,0);assert.equal(data.rows[0].clan_name,'—');assert.equal(data.rows[0].avg_taken,null);assert.equal(data.current_week,result.current_week);assert.deepEqual(data.weeks,result.weeks);
});
