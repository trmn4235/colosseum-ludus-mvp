(function(root){
"use strict";
const manifest={
  "version": 299,
  "common": {
    "swing": [
      "combat/swing-1.mp3",
      "combat/swing-2.mp3",
      "combat/swing-3.mp3"
    ],
    "attack": [
      "combat/attack-breath-1.mp3",
      "combat/attack-breath-2.mp3",
      "combat/attack-breath-3.mp3"
    ],
    "hurt": [
      "combat/gladiator-hurt-1.mp3",
      "combat/gladiator-hurt-2.mp3",
      "combat/gladiator-hurt-3.mp3"
    ],
    "roll": [
      "combat/roll-1.mp3",
      "combat/roll-2.mp3"
    ],
    "flesh": [
      "combat/body-hit-1.mp3",
      "combat/body-hit-2.mp3",
      "combat/body-hit-3.mp3"
    ],
    "metal": [
      "combat/sword-clash-1.mp3",
      "combat/sword-clash-2.mp3",
      "combat/sword-clash-3.mp3"
    ],
    "shield": [
      "combat/shield-hit-1.mp3",
      "combat/shield-hit-2.mp3",
      "combat/shield-hit-3.mp3"
    ],
    "crowd": [
      "combat/crowd-loop.mp3"
    ],
    "cheer": [
      "combat/crowd-cheer-1.mp3",
      "combat/crowd-cheer-2.mp3"
    ]
  },
  "animals": {
    "lion": {
      "call": [
        "animals/lion-call-1.mp3",
        "animals/lion-call-2.mp3"
      ],
      "hurt": [
        "animals/lion-hurt-1.mp3"
      ]
    },
    "tiger": {
      "call": [
        "animals/tiger-call-1.mp3",
        "animals/tiger-call-2.mp3"
      ],
      "hurt": [
        "animals/tiger-hurt-1.mp3"
      ]
    },
    "jaguar": {
      "call": [
        "animals/jaguar-call-1.mp3",
        "animals/jaguar-call-2.mp3"
      ],
      "hurt": [
        "animals/jaguar-hurt-1.mp3"
      ]
    },
    "elephant": {
      "call": [
        "animals/elephant-call-1.mp3",
        "animals/elephant-call-2.mp3"
      ],
      "hurt": [
        "animals/elephant-hurt-1.mp3"
      ]
    },
    "boar": {
      "call": [
        "animals/boar-call-1.mp3",
        "animals/boar-call-2.mp3"
      ],
      "hurt": [
        "animals/boar-hurt-1.mp3"
      ]
    },
    "bear": {
      "call": [
        "animals/bear-call-1.mp3",
        "animals/bear-call-2.mp3"
      ],
      "hurt": [
        "animals/bear-hurt-1.mp3"
      ]
    }
  }
};
root.ArenaAudioManifestV299=manifest;
if(typeof module==="object"&&module.exports)module.exports=manifest;
})(typeof globalThis==="object"?globalThis:this);
