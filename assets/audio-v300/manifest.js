/* Additive V300 manifest. Keep the established V299 runtime name and asset base. */
(function(root){
 'use strict';
 const previous=root.ArenaAudioManifestV299||{};
 const path=file=>'../audio-v300/'+file;
 const animal=name=>({call:[path('animals/'+name+'-call-1.mp3'),path('animals/'+name+'-call-2.mp3')],hurt:[path('animals/'+name+'-hurt-1.mp3')]});
 const manifest={...previous,version:300,
  common:{...previous.common,
   bowDraw:[path('archer/bow-draw-1.mp3')],
   bowRelease:[path('archer/bow-release-1.mp3')],
   arrowFlight:[path('archer/arrow-flight-1.mp3')],
   arrowHit:[path('archer/arrow-hit-1.mp3')]
  },
  animals:{...previous.animals,rhino:animal('rhino'),hyena:animal('hyena'),crocodile:animal('crocodile')},
  levels:{...previous.levels,rhinoCall:.56,hyenaCall:.48,crocodileCall:.55,
   rhinoHurt:.46,hyenaHurt:.46,crocodileHurt:.46,bowDraw:.28,bowRelease:.55,arrowFlight:.24,arrowHit:.55}
 };
 root.ArenaAudioManifestV299=manifest;
 root.ArenaAudioManifestV300=manifest;
 if(typeof module==='object'&&module.exports)module.exports=manifest;
})(typeof globalThis==='object'?globalThis:this);
