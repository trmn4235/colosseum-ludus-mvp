/* V304: authored 200-chapter local Story season. Player equipment is chosen freely.
 * No random weapon tutorial, account rewards or inventory grants are defined here.
 */
(function(root){
 'use strict';
 function freeze(value){if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
 const data=freeze({
 "title": "Magnus’un Yükselişi",
 "acts": [
  {
   "id": 1,
   "title": "Kumun Çağrısı",
   "briefing": "Ludus, ilk meydan okumaları kabul ederek Roma oyunlarında kendine bir yer açar."
  },
  {
   "id": 2,
   "title": "Kalkanların Sözü",
   "briefing": "Rakip luduslar tek kişilik düelloları bırakır; ilk takım anlaşmaları kurulur."
  },
  {
   "id": 3,
   "title": "Mavi Sancağın Gölgesi",
   "briefing": "Imperator’un seçmeleri, uzaktan saldıran birlikleri arenaya taşır."
  },
  {
   "id": 4,
   "title": "Ağın Ardındaki İsim",
   "briefing": "Gx birliklerinin birbirini tamamlayan savaş düzeni ortaya çıkar."
  },
  {
   "id": 5,
   "title": "Yüzüncü Oyun",
   "briefing": "Gösteri sahipleri bir yırtıcıyı korumalı avcı birliğiyle kumlara sürer."
  },
  {
   "id": 6,
   "title": "Kırık Antlaşma",
   "briefing": "İlk büyük zafer, iki güçlü komutanın arasındaki rekabeti açığa çıkarır."
  },
  {
   "id": 7,
   "title": "Kartalın Buyruğu",
   "briefing": "Legatus legionis, farklı silah ustalarını tek bir ordu gibi yönetir."
  },
  {
   "id": 8,
   "title": "Komutanların Hesabı",
   "briefing": "Victor ve Hoplite, ludusun son elemelerde kendi yolunu seçmesine yardım eder."
  },
  {
   "id": 9,
   "title": "Son Kapının Nöbeti",
   "briefing": "Beş Gx savaşçısının yolları şampiyonluk kapısında yeniden birleşir."
  },
  {
   "id": 10,
   "title": "Magnus’un Yükselişi",
   "briefing": "Son yirmi karşılaşma, ludusun Roma oyunlarındaki yerini belirler."
  }
 ],
 "presets": {
  "murmillo": {
   "label": "Murmillo muhafızı",
   "class": "murmillo",
   "slots": {
    "weapon": "gladius",
    "shield": "large",
    "helmet": "gold",
    "chest": "gladiator_chest",
    "gloves": "manica",
    "legs": "starter"
   }
  },
  "thraex": {
   "label": "Thraex düellocusu",
   "class": "thraex",
   "slots": {
    "weapon": "sica",
    "shield": "round",
    "helmet": "silver",
    "chest": "chest_plate",
    "gloves": "manica_leather",
    "legs": "starter"
   }
  },
  "hoplomachus": {
   "label": "Parma mızrakçısı",
   "class": "hoplomachus",
   "slots": {
    "weapon": "spear",
    "shield": "shield_parma",
    "helmet": "winged",
    "chest": "gladiator_chest",
    "gloves": "manica_segmented",
    "legs": "starter"
   }
  },
  "secutor": {
   "label": "Kapalı hat muhafızı",
   "class": "secutor",
   "slots": {
    "weapon": "gladius",
    "shield": "shield_viridis",
    "helmet": "steel_helmet",
    "chest": "chest_plate",
    "gloves": "shoulder_armor",
    "legs": "starter"
   }
  },
  "retiarius": {
   "label": "Ağlı Retiarius",
   "class": "retiarius",
   "slots": {
    "weapon": "trident",
    "shield": "net",
    "helmet": "winged",
    "chest": "gladiator_chest",
    "gloves": "manica_support",
    "legs": "starter"
   }
  },
  "provocator": {
   "label": "Ağır Provocator",
   "class": "provocator",
   "slots": {
    "weapon": "gladius",
    "shield": "shield_aquila",
    "helmet": "roman",
    "chest": "roman_chest",
    "gloves": "armor_shoulder",
    "legs": "starter"
   }
  },
  "scissor": {
   "label": "Kol bıçaklı Scissor",
   "class": "scissor",
   "slots": {
    "weapon": "gladius",
    "shield": "scissor",
    "helmet": "sylvain_helmet",
    "chest": "chest_plate",
    "gloves": "manica_segmented",
    "legs": "starter"
   }
  },
  "mace": {
   "label": "Zincirli gürz savaşçısı",
   "class": "murmillo",
   "slots": {
    "weapon": "mace",
    "shield": "shield_celtic",
    "helmet": "viking_helmet",
    "chest": "gladiator_chest",
    "gloves": "manica_lion",
    "legs": "starter"
   }
  },
  "hammer": {
   "label": "Çekiçli demir muhafız",
   "class": "provocator",
   "slots": {
    "weapon": "warhammer",
    "shield": "shield_dura",
    "helmet": "steel_helmet",
    "chest": "officer_chest_black",
    "gloves": "armor_shoulder",
    "legs": "starter"
   }
  },
  "axe": {
   "label": "Uzun baltalı öncü",
   "class": "murmillo",
   "slots": {
    "weapon": "halberd",
    "shield": "shield_azure",
    "helmet": "silver",
    "chest": "officer_chest",
    "gloves": "manica_support",
    "legs": "starter"
   }
  },
  "dura": {
   "label": "Dura kalkanlı muhafız",
   "class": "secutor",
   "slots": {
    "weapon": "heavy_mace",
    "shield": "shield_dura",
    "helmet": "roman",
    "chest": "roman_chest",
    "gloves": "manica_leather",
    "legs": "starter"
   }
  },
  "celtic": {
   "label": "Yeşil kalkanlı akıncı",
   "class": "thraex",
   "slots": {
    "weapon": "sica",
    "shield": "shield_celtic",
    "helmet": "viking_helmet",
    "chest": "chest_plate",
    "gloves": "shoulder_armor",
    "legs": "starter"
   }
  },
  "azure": {
   "label": "Mavi kalkanlı mızrakçı",
   "class": "hoplomachus",
   "slots": {
    "weapon": "spear",
    "shield": "shield_azure",
    "helmet": "silver",
    "chest": "officer_chest",
    "gloves": "manica_lion",
    "legs": "starter"
   }
  },
  "viridis": {
   "label": "Yeşil kule muhafızı",
   "class": "murmillo",
   "slots": {
    "weapon": "gladius",
    "shield": "shield_viridis",
    "helmet": "gold",
    "chest": "roman_chest",
    "gloves": "manica_support",
    "legs": "starter"
   }
  },
  "aquila": {
   "label": "Kartal kalkanlı seçkin",
   "class": "provocator",
   "slots": {
    "weapon": "heavy_mace",
    "shield": "shield_aquila",
    "helmet": "sylvain_helmet",
    "chest": "officer_chest_black",
    "gloves": "manica_segmented",
    "legs": "starter"
   }
  },
  "whip": {
   "label": "Kırbaçlı avcı",
   "class": "retiarius",
   "slots": {
    "weapon": "whip",
    "shield": "round",
    "helmet": "winged",
    "chest": "gladiator_chest",
    "gloves": "manica_leather",
    "legs": "starter"
   }
  },
  "trident": {
   "label": "Zırhlı trident ustası",
   "class": "hoplomachus",
   "slots": {
    "weapon": "trident_gladiator",
    "shield": "shield_parma",
    "helmet": "roman",
    "chest": "officer_chest",
    "gloves": "manica_lion",
    "legs": "starter"
   }
  },
  "officer": {
   "label": "Siyah zırhlı subay",
   "class": "provocator",
   "slots": {
    "weapon": "gladius",
    "shield": "large",
    "helmet": "roman",
    "chest": "officer_chest_black",
    "gloves": "armor_shoulder",
    "legs": "starter"
   }
  },
  "archer": {
   "label": "Sagittarius okçusu",
   "class": "retiarius",
   "slots": {
    "weapon": null,
    "shield": null,
    "helmet": "gold",
    "chest": "gladiator_chest",
    "gloves": "manica_leather",
    "legs": "starter"
   }
  },
  "javelin": {
   "label": "Ciritçi avcı",
   "class": "hoplomachus",
   "slots": {
    "weapon": "spear",
    "shield": "round",
    "helmet": "winged",
    "chest": "chest_plate",
    "gloves": "manica_support",
    "legs": "starter"
   }
  },
  "gx1": {
   "label": "Gx-1 · ağ ustası",
   "class": "retiarius",
   "slots": {
    "weapon": "trident_gladiator",
    "shield": "net",
    "helmet": "winged",
    "chest": "chest_plate",
    "gloves": "manica_leather",
    "legs": "starter"
   }
  },
  "gx2": {
   "label": "Gx-2 · can emen",
   "class": "murmillo",
   "slots": {
    "weapon": "gladius",
    "shield": "large",
    "helmet": "gold",
    "chest": "chest_plate",
    "gloves": "manica_leather",
    "legs": "starter"
   }
  },
  "gx3": {
   "label": "Gx-3 · alan baltası",
   "class": "murmillo",
   "slots": {
    "weapon": "halberd",
    "shield": "shield_viridis",
    "helmet": "winged",
    "chest": "chest_plate",
    "gloves": "manica_leather",
    "legs": "starter"
   }
  },
  "gx4": {
   "label": "Gx-4 · zırh kırıcı",
   "class": "retiarius",
   "slots": {
    "weapon": "heavy_mace",
    "shield": "shield_aquila",
    "helmet": "steel_helmet",
    "chest": "chest_plate",
    "gloves": "armor_shoulder",
    "legs": "starter"
   }
  },
  "gx5": {
   "label": "Gx-5 · tuzakçı",
   "class": "hoplomachus",
   "slots": {
    "weapon": "spear",
    "shield": "whip",
    "helmet": "winged",
    "chest": "chest_plate",
    "gloves": "manica_leather",
    "legs": "starter"
   }
  }
 },
 "chapters": [
  {
   "id": 1,
   "title": "İlk Adım",
   "act": 1,
   "briefing": "Ludusun adı ilk kez anons edilir. Aulus, tek kişilik açılış düellosunda yolunu keser.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "İlk hamlesini gör; kalkanının açık tarafına yönel.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 2,
   "title": "Eğri Kılıcın Yemini",
   "act": 1,
   "briefing": "Drusus, dünün galibiyetini tesadüf sayar ve meydan okumayı devralır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kısa seri bittikten sonra karşılık ver.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 3,
   "title": "Parma’nın Ardında",
   "act": 1,
   "briefing": "Titus, küçük kalkanıyla mesafeyi koruyarak seni sınamak ister.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Mızrağın ucunda oyalanma; yanından yaklaş.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 4,
   "title": "Kapalı Vizör",
   "act": 1,
   "briefing": "Varro kimliğini gizleyerek ludusun hakkında yayılan haberi test eder.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Savunma arasında açılan kısa boşlukları kullan.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 5,
   "title": "Ağın Gölgesi",
   "act": 1,
   "briefing": "Naso, rakip ludusun kaybettiği itibarı bir ağ atışıyla geri almayı amaçlar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağ elinden çıkarken yana yuvarlan.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 6,
   "title": "İki Kişilik Söz",
   "act": 1,
   "briefing": "Aulus önceki düelloya saygı duyar ve rakip ikiliye karşı seninle aynı safa geçer.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Takım arkadaşını iki rakibin arasında bırakma.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 1
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 1
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 7,
   "title": "Kol Bıçağı",
   "act": 1,
   "briefing": "Celsus, kılıçtan çok sol kolundaki bıçakla tanınan yeni bir meydan okuyucudur.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Yakın mesafede onun sol elini de izle.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 8,
   "title": "Bronz Ağırlık",
   "act": 1,
   "briefing": "Decimus, ludusun hafif dövüşçülerden fazlasını yenebildiğini görmek ister.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağır vuruşun hazırlığını cezalandır.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 9,
   "title": "Yeşil Motif",
   "act": 1,
   "briefing": "Kuzeyden gelen Vercus, ilk zaferini senin adın üzerinden kazanmak ister.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kalkanına düz vuruşları art arda harcama.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Vercus · Yeşil kalkan",
     "loadout": "celtic",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 10,
   "title": "Ortak Kum",
   "act": 1,
   "briefing": "Titus yardım teklif eder; Aulus ve Naso ilk ortak savunmalarını kurar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağ atıcısını baskılayıp mızrakçı arkadaşına alan aç.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 1
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 1
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 11,
   "title": "Kaplanın İlk İzi",
   "act": 1,
   "briefing": "Kaplan ve okçusu ilk av gösterisi için arenaya girer. Brannus bu kez zincirli gürzüyle yanında savaşır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kaplana odaklanırken okçunun atış çizgisini kontrol et.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Brannus · Zincirli gürz",
     "loadout": "mace",
     "upgrade": 1
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "tiger",
     "name": "Kaplan",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Avcı Okçu",
     "loadout": "archer",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 12,
   "title": "Dura’nın Muhafızı",
   "act": 1,
   "briefing": "Dorian, büyük oval kalkanını bir kapı gibi önüne kapatır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağır gürzün dönüşünü bekle, aynı çizgide kalma.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 13,
   "title": "Avcıların İkilisi",
   "act": 1,
   "briefing": "Drusus ile birlikte iki kontrol silahının kurduğu tuzağı bozman istenir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "İkiniz aynı hedefe çok yaklaşmayın.",
   "allies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 1
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 1
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 14,
   "title": "Mavi Kuşak",
   "act": 1,
   "briefing": "Marinus’un mızrağı ve mavi kalkanı, yeni bir ludusun ilk haberidir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kalkan tarafını dolaşırken mızrak ucunu takip et.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 15,
   "title": "Kulenin Gölgesi",
   "act": 1,
   "briefing": "Silvanus, uzun kalkanıyla geriye çekilmeni bekler.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Staminanı bitirmeden açısını değiştir.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 16,
   "title": "İkinci Söz",
   "act": 1,
   "briefing": "Varro, senin tarafına geçer; Celsus ile Drusus kısa menzilli bir ikili kurar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Takım arkadaşının önüne yığılma.",
   "allies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 1
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 1
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 17,
   "title": "Demir Çekiç",
   "act": 1,
   "briefing": "Ferrus, zırhına güvenen savaşçıların yenilebileceğini göstermeye gelir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekiç inerken yalnızca kalkana güvenme.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Ferrus · Savaş çekici",
     "loadout": "hammer",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 18,
   "title": "Uzun Sap",
   "act": 1,
   "briefing": "Cassian’ın çift baltası, ilk kez kumlarda seninle karşılaşır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Uzun savuruşun toparlanma anını kullan.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Cassian · Uzun balta",
     "loadout": "axe",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 19,
   "title": "Kartalın Habercisi",
   "act": 1,
   "briefing": "Decimus, kartal kalkanlı bir muhafızın kurduğu düelloya seninle birlikte çıkar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Mızrakçıyı kalkanlı ortağından ayır.",
   "allies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 1
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 1
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 20,
   "title": "İlk Sancak",
   "act": 1,
   "briefing": "Ludusunun ilk sancağı, üç rakip okulun ortak takımına karşı kazanılacaktır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağı boşa çıkarıp bir rakibe birlikte yüklenin.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 1
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 1
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 1
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 1
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 1
    }
   ]
  },
  {
   "id": 21,
   "title": "Yenilenen Ant",
   "act": 2,
   "briefing": "Titus yeni ittifakı korumak için yanında durur; Dorian iki kişilik hattı sınar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Dura kalkanını dolanırken yanındaki sica ustasını unutma.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 2
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 2
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 22,
   "title": "Kıyıdan Gelen Jaguar",
   "act": 2,
   "briefing": "Liman ludusu bir jaguarı ciritçinin desteğiyle sahaya sürer. Neptunus tridentiyle sana katılır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Jaguarla yakın dövüşürken ciritçiye açık bir hat bırakma.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Neptunus · Trident",
     "loadout": "trident",
     "upgrade": 2
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "jaguar",
     "name": "Jaguar",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Avcı Ciritçi",
     "loadout": "javelin",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 23,
   "title": "Kırbaç Mesafesi",
   "act": 2,
   "briefing": "Lentulus, mesafeyi senin yerine belirlemek isteyen ilk avcıdır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekiş hazırlığında açık bir yana yönel.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 24,
   "title": "Subayın Düellosu",
   "act": 2,
   "briefing": "Flavius, ludusun disiplinini siyah subay zırhıyla sınar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Savunmasını aceleyle kırmaya çalışma.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 25,
   "title": "Yan Yana",
   "act": 2,
   "briefing": "Celsus sana eşlik ederken kule kalkanı ve zincirli gürz birlikte ilerler.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Gürzçüyü kalın kalkanın arkasından çıkarmaya çalış.",
   "allies": [
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 2
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 2
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Brannus · Zincirli gürz",
     "loadout": "mace",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 26,
   "title": "İlk Ok",
   "act": 2,
   "briefing": "Sagittarius, yeni oyunların yalnızca yakın dövüş olmadığını gösterir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Yay gerildiğinde yana kaç; mesafeyi adım adım kapat.",
   "allies": [],
   "enemies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 27,
   "title": "Ciritçinin Çemberi",
   "act": 2,
   "briefing": "Velox, cirit atışıyla seni çevresinde koşturmaya çalışır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Atış çizgisinden çıktıktan sonra yaklaş.",
   "allies": [],
   "enemies": [
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 28,
   "title": "Kalkan ve Yay",
   "act": 2,
   "briefing": "Aulus sana yeniden katılır; okçu bu kez bir kule muhafızının korumasındadır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Biriniz kalkanı tutarken diğeri okçuya yol arasın.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 2
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 2
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 29,
   "title": "Çapraz Uçlar",
   "act": 2,
   "briefing": "Naso ağını senin için kaldırır; karşıda iki farklı mızrak tehdidi vardır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Cirit atıcısına baskı kurarken yakın mızrağın önünde kalma.",
   "allies": [
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 2
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 2
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 30,
   "title": "Üçlü Hat",
   "act": 2,
   "briefing": "Üç okul, yeni ludusun takım savaşına hazır olmadığını iddia eder.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Aynı rakibi sıkıştırın; hattı tek başına delme.",
   "allies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 2
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 2
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 2
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 2
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 31,
   "title": "Ağ Ustasının Daveti",
   "act": 2,
   "briefing": "Gx-1, sıradan ağcıların kaybettiği itibar için özel bir düello ister.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağdan kaçınmak, üstündeki zırhtan daha önemlidir.",
   "allies": [],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 32,
   "title": "Ustanın Yanındaki",
   "act": 2,
   "briefing": "Gx-1, bu kez çevik bir kılıççıyla geri döner.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağa yakalanmadan iki rakibin arasını aç.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 2
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 33,
   "title": "Dost Okçu ve Yaban Domuzu",
   "act": 2,
   "briefing": "Sagittarius ile Celsus senin tarafında yer alır. Karşılarında yaban domuzu, okçu ve ciritçiden oluşan av birliği vardır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Yaban domuzunu takip ederken iki uzak saldırıyı da gözden kaçırma.",
   "allies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 2
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 2
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "boar",
     "name": "Yaban Domuzu",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Avcı Okçu",
     "loadout": "archer",
     "upgrade": 2
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Avcı Ciritçi",
     "loadout": "javelin",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 34,
   "title": "Çekiç ve Sica",
   "act": 2,
   "briefing": "Decimus ile ağır ve çevik iki farklı tehdide karşı çıkarsın.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekiççiyi oyalarken çevik rakibi yalnız bırakma.",
   "allies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 2
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Ferrus · Savaş çekici",
     "loadout": "hammer",
     "upgrade": 2
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Vercus · Yeşil kalkan",
     "loadout": "celtic",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 35,
   "title": "Mavi ve Yeşil",
   "act": 2,
   "briefing": "Marinus, kule kalkanlı muhafız ile trident ustasına karşı senin tarafındadır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Trident ucunu kule kalkanının dışına çek.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 2
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 2
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Neptunus · Trident",
     "loadout": "trident",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 36,
   "title": "Ağların Düğümü",
   "act": 2,
   "briefing": "Gx-1, iki korumayla ilk takım düzenini sahaya çıkarır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Önce yakalama tehdidini azaltın.",
   "allies": [
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 2
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 2
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 2
    },
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 37,
   "title": "Hoplite’ın Çağrısı",
   "act": 2,
   "briefing": "Yolcu Hoplite, ludusun adını duymuş ve kendi kalkanıyla sınamak istemiştir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Mızrak mesafesini oku; kontrolsüz koşma.",
   "allies": [],
   "enemies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 38,
   "title": "Eski Yol Arkadaşı",
   "act": 2,
   "briefing": "Hoplite, düellodan sonra iki subay muhafızına karşı yanında savaşır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Hoplite’ın tuttuğu hedefin açık yanına git.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 2
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 2
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 39,
   "title": "Çift Tehdit",
   "act": 2,
   "briefing": "Velox ciritleriyle destek verir; karşı okçu gürzçünün arkasına sığınır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Müttefik ciritçinin görüşünü kapatma.",
   "allies": [
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 2
    }
   ],
   "enemies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 2
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Brannus · Zincirli gürz",
     "loadout": "mace",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 40,
   "title": "Kalkanların Sözü",
   "act": 2,
   "briefing": "İttifakın ilk büyük sınavında Gx-1, üç ayrı meslekten savaşçıyı yönetir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Dağılmadan okçunun ateş çizgisini bozun.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 2
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 2
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 2
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 2
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 2
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 2
    }
   ]
  },
  {
   "id": 41,
   "title": "Mavi Davetiye",
   "act": 3,
   "briefing": "Mavi sancaklı seçmeler başlar; Marinus seni ilk kapıda bekler.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Mızrağını boşa çıkarıp yana geç.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 42,
   "title": "Seçmenin Oku",
   "act": 3,
   "briefing": "Drusus ile seçmelere girersin; okçunun önünü kartal muhafızı kapatır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kalkanlı rakibi döndürerek okçuyu açığa çıkar.",
   "allies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 43,
   "title": "Kumda İki İz",
   "act": 3,
   "briefing": "Bir sica ustası ile kırbaçlı avcı, sayıca üstün oldukları düelloyu alır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "İkisini aynı görüş açısında tut.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 44,
   "title": "Sırtlanın Ardındaki Cirit",
   "act": 3,
   "briefing": "Dorian kalkanıyla yanındadır; sırtlan ve ciritçisi ikili düzeninizi bozmaya çalışır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Sırtlanı karşılarken ciritçinin yaklaşma yönünü izle.",
   "allies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "hyena",
     "name": "Sırtlan",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Avcı Ciritçi",
     "loadout": "javelin",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 45,
   "title": "Victor’un İlk Sınavı",
   "act": 3,
   "briefing": "Victor, seçmelerdeki ününü sana karşı kullanmak ister.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Yandan yaklaşmasını izle; saldırı bittikten sonra vur.",
   "allies": [],
   "enemies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 46,
   "title": "Hızlı İttifak",
   "act": 3,
   "briefing": "Victor, üçlü bir rakip grubuna karşı seninle bir sınava girer.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ciritçiyi baskılarken Victor’un çevirdiği hedefe yaklaş.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 3
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 47,
   "title": "Demir ve Mavi",
   "act": 3,
   "briefing": "Marinus ile Decimus, ağır hattın koruduğu okçuyu devirmek için sana katılır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağır iki rakibi tek açıdan karşılamayın.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Ferrus · Savaş çekici",
     "loadout": "hammer",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 3
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 48,
   "title": "Sessiz Vizör",
   "act": 3,
   "briefing": "Scissor ile Secutor konuşmadan ortak bir düello teklif eder.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Sol el saldırısını ve kalkan itişini birlikte izle.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 49,
   "title": "İkinci Gx",
   "act": 3,
   "briefing": "Gx-2, yaralarının her isabetle kapanmasıyla tanınan bir Murmillo’dur.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Boş yere hasar takasına girme.",
   "allies": [],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 50,
   "title": "Kanlı Kalkan",
   "act": 3,
   "briefing": "Naso, Gx-2’nin yanındaki kule muhafızını ayırman için ağını hazırlar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Önce iki rakibin desteğini birbirinden kopar.",
   "allies": [
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 51,
   "title": "Ciritli Seçme",
   "act": 3,
   "briefing": "Titus ile Velox, iki uzak tehdidin bulunduğu seçmeye eşlik eder.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Atış çizgilerini tek bir yerde üst üste toplama.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 3
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 3
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 3
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 52,
   "title": "Gürzlerin Günü",
   "act": 3,
   "briefing": "Drusus ile iki farklı gürz taşıyan rakibi karşılaman gerekir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Her ikisinin savuruş ritmi aynı değildir.",
   "allies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Brannus · Zincirli gürz",
     "loadout": "mace",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 53,
   "title": "Dört Kalkan",
   "act": 3,
   "briefing": "Dört kalkanlı rakip, birliğinizin birbirini koruyup koruyamadığını ölçer.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Bir kanadı birlikte zorlayın.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 54,
   "title": "Baltanın Arkasındaki Ok",
   "act": 3,
   "briefing": "Celsus ile uzun baltanın koruduğu okçuyu yakalamak için çıkarsın.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Baltanın geniş açısında birlikte durmayın.",
   "allies": [
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Cassian · Uzun balta",
     "loadout": "axe",
     "upgrade": 3
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 55,
   "title": "Mavi Sancağın Ayısı",
   "act": 3,
   "briefing": "Imperator’un seçmelerinde bir ayı, okçu ve ciritçiyle salınır. Marinus ile Varro senin hattını tutar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ayının yakın baskısı sırasında uzaktaki destekçilere açık verme.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "bear",
     "name": "Ayı",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Avcı Okçu",
     "loadout": "archer",
     "upgrade": 3
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Avcı Ciritçi",
     "loadout": "javelin",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 56,
   "title": "Mavi Birliğin Açığı",
   "act": 3,
   "briefing": "Hoplite, Imperator’un ciritçi desteğini kesmek için yanında yer alır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Komutanı oyalarken ciritçiye yaklaşacak yol bul.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 3
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 57,
   "title": "Üç Uçlu Tuzak",
   "act": 3,
   "briefing": "Ağ, kırbaç ve atılan ciritler farklı mesafeleri tehdit eder.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Birbirinizden kopmadan çekiş alanından uzak durun.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Neptunus · Trident",
     "loadout": "trident",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 3
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 58,
   "title": "Seçkinlerin Hesabı",
   "act": 3,
   "briefing": "Victor ile iki subay muhafızının arkasındaki okçuyu devirmek zorundasın.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Hız avantajını kullanıp okçunun yerini daralt.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 3
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 59,
   "title": "Ağ ve Can",
   "act": 3,
   "briefing": "Gx-1’in tuttuğu hedefi Gx-2 iyileşmek için kullanmak ister.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağ tehdidini boşa çıkarmadan toplu hücum etme.",
   "allies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 3
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 60,
   "title": "Mavi Sancağın Kararı",
   "act": 3,
   "briefing": "Mavi seçmenin son maçında iki özel rakip, bir muhafız ve ciritçiyle birleşir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Okçunu koruyup rakip destekçileri sırayla azalt.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 3
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 3
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 3
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 3
    },
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 3
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 3
    }
   ]
  },
  {
   "id": 61,
   "title": "Kapıdaki Söylenti",
   "act": 4,
   "briefing": "Gx birliğinin iki yakın dövüşçüsü, taşıdıkları haberin ardından kapıyı tutar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kırbacın çektiği yere Scissor’ın gelişini izle.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 4
    }
   ]
  },
  {
   "id": 62,
   "title": "Uzun Baltanın Sahibi",
   "act": 4,
   "briefing": "Gx-3, uzun çift baltasını tek bir hedef için bile geniş savurur.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Önündeki yakın yayı boşaltıp yanına çık.",
   "allies": [],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 63,
   "title": "Dağılma Emri",
   "act": 4,
   "briefing": "Titus ile Aulus’a aynı yerde yığılmamaları söylenir; Gx-3 bunu beklemektedir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Üç kişi aynı baltalı hedefin önünde durmayın.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 4
    }
   ]
  },
  {
   "id": 64,
   "title": "Okçunun Borcu",
   "act": 4,
   "briefing": "Sagittarius önceki seçmenin borcunu ödemek için yanında kalır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Onu mızrakçıdan korurken kalkanlıya açı ver.",
   "allies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Vercus · Yeşil kalkan",
     "loadout": "celtic",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 4
    }
   ]
  },
  {
   "id": 65,
   "title": "Kalkan Kıran",
   "act": 4,
   "briefing": "Gx-4, tek bir isabetin ekipmanı değiştirebileceğini göstermek için çağrılır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kalkanına güvenip darbeyi bilerek alma.",
   "allies": [],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 66,
   "title": "Kırılan Hattın Gergedanı",
   "act": 4,
   "briefing": "Decimus ile Celsus yanına geçer. Gx-5 ve ciritçi, gergedanın çevresindeki tehlikeli alanı kullanır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Gergedandan uzaklaşırken Gx-5’in çekiş hattına girme.",
   "allies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "rhino",
     "name": "Gergedan",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Avcı Ciritçi",
     "loadout": "javelin",
     "upgrade": 4
    }
   ]
  },
  {
   "id": 67,
   "title": "Tuzakçının Adı",
   "act": 4,
   "briefing": "Gx-5, kırbacı ve mızrağıyla beşinci özel savaşçı olarak ortaya çıkar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekiş menziline düşünmeden girme.",
   "allies": [],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 68,
   "title": "Altı Saniye",
   "act": 4,
   "briefing": "Gx-5, iki destekçisinin önüne çektiği hedefe saldırı emri verir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekilirsen altı saniye savunma ve kaçışa öncelik ver.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Brannus · Zincirli gürz",
     "loadout": "mace",
     "upgrade": 4
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 4
    }
   ]
  },
  {
   "id": 69,
   "title": "Askerlerin Karşılığı",
   "act": 4,
   "briefing": "Varro ile Dorian, uzun silahlarla kurulan baskıya kalkan hattı oluşturur.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Bir arkadaşının arkasına tamamen saklanıp sıkışma.",
   "allies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Cassian · Uzun balta",
     "loadout": "axe",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 4
    }
   ]
  },
  {
   "id": 70,
   "title": "Beşlinin İlk İkilisi",
   "act": 4,
   "briefing": "Hoplite, ağ ile geniş balta açısının aynı hedefte birleştiğini fark eder.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Yakalanan hedefin yanında kümelenme.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 71,
   "title": "Can ile Demir",
   "act": 4,
   "briefing": "Victor, Gx-2 ile Gx-4’ün ortak düellosuna seninle çıkar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Zırh kıran isabetleri engellemek için konumunu koru.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 72,
   "title": "Kırbaçlı Koridor",
   "act": 4,
   "briefing": "Okçu ile Drusus seni desteklerken Gx-5 bir kule muhafızı ve trident ustasıyla gelir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekileceğin noktayı görmeden ileri atılma.",
   "allies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Neptunus · Trident",
     "loadout": "trident",
     "upgrade": 4
    }
   ]
  },
  {
   "id": 73,
   "title": "Ağın Koruyucuları",
   "act": 4,
   "briefing": "Gx-1’in arkasındaki okçu, ağdan kurtulmayı bekleyenleri hedefler.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Dura kalkanını döndürüp ağcının üstüne baskı kurun.",
   "allies": [
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 4
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 4
    }
   ]
  },
  {
   "id": 74,
   "title": "Baltaya Karşı Mızrak",
   "act": 4,
   "briefing": "Titus ve Velox, geniş baltayı farklı mesafelerden karşılamayı dener.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Cirit çizgisinden çıkarken baltaya yaklaşma.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 4
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Vercus · Yeşil kalkan",
     "loadout": "celtic",
     "upgrade": 4
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 4
    }
   ]
  },
  {
   "id": 75,
   "title": "Kırık Kartal",
   "act": 4,
   "briefing": "Gx-4, kartal kalkanlı muhafızın önünde rakibin zırhını parçalar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Muhafıza takılı kalmadan Gx-4’ün açısını daraltın.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 4
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 4
    }
   ]
  },
  {
   "id": 76,
   "title": "Dört Meslek",
   "act": 4,
   "briefing": "Victor’un ekibi, subay, baltacı, ağcı ve ciritçiden kurulu bir kadroyla karşılaşır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Önce en zayıf destek bağlantısını koparın.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 4
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Cassian · Uzun balta",
     "loadout": "axe",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 4
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 4
    }
   ]
  },
  {
   "id": 77,
   "title": "Timsahın Çekiş Hattı",
   "act": 4,
   "briefing": "Varro ile Celsus seni destekler. Timsaha eşlik eden Gx-5, okçunun önüne hedef çekmeye çalışır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekişten kaçarken timsahla arandaki mesafeyi koru.",
   "allies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "crocodile",
     "name": "Timsah",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Avcı Okçu",
     "loadout": "archer",
     "upgrade": 4
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 78,
   "title": "İyileşen Ön Hat",
   "act": 4,
   "briefing": "Gx-2 önde, çekiççi yanında, okçu arkada savaşmayı tercih eder.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Gx-2’ye ücretsiz isabet fırsatı vermeyin.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Ferrus · Savaş çekici",
     "loadout": "hammer",
     "upgrade": 4
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 4
    }
   ]
  },
  {
   "id": 79,
   "title": "Üç Gx’in Sözü",
   "act": 4,
   "briefing": "Üç özel savaşçı ilk kez bir araya gelir; çekme, ağ ve alan vuruşu birleşir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Bir yakalama boşa çıktığında güvenli hedefe odaklanın.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 4
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 80,
   "title": "Gizli Birliğin Yüzü",
   "act": 4,
   "briefing": "Gx birliğinin bütün planı görünür olur; komutanları geçmek için ortak hareket gerekir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Destekçileri azaltıp özel rakipleri ayrı tutun.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 4
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 4
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 4
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 4
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 4
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 4
    }
   ]
  },
  {
   "id": 81,
   "title": "Yüzüncü Oyuna Doğru",
   "act": 5,
   "briefing": "Büyük gösterinin elemelerinde kule muhafızı ciritçiye yol açar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Atıcının çizgisine yan açıdan yaklaş.",
   "allies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 5
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 82,
   "title": "Avcıların Seçmesi",
   "act": 5,
   "briefing": "Naso ile iki uzak atıcıya karşı çıkarsın; yeni gösterinin avcıları bunlardır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "İkisini tek doğrultuda tutmaya çalış.",
   "allies": [
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 5
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 83,
   "title": "Bronz Geçit",
   "act": 5,
   "briefing": "Dorian ile Decimus, üç uzun ve çevik rakibin ortak hattına karşı durur.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Mızrak ve trident uçları arasında zikzak yapma.",
   "allies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Vercus · Yeşil kalkan",
     "loadout": "celtic",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Neptunus · Trident",
     "loadout": "trident",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 84,
   "title": "Subayın Emirleri",
   "act": 5,
   "briefing": "Flavius, okçu ve ciritçi desteğiyle ilerlemeni durdurmaya çalışır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Bir atıştan kaçınca diğer atıcıyı da kontrol et.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 5
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 5
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 85,
   "title": "Gx-5’in Avcıları",
   "act": 5,
   "briefing": "Hoplite ile Gx-5’in okçuyla kurduğu çekme tuzağını dağıtman gerekir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekişi boşa çıkarıp okçuya yaklaş.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 86,
   "title": "Demirlerin Çarpışması",
   "act": 5,
   "briefing": "Ferrus, iki ağır kalkanın karşısında seninle aynı safta dövüşür.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "İkiniz tek kalkan üzerinde kilitlenmeyin.",
   "allies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Ferrus · Savaş çekici",
     "loadout": "hammer",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 87,
   "title": "Yakın Takip",
   "act": 5,
   "briefing": "Victor ile Drusus, seni sürekli yakında tutmak isteyen üç rakibi karşılar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kontrol silahını kullananı görüşünden çıkarma.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 88,
   "title": "Filin Gölgesinde",
   "act": 5,
   "briefing": "Sagittarius ile Titus, fil ve iki avcıdan oluşan gösteri birliğine karşı yanında durur. Rakip okçu ile ciritçi filin arkasından baskı kurar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Filin hücumundan çıkarken iki atıcının konumunu yeniden kontrol et.",
   "allies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "elephant",
     "name": "Fil",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Avcı Okçu",
     "loadout": "archer",
     "upgrade": 5
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Avcı Ciritçi",
     "loadout": "javelin",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 89,
   "title": "Kartalın Önünde",
   "act": 5,
   "briefing": "Hoplite ve Aulus, subayın iki ağır korumayla kurduğu hattı kırmaya çalışır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Gürzçünün savuruşu sırasında kanat değiştir.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Brannus · Zincirli gürz",
     "loadout": "mace",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 90,
   "title": "Gösteri Provası",
   "act": 5,
   "briefing": "Victor ile okçu, baltacının Dura kalkanıyla korunduğu provaya çağrılır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Dost okçunun atış alanını açık bırak.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 5
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 5
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 91,
   "title": "Kırbacın İki Yanı",
   "act": 5,
   "briefing": "Gx-5, iki çevik kılıççıyla birlikte çektiği hedefe yüklenir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekilirsen ikisini aynı tarafta tutacak yöne kaç.",
   "allies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Vercus · Yeşil kalkan",
     "loadout": "celtic",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 92,
   "title": "Üç Kalkanın Ardında",
   "act": 5,
   "briefing": "Üç kalkanlı rakip ağcıyı korur; takımın onları uzaktan ayırmayı dener.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağın geldiği boşluğu daraltın, kalkanlara yığılmayın.",
   "allies": [
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 5
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 93,
   "title": "Can Borcu",
   "act": 5,
   "briefing": "Gx-2’nin yanında bu kez siyah zırhlı Flavius yer alır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Subayı ayırmadan iki rakiple hasar takası yapma.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 94,
   "title": "Kırıcı ve Okçu",
   "act": 5,
   "briefing": "Gx-4, arkasındaki iki atıcının yaklaşan hedefe çalışmasını bekler.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Atıcılara giderken kırıcıyı arkanda serbest bırakma.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 5
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 95,
   "title": "Avcı Başının Düellosu",
   "act": 5,
   "briefing": "Gx-5 büyük gösteriden önce bir ciritçiyi yanına alarak avcıların başı olarak meydan okur.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kırbacı boşaltmadan mızrak menziline girme.",
   "allies": [],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 96,
   "title": "Mavi Onay",
   "act": 5,
   "briefing": "Imperator gösteriye katılacak ekibi seçmek için son bir sınav koyar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Okçuyu zorlayıp komutanın destek hattını böl.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 5
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Neptunus · Trident",
     "loadout": "trident",
     "upgrade": 5
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 97,
   "title": "Ağların Son Sınavı",
   "act": 5,
   "briefing": "İki Gx, bir ağcı ve Secutor, gösteri öncesi son yakalama birliğini kurar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "İki ağ tehdidinin sırayla gelmesini bekle.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 5
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 98,
   "title": "Kapı Muhafızlarının Takımı",
   "act": 5,
   "briefing": "Dört ağır muhafız, yüzüncü oyuna açılan temsilî kapıyı savunur.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Bir kanada sayısal üstünlük kurun.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 5
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 99,
   "title": "Gösterinin Eşiği",
   "act": 5,
   "briefing": "Son insan elemelerinde iki Gx ile iki atıcı birlikte savaşır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Baltanın önünden uzaklaşıp atıcıların açısını kapatın.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 5
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 5
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 5
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 100,
   "title": "Yüzüncü Oyun: Aslan",
   "act": 5,
   "briefing": "Aslan, bir okçu ve ciritçiyle birlikte salınır. Hoplite ile Velox bu nadir av karşılaşmasında yanındadır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Aslanın saldırısından kaçarken atış çizgilerine dönme.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 5
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 5
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "lion",
     "name": "Aslan",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 5
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 5
    }
   ]
  },
  {
   "id": 101,
   "title": "Zaferin Bedeli",
   "act": 6,
   "briefing": "Gösteriden sonra Flavius, ludusun hak ettiği payı düelloyla tartışmaya açar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Uzun savunma savaşında staminanı koru.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 102,
   "title": "Kırılan Söz",
   "act": 6,
   "briefing": "Aulus yanında kalır; Decimus ile kartal muhafızı karşı safa geçmiştir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "İki ağır rakibi tek çizgide tut.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 103,
   "title": "Victor’un Uyarısı",
   "act": 6,
   "briefing": "Victor, kopan antlaşmanın arkasında Gx-1’in birliği olduğunu söyler.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağ atışını boşa çıkarıp Scissor’ın yakın tehdidini azalt.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 104,
   "title": "Mavi Haberciler",
   "act": 6,
   "briefing": "Mavi birliğin habercileri konuşma yerine takım düellosunu seçer.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Okçuya ulaşmadan mızrakların arasına girme.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Neptunus · Trident",
     "loadout": "trident",
     "upgrade": 6
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 105,
   "title": "Kara Komutan",
   "act": 6,
   "briefing": "Legatus legionis ilk kez doğrudan ortaya çıkar ve bir düello talep eder.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kara zırhın hızını gördükten sonra karşılık ver.",
   "allies": [],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 106,
   "title": "Komutanın Gölgesi",
   "act": 6,
   "briefing": "Legatus, ciritçi desteğiyle tekrar gelir; Hoplite yanında yerini alır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ciritçinin çizgisini komutandan uzak tut.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 6
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 107,
   "title": "Yanlış Saf",
   "act": 6,
   "briefing": "Varro ve Naso, eski subayın Gx-2 ile aynı safta olduğunu görür.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Gx-2’nin iyileşmesine uzun açıklar verme.",
   "allies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 6
    },
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 108,
   "title": "Kumun Tanıkları",
   "act": 6,
   "briefing": "İki atıcın, üç çevik rakibin baskısı altında tanıklıklarını korumaya çalışır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Atıcıların üzerine gelen kırbacı önce karşıla.",
   "allies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 6
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Vercus · Yeşil kalkan",
     "loadout": "celtic",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 109,
   "title": "İkiye Bölünen Kartal",
   "act": 6,
   "briefing": "Kartal muhafızı bu kez senin yanında; eski birlik ikiye ayrılmıştır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Subayı ve kule kalkanını birbirinden uzaklaştır.",
   "allies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 110,
   "title": "Eski Rakip, Yeni Dost",
   "act": 6,
   "briefing": "Gx-1 geçici olarak senin safına katılır; Gx-3 bunu ihanet sayar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Dost ağının tuttuğu hedefe baltanın önünden yaklaşma.",
   "allies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 111,
   "title": "Aslana Karşı Gx-3",
   "act": 6,
   "briefing": "Gx-3 ve Titus senin takımına katılır. Aslan, Gx-5 ve ciritçi kırılan antlaşmanın ardından yeni bir sınav olur.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Gx-3’ün alan vuruşuna yaklaşan rakipleri izlerken Gx-5’in çekişinden sakın.",
   "allies": [
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "lion",
     "name": "Aslan",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Avcı Ciritçi",
     "loadout": "javelin",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 112,
   "title": "Geri Dönen Mavi",
   "act": 6,
   "briefing": "Imperator, Legatus ile yaptığın düellonun ardından seni yeniden sınar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Komutanın baskısında gereksiz vuruş harcama.",
   "allies": [],
   "enemies": [
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 113,
   "title": "Çifte Menzil",
   "act": 6,
   "briefing": "Victor ile biri yakın, ikisi uzak üç farklı menzil tehdidine çıkarsın.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Atış sırasında hareketini değiştirmeyi unutma.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Neptunus · Trident",
     "loadout": "trident",
     "upgrade": 6
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 6
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 114,
   "title": "Kırılan Zırhlar",
   "act": 6,
   "briefing": "Gx-4, çekiççi ve ağır kalkanla birlikte zırha güveneni arar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kalkanın dayanıklılığına güvenerek baskı altında kalma.",
   "allies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Ferrus · Savaş çekici",
     "loadout": "hammer",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 115,
   "title": "Çekişin Sonu",
   "act": 6,
   "briefing": "Gx-5 yanında ikinci bir kırbaççı ve mızrakçıyla hedefini seçer.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Bir çekişten kaçtıktan sonra ikinci kırbacı kontrol et.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 6
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 116,
   "title": "Bir Günlük Barış",
   "act": 6,
   "briefing": "Imperator, Legatus ile hesabını senin yanında görmeye karar verir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Komutanlar çarpışırken çevik desteği ayrı tut.",
   "allies": [
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 117,
   "title": "Sessiz İki El",
   "act": 6,
   "briefing": "Celsus ile Drusus, farklı el silahları taşıyan üç rakiple karşılaşır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağ atıcısını kalkanlı savaşçının arkasında serbest bırakma.",
   "allies": [
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Brannus · Zincirli gürz",
     "loadout": "mace",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 118,
   "title": "Sancağın Borcu",
   "act": 6,
   "briefing": "İki özel dost ve ciritçi, sancağın borcunu kapatmak için seninle çıkar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Atıcı baskısını azaltmadan ağır hatta yığılmayın.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 6
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 6
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 6
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 6
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 119,
   "title": "İhanetin Ağı",
   "act": 6,
   "briefing": "Gx-1, eski birliğinin üç üyesiyle yüzleşmek için yardım ister.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kontrol etkileri peş peşe gelmeden bir destekçiyi düşürün.",
   "allies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 6
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 120,
   "title": "Kırık Antlaşmanın Sonu",
   "act": 6,
   "briefing": "Legatus’un antlaşması son takım karşılaşmasında çözülür.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Önce destekçiyi ayırın; komutanları aynı açıdan karşılamayın.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 6
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 6
    },
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 6
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 6
    },
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 6
    }
   ]
  },
  {
   "id": 121,
   "title": "Kartal Yeniden Kalkar",
   "act": 7,
   "briefing": "Legatus’un muhafızları dağılan birliği yeniden toplamak için kapıya gelir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ciritçiyi kalkanın arkasında rahat bırakma.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 122,
   "title": "Gx-5 ile Kaplan Avı",
   "act": 7,
   "briefing": "Gx-5 bu kez senin tarafındadır; Decimus da yanınıza geçer. Kaplan, okçu ve ciritçi karşı hattı kurar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Gx-5’in yaklaştırdığı rakibe birlikte baskı yap; kaplanın konumunu unutma.",
   "allies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "tiger",
     "name": "Kaplan",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Avcı Okçu",
     "loadout": "archer",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Avcı Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 123,
   "title": "Komutanın Okları",
   "act": 7,
   "briefing": "Hoplite ve okçun, Legatus’un iki atıcılı birlik düzenini karşılar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Müttefik okçuyu koruyarak düşman atış çizgilerini boz.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 124,
   "title": "Beş Kalkan",
   "act": 7,
   "briefing": "Kartal oyunlarında beş farklı kalkan bir araya gelir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Bir kanadı zorlarken diğer kanattaki dostları yalnız bırakma.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Vercus · Yeşil kalkan",
     "loadout": "celtic",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 125,
   "title": "Demir Yemin",
   "act": 7,
   "briefing": "Gx-4 ile Flavius, kırılan antlaşmayı hatırlatır; Decimus senin yanında saf tutar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Savunmayı yalnız blokla kurma; konum değiştir.",
   "allies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 126,
   "title": "Kan ve Kartal",
   "act": 7,
   "briefing": "Gx-2 iki ağır korumanın arasında yeniden öne çıkar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Yanındaki korumaları döndürüp isabet fırsatlarını azalt.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 127,
   "title": "Mızrakların Dansı",
   "act": 7,
   "briefing": "Titus ve Neptunus ile Hoplite’ın yönettiği mızrak ağırlıklı seçmeye girersin.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Her ucun menzilini ayrı takip et.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Neptunus · Trident",
     "loadout": "trident",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 128,
   "title": "Avcıların Dönüşü",
   "act": 7,
   "briefing": "Gx-5, Dura muhafızı ve okçuyla bu kez insan rakipleri avlamaya gelir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekiş yönündeki ağır kalkanı önceden gör.",
   "allies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 129,
   "title": "Kırbaç ve Çelik",
   "act": 7,
   "briefing": "Celsus, kırbaç, kalkan ve ciridin aynı düelloda birleştiğini görür.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Uzak atıştan kaçarken kırbaç menziline düşme.",
   "allies": [
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 130,
   "title": "Kartalın Üç Pençesi",
   "act": 7,
   "briefing": "Legatus, alan baltası ve zırh kırıcıyı aynı takımda görevlendirir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "İki yakın tehdit arasında durmadan açı değiştirin.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 7
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 131,
   "title": "Ağ Ustasının Borcu",
   "act": 7,
   "briefing": "Gx-1, senin tarafında kalan borcunu Gx-2’nin birliğine karşı öder.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağ desteğini kullanıp okçuyu baskılayın.",
   "allies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 132,
   "title": "Kalkanın Dışında",
   "act": 7,
   "briefing": "İki çevik dost, üç ağır rakibin dış yanlarını zorlar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Dar aralığa birlikte girmeyin.",
   "allies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Vercus · Yeşil kalkan",
     "loadout": "celtic",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Ferrus · Savaş çekici",
     "loadout": "hammer",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 133,
   "title": "Komutanların Jaguarı",
   "act": 7,
   "briefing": "Legatus’un gösteri birliğinde jaguar, Gx-5 ve okçu vardır. Victor ile Hoplite bu üçlüye karşı seninle savaşır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Gx-5’in çekişiyle jaguarın yakınına düşmemek için mesafeni koru.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 7
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "jaguar",
     "name": "Jaguar",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Avcı Okçu",
     "loadout": "archer",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 134,
   "title": "Yalnız Trident",
   "act": 7,
   "briefing": "Neptunus, kalabalık savaşların ardından tek düelloda itibarını arar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Uzun menzil karşısında kısa ve kontrollü giriş yap.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Neptunus · Trident",
     "loadout": "trident",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 135,
   "title": "İkinci Zincir",
   "act": 7,
   "briefing": "Brannus ile Aulus, üç kontrol silahının oluşturduğu düğümü çözer.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağdan kaçarken kırbaç ve kol bıçağına yaklaşma.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Brannus · Zincirli gürz",
     "loadout": "mace",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 136,
   "title": "Altı Saniyelik Hat",
   "act": 7,
   "briefing": "Gx-5’in çektiği hedef, Gx-2 ve iki destekçinin önünde kalır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çağrı süresince kaçış yönünü dostlarına doğru seç.",
   "allies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 137,
   "title": "Subayların Hesabı",
   "act": 7,
   "briefing": "Flavius, eski komutanına kartal muhafızının önünde hesap sorar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kalkanlı desteği komutandan ayır.",
   "allies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 138,
   "title": "Yeşil Duvar",
   "act": 7,
   "briefing": "Victor’un küçük birliği beş kişilik karışık kalkan hattına karşı çıkar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Okçunun yerini daraltıp bir kanatta üstünlük kur.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Vercus · Yeşil kalkan",
     "loadout": "celtic",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 139,
   "title": "Kırılan Buyruk",
   "act": 7,
   "briefing": "Hoplite ve Gx-1, Legatus’un son baskı emrini kesmek için birleşir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "İki ağın kime yöneldiğini izleyin.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 140,
   "title": "Kartalın Kararı",
   "act": 7,
   "briefing": "Kartal oyunlarının son maçında üç Gx ve bir komutan birlikte yer alır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Atıcıyı devreden çıkarıp geniş baltanın önünde dağınık durun.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 7
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 7
    },
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 141,
   "title": "Yeni Elemeler",
   "act": 8,
   "briefing": "Hoplite, son elemeler için tek düelloyla yeniden anlaşma teklif eder.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Mızrağın ucuna sabit kalma.",
   "allies": [],
   "enemies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 142,
   "title": "Victor’un Ortağı",
   "act": 8,
   "briefing": "Victor, Imperator ile Celsus’un kurduğu ikiliye karşı seni seçer.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çevik desteği komutanın yanında serbest bırakma.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 143,
   "title": "İki Sancağın Oku",
   "act": 8,
   "briefing": "Mavi birlik kendi okçusuyla gelir; seninki Titus tarafından korunur.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "İki okçunun ateş çizgisini aynı yerde toplama.",
   "allies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 144,
   "title": "Geçitteki Yaban Domuzu",
   "act": 8,
   "briefing": "Dorian ile ikili olarak kumlara çıkarsın. Yaban domuzu ve ciritçi geçit gösterisinin rakipleridir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Dorian’ın tuttuğu rakibi izle; ciritçinin rahat atış yapmasına izin verme.",
   "allies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "boar",
     "name": "Yaban Domuzu",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Avcı Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 145,
   "title": "Gx-3’ün Rövanşı",
   "act": 8,
   "briefing": "Gx-3 ile Neptunus rövanş için birleşir; Hoplite uzun silahlarını dengelemek için yanına gelir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Önündeki yakın yaydan yana çık.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Neptunus · Trident",
     "loadout": "trident",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 146,
   "title": "Rövanşın Tanıkları",
   "act": 8,
   "briefing": "Aulus ve Drusus, iki atıcının izlediği baltalı rövanşta yanında durur.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Atıştan kaçarken baltanın önüne yığılmayın.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 147,
   "title": "Mızrak Sözü",
   "act": 8,
   "briefing": "Hoplite ile Velox, Victor’un trident ve okçuyla kurduğu takıma çıkar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Victor’un yan hareketini ve okçuyu birlikte izle.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Neptunus · Trident",
     "loadout": "trident",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 148,
   "title": "Kalkanı Bırakmayanlar",
   "act": 8,
   "briefing": "Üç ağır rakip, Decimus ile Aquila’nın savunma disiplinini sınar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Staminanı tek bir kalkanı zorlayarak tüketme.",
   "allies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 149,
   "title": "Canın Sınırı",
   "act": 8,
   "briefing": "Gx-4, Gx-2’nin iyileşen hattını kırmak için bu kez senin yanında yer alır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Dost kırıcıya alan bırakıp çekiççiyi ayrı tut.",
   "allies": [
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Ferrus · Savaş çekici",
     "loadout": "hammer",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 150,
   "title": "Komutanın Çifti",
   "act": 8,
   "briefing": "İki komutan, sayıca az ama ağır bir takım olarak karşına çıkar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Okçunun desteğini koruyarak komutanları ayır.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 7
    },
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 151,
   "title": "Ağlı Önlem",
   "act": 8,
   "briefing": "Hoplite ile Aulus, iki farklı yakalama ustasına karşı seni destekler.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağ ile kırbacın arka arkaya gelebileceğini unutma.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 152,
   "title": "Sica Birliği",
   "act": 8,
   "briefing": "Çevik arkadaşların, dört ağır rakiple dolu bir elemeye girer.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Geniş savuruşları bekleyip aynı kanatta toplanın.",
   "allies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Vercus · Yeşil kalkan",
     "loadout": "celtic",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Ferrus · Savaş çekici",
     "loadout": "hammer",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 153,
   "title": "Okçunun Sözü",
   "act": 8,
   "briefing": "Sagittarius, Gx-5’in ciritçiyle kurduğu tuzağa karşı son kez yanında kalır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekiş boşa çıktığında atıcıya baskı kur.",
   "allies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 154,
   "title": "Yabancının Kalkanı",
   "act": 8,
   "briefing": "Hoplite, Imperator’un mavi birliğine karşı sayıca az bir düelloyu kabul eder.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Uzun menzilli rakipleri düz çizgide kovalamayın.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 155,
   "title": "Kara Hattın Sırtlanı",
   "act": 8,
   "briefing": "Victor ile Decimus yanında kalır. Sırtlan, Gx-5 ve okçu son elemelerde sizi birbirinizden ayırmaya çalışır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Gx-5’e yaklaşırken sırtlanı ve okçunun atış çizgisini aynı anda takip et.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "hyena",
     "name": "Sırtlan",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Avcı Okçu",
     "loadout": "archer",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 156,
   "title": "Ağ ve Çekiç",
   "act": 8,
   "briefing": "Gx-1 ile Celsus, iki ağır silahın koruduğu okçuyu yakalamaya çalışır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağ tuttuğunda kalan rakibin savuruşunu izle.",
   "allies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Ferrus · Savaş çekici",
     "loadout": "hammer",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 157,
   "title": "İki Gx, İki Yol",
   "act": 8,
   "briefing": "Victor ile Hoplite, can emen kılıç ve geniş baltayı ayrı yönlerden karşılar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Gx-2 ile hasar takası yaparken Gx-3’e yaklaşma.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 7
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 158,
   "title": "Komutanların Şahidi",
   "act": 8,
   "briefing": "Aulus ve iki atıcı, iki komutanın son ortak seçmesine tanıklık eder.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Dost atıcıların önünü açık tut.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 7
    },
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 159,
   "title": "Hesabın Eşiği",
   "act": 8,
   "briefing": "Gx-1 eski birliğiyle yeniden yüzleşir; iki özel dost seni yalnız bırakmaz.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekişe yakalanan dostun çevresine yığılmayın.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 7
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 160,
   "title": "Komutanların Hesabı",
   "act": 8,
   "briefing": "Son elemede iki komutan ile iki Gx ve kartal muhafızı birleşir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Destek atışlarını koruyup ağır rakipleri sırayla ayırın.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 7
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 7
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 7
    },
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 161,
   "title": "Son Kapı",
   "act": 9,
   "briefing": "Aulus ile şampiyonluk kapısının ilk iki nöbetçisine çıkarsın.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağır kalkanları aynı açıdan zorlamayın.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 162,
   "title": "Kapının Oku",
   "act": 9,
   "briefing": "Titus ve okçun, kalkanlı nöbetçinin arkasındaki atıcıları karşılar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Dost okçunun güvenli mesafesini koru.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 8
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Silvanus · Kule kalkanı",
     "loadout": "viridis",
     "upgrade": 8
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 8
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 163,
   "title": "Çevik Nöbet",
   "act": 9,
   "briefing": "Üç çevik kontrol ustası, kapının yan yolunu düelloyla kapatır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Yakalama silahlarını sırayla boşa çıkarın.",
   "allies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Vercus · Yeşil kalkan",
     "loadout": "celtic",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 164,
   "title": "Birinci Mühür",
   "act": 9,
   "briefing": "Gx-1 ilk mührü Secutor ile savunur; Sagittarius kapıyı açman için atışlarıyla destek verir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağ atışını görmeden düz saldırıya girme.",
   "allies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 165,
   "title": "Mührün Koruyucuları",
   "act": 9,
   "briefing": "Gx-1, kartal muhafızı ve ciritçiyle geri döner.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kalkan ile ağ arasındaki boşluğa kontrollü gir.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 8
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 8
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 166,
   "title": "Mührün Ayısı",
   "act": 9,
   "briefing": "Velox ciritleriyle seni destekler. Şampiyonluk yolundaki bu gösteride ayı ve okçu birlikte karşına çıkar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ayının baskısını karşılayıp okçuya güvenli yaklaşma fırsatını bekle.",
   "allies": [
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "bear",
     "name": "Ayı",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Avcı Okçu",
     "loadout": "archer",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 167,
   "title": "Kanlı Destek",
   "act": 9,
   "briefing": "Victor ve Aulus, subay ile okçunun koruduğu Gx-2’ye karşı yanındadır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Destekçileri ayırıp Gx-2’nin serbest vuruşlarını önle.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 8
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 168,
   "title": "Üçüncü Mühür",
   "act": 9,
   "briefing": "Gx-3 ile Vercus üçüncü mührün önünü kaplar; Drusus çevikliğiyle sana alan açar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Tek başına bile baltanın ön yayında bekleme.",
   "allies": [
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Vercus · Yeşil kalkan",
     "loadout": "celtic",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 169,
   "title": "Baltanın Üç Yolu",
   "act": 9,
   "briefing": "İki uzun balta ve iki atıcı, üçüncü mührün ikinci savunmasını kurar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Atıştan kaçış yönünü baltaların arkasına göre seç.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 8
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Cassian · Uzun balta",
     "loadout": "axe",
     "upgrade": 8
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 8
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 170,
   "title": "Dördüncü Mühür",
   "act": 9,
   "briefing": "Gx-4 ile Celsus dördüncü mührü savunur; Titus mızrağıyla yakın baskıyı karşılar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "İsabet yememeyi yalnız kalkan tutmaktan üstün tut.",
   "allies": [
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 171,
   "title": "Demir Nöbet",
   "act": 9,
   "briefing": "Üç dost, çekiç ve gürzün güçlendirdiği kırıcı hattına karşı gelir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağır savuruşlardan sonra birlikte karşılık verin.",
   "allies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Varro · Secutor",
     "loadout": "secutor",
     "upgrade": 8
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Ferrus · Savaş çekici",
     "loadout": "hammer",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 8
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 172,
   "title": "Beşinci Mühür",
   "act": 9,
   "briefing": "Gx-5 ile Lentulus iki kırbaçla son mührü korur; Aulus yanında kalkanını kaldırır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekişi boşa çıkarıp mızrak hazırlığını izle.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 173,
   "title": "Tuzakçının Nöbeti",
   "act": 9,
   "briefing": "Gx-5, ikinci kırbaççı, Scissor ve okçuyla kapının yanını tutar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekilen hedefe giden rakiplerin yolunu baskıyla kesin.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 8
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 8
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 8
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 174,
   "title": "Mavi Nöbet",
   "act": 9,
   "briefing": "Imperator, iki mızrak ustasıyla son kapıdaki yerini alır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Uzun menzilleri tek bir yayda tut.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 8
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Neptunus · Trident",
     "loadout": "trident",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 175,
   "title": "Kara Nöbet",
   "act": 9,
   "briefing": "Legatus, subayı, kartal muhafızı ve ciritçisiyle kapıyı devralır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Atıcı desteğini kaybetmeden subay hattını ayırın.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 8
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 8
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 176,
   "title": "İki Mührün Birliği",
   "act": 9,
   "briefing": "Ağ ve zırh kırıcı iki destekçiyle birbirini tamamlar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağda kalan dosta yaklaşırken kırıcıya yan açı verin.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 8
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 8
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 8
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 177,
   "title": "Gergedanın Önüne Çekilen",
   "act": 9,
   "briefing": "Aulus ile Titus yanında durur. Gx-5 ve ciritçi, gergedanın yakınındaki hedeflere baskı kurar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kırbacın menziline girerken gergedanın yerini mutlaka gör.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "rhino",
     "name": "Gergedan",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Avcı Ciritçi",
     "loadout": "javelin",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 178,
   "title": "Yenilenen Demir",
   "act": 9,
   "briefing": "Can emen ve zırh kıran iki Gx, iki ağır korumayla öne çıkar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ağır hattın bir ucuna toplu baskı kurun.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 8
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Ferrus · Savaş çekici",
     "loadout": "hammer",
     "upgrade": 8
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 8
    }
   ]
  },
  {
   "id": 179,
   "title": "Kapının Son Sınavı",
   "act": 9,
   "briefing": "Beş Gx ilk kez tam kadro hâlinde son kapının önünde birleşir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Yakalama boşa çıktığında bir hedefi hızla azaltın.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 8
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 8
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 8
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 180,
   "title": "Şampiyonluğa Geçiş",
   "act": 9,
   "briefing": "İki komutan, üç Gx ile şampiyonluk yolunu son kez keser.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Okçuyu koruyup çekiş ve alan vuruşunun birleşmesini önleyin.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 8
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 8
    },
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 8
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 8
    },
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 8
    },
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 181,
   "title": "Son Yirmi",
   "act": 10,
   "briefing": "Son yirmi oyun, Flavius’un sade ama ağır bir düellosuyla açılır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Hızlı bitirme isteğiyle açık verme.",
   "allies": [],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 182,
   "title": "Ludusun Sözü",
   "act": 10,
   "briefing": "İlk dostların Aulus ve Drusus, son oyunlarda yeniden yanında yer alır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Ciritçiyi baskılayıp ağır rakipleri ayrı tutun.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 9
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 183,
   "title": "Uzak Ateş",
   "act": 10,
   "briefing": "İki dost atıcıyla üç rakip atıcıya karşı açık kumda savaşırsın.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Atış çizgilerini değiştirmek için sabit kalma.",
   "allies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 9
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu 1",
     "loadout": "archer",
     "upgrade": 9
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 9
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu 2",
     "loadout": "archer",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 184,
   "title": "Hoplite’ın Son Düellosu",
   "act": 10,
   "briefing": "Hoplite, beraber geçtiğiniz yoldan sonra seni bir kez daha tek başına sınar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Mızrağın ritmine göre hareket et.",
   "allies": [],
   "enemies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 185,
   "title": "Victor’un Son Düellosu",
   "act": 10,
   "briefing": "Victor, şampiyonluk öncesinde hızını ve kararlarını son kez sana karşı kullanır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Yanından dolaşmasına izin vermeden açını koru.",
   "allies": [],
   "enemies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 186,
   "title": "Mavi Hesap",
   "act": 10,
   "briefing": "Hoplite ile okçun, Imperator’un Gx-2 ile kurduğu son birliği karşılar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "İyileşen rakibi serbest bırakmadan mızrak desteğini azalt.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 9
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 9
    },
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 187,
   "title": "Kara Hesap",
   "act": 10,
   "briefing": "Victor ile ciritçin, Legatus’un zırh kırıcı birliğine karşı çıkar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Cirit desteğini koruyup Gx-4’ün yanına yığılmayın.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 9
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 9
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 188,
   "title": "Son Timsah Gösterisi",
   "act": 10,
   "briefing": "Aulus ile Naso ilk oyunlardaki ortaklığı yeniler. Timsah, Gx-5 ve okçu final yolundaki son av birliğidir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Naso’nun ağıyla yakalanan rakibe birlikte yönelirken timsaha mesafe bırak.",
   "allies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "crocodile",
     "name": "Timsah",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Avcı Okçu",
     "loadout": "archer",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 189,
   "title": "Avcıların Son Bileti",
   "act": 10,
   "briefing": "Gx-5 ve iki atıcı, son gösteriye katılma hakkını almak için gelir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Çekilme yönündeki iki atıcının yerini takip et.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 9
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 9
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 190,
   "title": "Dört Silah, Bir Söz",
   "act": 10,
   "briefing": "Balta, çekiç, zincirli gürz ve trident ustaları ortak meydan okur.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Her silahın farklı menziline göre tek tek açı değiştirin.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Titus · Hoplomachus",
     "loadout": "hoplomachus",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Cassian · Uzun balta",
     "loadout": "axe",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Ferrus · Savaş çekici",
     "loadout": "hammer",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Brannus · Zincirli gürz",
     "loadout": "mace",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Neptunus · Trident",
     "loadout": "trident",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 191,
   "title": "Ağın Son Düğümü",
   "act": 10,
   "briefing": "Gx-1, ağcı ve Scissor ile son kez hareket alanını kapatmaya çalışır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Bir yakalamadan kaçınca hemen ikinci tehdidi ara.",
   "allies": [
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 9
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Naso · Retiarius",
     "loadout": "retiarius",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "scissor",
     "name": "Celsus · Scissor",
     "loadout": "scissor",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 192,
   "title": "Canın Son Borcu",
   "act": 10,
   "briefing": "Gx-2, subay ve çekiççiyle borcunu son ağır savaşta kapatmak ister.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Önce destekçilerin ortak baskısını kırın.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Decimus · Provocator",
     "loadout": "provocator",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Ferrus · Savaş çekici",
     "loadout": "hammer",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 193,
   "title": "Baltanın Son Yayı",
   "act": 10,
   "briefing": "İki baltalı savaşçı, mızrak ve ok desteğiyle geniş alanı doldurur.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Yakın savaşta birbirinize kaçış alanı bırakın.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "thraex",
     "name": "Drusus · Thraex",
     "loadout": "thraex",
     "upgrade": 9
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Cassian · Uzun balta",
     "loadout": "axe",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "hoplomachus",
     "name": "Marinus · Mavi kalkan",
     "loadout": "azure",
     "upgrade": 9
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 194,
   "title": "Kırılmayan İrade",
   "act": 10,
   "briefing": "Gx-4, iki ağır kalkan ve ciritçiyle zırhına son kez yüklenir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Darbe alışverişini uzatmadan dış kanadı zorlayın.",
   "allies": [
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 9
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "secutor",
     "name": "Dorian · Dura kalkanı",
     "loadout": "dura",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 9
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 195,
   "title": "Tuzakçının Son Emri",
   "act": 10,
   "briefing": "Gx-5, ağ ve ikinci kırbaçla desteklenen son çekiş emrini verir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Altı saniyelik odakta dostlarına doğru güvenli açı bul.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 9
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 9
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "class",
     "key": "retiarius",
     "name": "Lentulus · Kırbaç",
     "loadout": "whip",
     "upgrade": 9
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 196,
   "title": "İki Komutanın Sonu",
   "act": 10,
   "briefing": "Legatus ve Imperator, en sadık iki muhafızları ve bir okçuyla son kez birleşir.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Destekçileri azaltıp komutanları iki ayrı yönde tutun.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 9
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 9
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 9
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 9
    },
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Flavius · Subay",
     "loadout": "officer",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 9
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 197,
   "title": "Beş Gx’in Rövanşı",
   "act": 10,
   "briefing": "Beş özel savaşçı, tam kadroyla ilk yenilgilerinin rövanşını ister.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Yakalama zincirini bozup en açık rakibe birlikte gidin.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 9
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "murmillo",
     "name": "Aulus · Murmillo",
     "loadout": "murmillo",
     "upgrade": 9
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 198,
   "title": "Roma’nın Seçkinleri",
   "act": 10,
   "briefing": "Geçici Gx ittifakın, Roma’nın dört özel savaşçısı ve kartal muhafızına karşı sınanır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Atıcıların alanını korurken hızlı rakibi görüşünden çıkarma.",
   "allies": [
    {
     "kind": "gx",
     "key": "gx1",
     "name": "Gx-1",
     "loadout": "gx1",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 9
    },
    {
     "kind": "javelin",
     "key": "javelin",
     "name": "Velox · Ciritçi",
     "loadout": "javelin",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 9
    },
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 9
    },
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 9
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 9
    },
    {
     "kind": "class",
     "key": "provocator",
     "name": "Aquila · Kartal kalkanı",
     "loadout": "aquila",
     "upgrade": 9
    }
   ]
  },
  {
   "id": 199,
   "title": "Magnus’un Eşiği",
   "act": 10,
   "briefing": "Son insan karşılaşmasında Legatus dört Gx’i yanına alır; dostların son kez saf tutar.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Kırbaç ile baltayı birbirinden uzak tutup bir rakibi azaltın.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 9
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 9
    },
    {
     "kind": "elite",
     "key": "imperator",
     "name": "Imperator",
     "loadout": "aquila",
     "upgrade": 9
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "elite",
     "key": "legatus",
     "name": "Legatus legionis",
     "loadout": "officer",
     "upgrade": 9
    },
    {
     "kind": "gx",
     "key": "gx2",
     "name": "Gx-2",
     "loadout": "gx2",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx3",
     "name": "Gx-3",
     "loadout": "gx3",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx4",
     "name": "Gx-4",
     "loadout": "gx4",
     "upgrade": 7
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    }
   ]
  },
  {
   "id": 200,
   "title": "Magnus’un Yükselişi",
   "act": 10,
   "briefing": "Finalde fil, Gx-5 ve okçuyla salınır. Victor ile Hoplite, iki yüzüncü oyunda yanında savaşır.",
   "objective": "Rakip takımın bütün savaşçılarını yen.",
   "hint": "Filin hücumundan kaçarken Gx-5’in çekiş hattına girme.",
   "allies": [
    {
     "kind": "elite",
     "key": "victor",
     "name": "Victor",
     "loadout": "trident",
     "upgrade": 9
    },
    {
     "kind": "elite",
     "key": "hoplite",
     "name": "Hoplite",
     "loadout": "hoplomachus",
     "upgrade": 9
    }
   ],
   "enemies": [
    {
     "kind": "animal",
     "key": "elephant",
     "name": "Fil",
     "loadout": null,
     "upgrade": 0
    },
    {
     "kind": "gx",
     "key": "gx5",
     "name": "Gx-5",
     "loadout": "gx5",
     "upgrade": 7
    },
    {
     "kind": "archer",
     "key": "archer",
     "name": "Sagittarius · Okçu",
     "loadout": "archer",
     "upgrade": 9
    }
   ]
  }
 ]
});
 const chapters=data.chapters,presets=data.presets;
 function get(id){const n=Number(id);return Number.isInteger(n)&&n>=1&&n<=chapters.length?chapters[n-1]:null;}
 const api=Object.freeze({version:304,seasonId:'magnus-200-v303',title:data.title,acts:data.acts,chapters,presets,get});
 root.StorySeasonV303=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
