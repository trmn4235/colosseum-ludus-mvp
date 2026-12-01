const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
function fixture(){
 const entries=new Map(),storage={getItem:key=>entries.get(key)||null,setItem:(key,value)=>entries.set(key,value),removeItem:key=>entries.delete(key)},c=vm.createContext({console,localStorage:storage});
 for(const file of ['story-season-v303.js','story-campaign-v303.js','story-results-v304.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),c);
 return {api:c.StoryResultsV304,campaign:c.StoryCampaignV303,season:c.StorySeasonV303,storage,c};
}
const ticket=(id=1,owner='player')=>({storyChapter:id,storyOwner:owner});

test('Win persists only this owner and Continue opens the actual next preparation chapter',()=>{
 const {api,campaign,season,storage}=fixture(),state=api.resolve({result:'win'},ticket());
 assert.equal(state.saved,true);assert.equal(state.chapter.id,1);assert.equal(state.next.id,2);assert.equal(state.next.title,season.get(2).title);
 assert.equal(api.continueHref(state),'savas.html?story=2&v=revision304');
 assert.equal(state.backHref,'savas.html?story=1&v=revision304');
 assert.equal(campaign.readProgress(storage,'player').completed.length,1);
 assert.equal(campaign.readProgress(storage,'another').completed.length,0);
 api.resolve({result:'win'},ticket());assert.equal(campaign.readProgress(storage,'player').completed.length,1);
});

test('Defeat keeps the current chapter unlocked and never advances or writes progress',()=>{
 const {api,campaign,storage}=fixture();let writes=0;storage.setItem=()=>writes++;
 const state=api.resolve({result:'loss'},ticket());
 assert.equal(state.won,false);assert.equal(state.next,null);assert.equal(state.final,false);assert.equal(writes,0);
 assert.equal(api.continueHref(state),'savas.html?story=1&v=revision304');
 assert.equal(campaign.canEnter(storage,'player',2),false);
});

test('Failed progress persistence disables Continue until an actual successful save retry',()=>{
 const {api,campaign,storage}=fixture(),write=storage.setItem;
 storage.setItem=()=>{throw Error('QuotaExceededError');};
 const failed=api.resolve({result:'win'},ticket());assert.equal(failed.saved,false);assert.equal(api.continueHref(failed),null);
 assert.equal(campaign.canEnter(storage,'player',2),false);
 storage.setItem=write;
 assert.equal(api.continueHref(failed),null,'changing storage alone does not imply a saved victory');
 const retry=api.resolve({result:'win'},ticket());assert.equal(retry.saved,true);assert.equal(api.continueHref(retry),'savas.html?story=2&v=revision304');
});

test('Read-back verifies persistence, and clicking rechecks cleared or changed owner progress',()=>{
 const {api,campaign,storage}=fixture(),write=storage.setItem;storage.setItem=()=>{};
 assert.equal(api.resolve({result:'win'},ticket()).saved,false,'a nonpersistent storage write is not a saved chapter');
 storage.setItem=write;const state=api.resolve({result:'win'},ticket());
 storage.removeItem(campaign.progressKey('player'));assert.equal(api.continueHref(state),null);
 campaign.complete(storage,'another',1,true);assert.equal(api.continueHref(state),null,'another owner cannot authorize Continue');
 const locked=api.resolve({result:'win'},ticket(8));assert.equal(locked.saved,false);assert.equal(api.continueHref(locked),null);
});

test('Final chapter completes the season without inventing chapter 201 or disabling the back route',()=>{
 const {api,campaign,storage}=fixture();for(let id=1;id<200;id++)campaign.complete(storage,'player',id,true);
 const state=api.resolve({result:'win'},ticket(200));
 assert.equal(state.final,true);assert.equal(state.saved,true);assert.equal(state.next,null);assert.equal(api.continueHref(state),null);
 assert.equal(state.backHref,'savas.html?story=200&v=revision304');assert.equal(campaign.readProgress(storage,'player').completed.length,200);
 const loss=api.resolve({result:'loss'},ticket(200));assert.equal(loss.final,false);assert.equal(api.continueHref(loss),'savas.html?story=200&v=revision304');
});

test('An unavailable localStorage getter still produces a recoverable unsaved victory',()=>{
 const {api,c}=fixture();Object.defineProperty(c,'localStorage',{get(){throw Error('SecurityError');}});
 const state=api.resolve({result:'win'},ticket());assert.equal(state.saved,false);assert.equal(api.continueHref(state),null);
});
