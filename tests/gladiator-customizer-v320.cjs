/* Editor transaction tests: fixture normalization isolates UI state from asset/RPC tests. */
const test=require('node:test'),assert=require('node:assert/strict');
const {createState,cleanName,nameError}=require('../gladiator-customizer-v320.js');
const clone=v=>JSON.parse(JSON.stringify(v));
const defaults={version:1,model:'male_muscle',height:178,weight:.5,muscle:.65,bodyType:'athletic',jaw:0,nose:0,cheek:0,skinTone:.25,hair:'short',beard:'clean',brows:'natural',hairColor:'#34251e',beardColor:'#34251e'};
const appearance={normalize:value=>({...defaults,...clone(value||{})}),preset:(value,type)=>({...value,bodyType:type,...({slim:{weight:.2,muscle:.35},athletic:{weight:.5,muscle:.65},broad:{weight:.65,muscle:.9},stocky:{weight:.85,muscle:.55}}[type]||{})})};
function gladiator(id='g1',name='TITUS',revision=0){return {name,type:'murmillo',record:{id,name,appearance:clone(defaults),appearance_revision:revision,base_stats:{attack:50},hp:100}};}
function ready(editor){editor.previewReady(editor.state.previewRevision);}
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}

test('owned identity and a copied cosmetic payload persist only after preview success',async()=>{
 const fighter=gladiator(),before=clone(fighter),calls=[],saved=[];
 const editor=createState({appearance,save:async payload=>{calls.push(payload);payload.appearance.hair='bald';return {name:'MARCUS',appearance:payload.appearance,revision:1};},onSaved:(result,owner,payload)=>saved.push({result,owner,payload})});
 editor.open(fighter);editor.setName('  MARCUS   ');editor.setAppearance('hair','ponytail');
 assert.equal(await editor.save(),false);assert.equal(calls.length,0,'unseen model cannot be saved');
 ready(editor);assert.equal(await editor.save(),true);
 assert.equal(calls.length,1);assert.deepEqual(Object.keys(calls[0]).sort(),['appearance','expectedRevision','id','name']);
 assert.equal(calls[0].id,'g1');assert.equal(calls[0].expectedRevision,0);assert.equal(calls[0].name,'MARCUS');
 assert.equal(saved[0].owner,fighter);assert.equal(saved[0].payload.appearance.hair,'ponytail','a save adapter cannot rewrite the captured draft');
 assert.deepEqual(fighter,before,'editor never mutates account or combat records');assert.equal(editor.state.open,false);
});

test('cancel and reopening another gladiator discard draft without identity leakage',()=>{
 const a=gladiator('a','TITUS'),b=gladiator('b','LUCIUS'),calls=[];
 b.record.appearance.hair='curls';const editor=createState({appearance,save:payload=>calls.push(payload)});
 editor.open(a);editor.setName('UNSAVED');editor.setAppearance('height',186);const stale=editor.state.previewRevision;
 assert.equal(editor.close(),true);editor.open(b);editor.previewReady(stale);
 assert.equal(editor.state.ready,false,'closed model load cannot unlock another fighter');assert.equal(editor.state.name,'LUCIUS');assert.equal(editor.state.id,'b');assert.equal(editor.state.appearance.height,178);assert.equal(editor.state.appearance.hair,'curls');
 editor.close();editor.open(a);assert.equal(editor.state.name,'TITUS');assert.equal(editor.state.appearance.height,178);assert.deepEqual(calls,[]);
 assert.throws(()=>editor.open({name:'not owned'}),/kendi gladyatörlerinden/);
});

test('late preview results never replace current appearance readiness or errors',()=>{
 const editor=createState({appearance});editor.open(gladiator());const initial=editor.state.previewRevision;
 editor.setAppearance('beard','full');const changed=editor.state.previewRevision;
 editor.previewReady(initial);assert.equal(editor.state.ready,false);
 editor.previewFailed(changed,Error('Bağlantı kesildi'));assert.equal(editor.state.previewError,'Bağlantı kesildi');
 editor.previewReady(initial);assert.equal(editor.state.previewError,'Bağlantı kesildi');
 editor.previewReady(changed);assert.equal(editor.state.ready,true);assert.equal(editor.state.previewError,'');
 editor.setAppearance('hairColor','#211b18');assert.equal(editor.state.ready,false,'every appearance edit requires a matching preview');
 editor.previewFailed(changed,Error('old failure'));assert.equal(editor.state.previewError,'');
 const failed=editor.state.previewRevision;editor.previewFailed(failed,Error('model unavailable'));editor.retryPreview();assert.equal(editor.state.previewError,'');assert.equal(editor.state.ready,false);assert.notEqual(editor.state.previewRevision,failed);editor.previewReady(failed);assert.equal(editor.state.ready,false);ready(editor);assert.equal(editor.state.ready,true);
});

