/* V301: prepared enemy assets for the future single-player Story mode.
 * This module has no arena hooks, network requests, rewards or encounter schedule.
 */
(function(root){
 'use strict';
 const definitions=Object.freeze([
  Object.freeze({
   key:'hoplite',name:'Hoplite',mode:'story',
   file:'assets/armor-v301/hoplite_story.glb',
   report:'assets/armor-v301/hoplite-story-report.json',
   ready:true,rigVerified:true,
   encounterAssigned:false,
   source:Object.freeze({
    title:'Hoplite Warrior',author:'Casey DeDore',
    url:'https://sketchfab.com/3d-models/hoplite-warrior-62d5291dd0454cb28a29a37056a59013',
    license:'CC-BY-4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/'
   })
  })
 ]);
 function eligible(context){
  return context?.mode==='story' && context.singlePlayer===true &&
   !context.ranked && !context.naval && !context.pit;
 }
 function list(context){return eligible(context)?definitions.filter(row=>row.ready&&row.rigVerified):[];}
 function get(key,context){return list(context).find(row=>row.key===key)||null;}
 const api=Object.freeze({version:301,campaignAvailable:false,definitions,eligible,list,get});
 root.StoryEnemyAssetsV301=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
