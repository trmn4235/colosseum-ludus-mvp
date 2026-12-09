/* Actual Male Muscle rig against the unchanged combat/contact assertions.
 * CPU scene graphs use placeholder images; browser V320 evidence covers pixels.
 * The legacy anatomy-rebasing/source-topology checks remain in V215 fixtures.
 */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {rigRuntime}=require('./performance-v84.cjs');
const {runClassCases}=require('./character-classes-v215.cjs');
const {runActionCases}=require('./character-actions-v215.cjs');
const {runGripCases}=require('./character-grip-v215.cjs');

let context,anchor;
const ready=(async()=>{
 const c=await rigRuntime('arena.html'),loads=[],load=c.ArenaAssetLoad;
 vm.runInContext(fs.readFileSync('gladiator-appearance-v320.js','utf8'),c);
 c.ArenaAssetLoad=async(name,...args)=>{loads.push(name);return load(name,...args);};
 await c.ImportedGladiator.load(()=>{});
 assert.ok(loads.includes('gladiator-male-muscle-v320.glb'),'combat suite must load the real new body');
 assert.ok(!loads.includes('gladiator-mobile-v217.glb'),'native load must not fall back to legacy geometry');
 context=c;
 // Keep a second actor alive, as in a battle. This shares the native body/armor
 // caches across independent cases without retaining any case's animated rig.
 anchor=c.ImportedGladiator.create(320000,'murmillo');
 assert.equal(anchor.gladiatorAppearance?.appearance.model,'male_muscle');
 assert.equal(anchor.bones.RightHand.userData.anatomy166,true);
 return c;
})();
test.after(()=>{if(context&&anchor)context.ImportedGladiator.dispose(anchor);});

for(const type of ['murmillo','thraex','hoplomachus','secutor','retiarius','provocator','scissor']){
 test('native '+type+': walk, moving guard, light/heavy attack and recovery at 15/30/60/120 FPS',async t=>{
  const c=await ready,report=runClassCases(c,{types:[type]});
  assert.equal(report.scenarios,64);assert.equal(report.maxRootError,0);
  t.diagnostic(JSON.stringify(report));
 });
}
test('native shield contacts/coverage and actual net release/return/cancellation clock',async t=>{
 const report=runActionCases(await ready);
 assert.equal(report.netChecks,11);assert.equal(report.netFrames,119);assert.equal(report.shieldCases,140);
 t.diagnostic(JSON.stringify(report));
});
test('native weapon handles, Scissor sleeve/pickup, dual attacks and Sica wrist limit',async t=>{
 const report=runGripCases(await ready);
 assert.equal(report.pickupChecks,2);assert.ok(report.scissorContacts>0&&report.sicaFrames>0);
 t.diagnostic(JSON.stringify(report));
});

for(const [label,appearance]of Object.entries({
 shortest:{height:170,weight:0,muscle:0,jaw:-1,nose:-1,cheek:-1,bodyType:'custom'},
 tallest:{height:186,weight:1,muscle:1,jaw:1,nose:1,cheek:1,bodyType:'custom'}
}))test('native '+label+' body keeps all class contacts, net/shield behavior and weapon grip',async t=>{
 const c=await ready,create=c.ImportedGladiator.create,expected=c.GladiatorAppearance.normalize(appearance);
 let created=0,shapeAnchor;
 c.ImportedGladiator.create=(...args)=>{
  args[4]=expected;const model=create(...args);created++;
  assert.equal(model.gladiatorAppearance?.appearance.height,expected.height);
  assert.equal(model.gladiatorAppearance?.appearance.weight,expected.weight);
  return model;
 };
 try{
  shapeAnchor=c.ImportedGladiator.create(320001,'murmillo');
  const classes=runClassCases(c,{rates:[30],directions:2}),actions=runActionCases(c,{rates:[30]}),grip=runGripCases(c,{rates:[30]});
  assert.equal(classes.scenarios,28);assert.equal(actions.shieldCases,35);assert.equal(grip.pickupChecks,2);
  assert.ok(created>70,'each assertion uses the selected native body');
  t.diagnostic(JSON.stringify({appearance:expected,created,classes,actions,grip}));
 }finally{if(shapeAnchor)c.ImportedGladiator.dispose(shapeAnchor);c.ImportedGladiator.create=create;}
});