test('a pending save submits once and holds identity and revision stable',async()=>{
 const pending=deferred(),calls=[],editor=createState({appearance,save:payload=>{calls.push(payload);return pending.promise;}});
 editor.open(gladiator('a','TITUS',4));editor.setName('MARCUS');ready(editor);const saving=editor.save();
 assert.equal(editor.state.busy,true);assert.equal(editor.close(),false);assert.equal(editor.open(gladiator('b')),false);
 editor.setName('CHANGED');editor.setAppearance('weight',.9);editor.reset();editor.tab('face');
 assert.equal(await editor.save(),false);assert.equal(calls.length,1);assert.equal(editor.state.name,'MARCUS');assert.equal(editor.state.appearance.weight,.5);assert.equal(editor.state.tab,'identity');assert.equal(calls[0].expectedRevision,4);
 pending.resolve({name:'MARCUS',appearance:calls[0].appearance,revision:5});assert.equal(await saving,true);assert.equal(editor.state.open,false);assert.equal(editor.state.expectedRevision,5);
});

test('failed and stale-revision saves retain the exact draft for retry without account edits',async()=>{
 const fighter=gladiator('g1','TITUS',3),before=clone(fighter),calls=[],notifications=[];
 const editor=createState({appearance,save:async payload=>{calls.push(payload);if(calls.length===1){const error=Error('Görünüm başka yerde değişti.');error.code='40001';throw error;}return {name:payload.name,appearance:payload.appearance,revision:4};},onSaved:r=>notifications.push(r)});
 editor.open(fighter);editor.setName('LUCIUS');editor.setAppearance('nose',-.4);ready(editor);
 fighter.record.appearance_revision=9;assert.equal(await editor.save(),false);
 assert.equal(editor.state.open,true);assert.equal(editor.state.busy,false);assert.equal(editor.state.ready,true);assert.equal(editor.state.error,'Görünüm başka yerde değişti.');assert.equal(editor.state.name,'LUCIUS');assert.equal(editor.state.appearance.nose,-.4);assert.equal(calls[0].expectedRevision,3,'revision is captured when editor opens');assert.equal(notifications.length,0);
 assert.equal(await editor.save(),true);assert.deepEqual(calls[1],calls[0]);assert.equal(notifications.length,1);
 fighter.record.appearance_revision=3;assert.deepEqual(fighter,before);
});

test('preset and manual sliders preserve independent facial-hair color and reset to saved state',()=>{
 const editor=createState({appearance});editor.open(gladiator());
 editor.setAppearance('bodyType','broad');assert.equal(editor.state.appearance.weight,.65);assert.equal(editor.state.appearance.muscle,.9);
 editor.setAppearance('muscle',.4);assert.equal(editor.state.appearance.bodyType,'custom');assert.equal(editor.state.appearance.weight,.65);
 editor.setAppearance('hairColor','#211b18');editor.setAppearance('beardColor','#ded9d0');assert.equal(editor.state.appearance.hairColor,'#211b18');assert.equal(editor.state.appearance.beardColor,'#ded9d0');
 editor.reset();assert.deepEqual(editor.state.appearance,defaults);assert.equal(editor.state.ready,false);
 const exposed=editor.state;exposed.appearance.hair='bald';exposed.name='stolen';assert.equal(editor.state.name,'TITUS');assert.equal(editor.state.appearance.hair,'short');
});

test('name bounds count Unicode code points and reject controls or markup',async()=>{
 assert.equal(cleanName('  Mr.   Tırman  '),'Mr. Tırman');assert.equal(nameError('İĞÜŞÖÇ'), '');assert.equal(nameError('𐐀'.repeat(32)),'');assert.notEqual(nameError('𐐀'.repeat(33)),'');
 for(const name of ['', '   ', '<b>Titus</b>', 'Titus\u0000', 'Ti\nTus', 'Ti\u007fTus', 'Ti\u200bTus', 'Ti\u202eTus', 'Ti\ufeffTus'])assert.notEqual(nameError(name),'',JSON.stringify(name));
 const calls=[],editor=createState({appearance,save:p=>calls.push(p)});editor.open(gladiator());ready(editor);editor.setName('<TITUS>');assert.equal(await editor.save(),false);assert.equal(calls.length,0);assert.ok(editor.state.error);
});
