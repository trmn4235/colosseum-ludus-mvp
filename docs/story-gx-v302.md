# V302 — five Story fighters

The GX group reuses the existing gladiator body and equipment. No new character GLB, purchased item, database inventory, seasonal schedule or reward is created by the catalogue. `StoryGXV302` exposes frozen definitions, strict single-player Story eligibility and `buildLoadout(key, {itemSystem, exercise})`. The dependencies default to the shipped `LudusItemSystem` and `LudusExercise`.

Every fighter has six equipped items at **+7**. Their natural values come from the existing item system and therefore receive the real +7 multiplier in the existing combat loadout; the level is not a label-only cosmetic. There are no added emeralds, sapphires, hidden attribute boosts or doubled upgrade multipliers. Character attributes use the existing class profile and level 1. The returned snapshot is fresh on every call and has no real player ownership or loot tokens.

| Fighter | Class | Main / off hand | Ability settings |
| --- | --- | --- | --- |
| Gx-1 | Retiarius | Gladiator trident / net | 80% capture chance |
| Gx-2 | Murmillo | Gladius / large shield | Heal 50% of actual damage dealt, capped at maximum HP |
| Gx-3 | Murmillo | Long double axe (`halberd`) / green tower shield | Close frontal sweep, 2.5 m reach and 120° arc |
| Gx-4 | Retiarius | Heavy spiked mace / eagle tower shield | Shield first, then chest, helmet, arm and legs |
| Gx-5 | Hoplomachus | Spear / whip | 80% dangerous pull, six-second focus, 60% occasional spear opportunity and finisher priority |

The percentages are probability settings, not a guarantee that every block of ten attempts has exactly eight successes. The requested final 60% clause is interpreted as the chance to choose a spear throw at a suitable opportunity. A one-hit remaining target is a priority throw opportunity.

## Screenshot equipment mapping

The first image (Cassius with the long double axe) matches existing `halberd`, `shield_viridis`, bronze `winged` helmet, dark ornate `chest_plate`, `manica_leather` and `starter` bronze greaves. The shoulder/arm is partly obscured; the brown strapped existing arm guard is the closest visible match.

The second image (labelled Retiarius, carrying a spiked mace) matches existing `heavy_mace`, `shield_aquila`, enclosed `steel_helmet`, `chest_plate`, decorated `armor_shoulder` and `starter` greaves. It keeps the displayed Retiarius class while explicitly replacing its ordinary net/trident loadout with the pictured mace and shield.

Source images were inspected locally. The uploaded filenames are reverse to the visual order in the user message: `8D27D9EF-7B34-42E2-AF9F-12CF6FC8D7A9.jpeg` is the axe fighter; `D70E57BC-5084-46D1-BF8B-4A02D6028C70.jpeg` is the mace fighter. No source image is redistributed.

## Application contract

`buildLoadout` returns `{gladiator, items}`. The combat adapter uses `LudusLoadout.apply(fighter, snapshot.gladiator, snapshot.items)`. To preserve the same equipment during durability changes and refresh, it sets `fighter.gearBase` and creates local `fighter.equipment` entries using `LudusLoadout.combatSlot(item.equipped_slot, item)`, then calls `refresh(fighter, true)`. These entries must not be copied to persistent player inventory or a reward ticket.

Story campaign encounters are still unassigned. Rehearsal and runtime integration are documented and tested by the consuming V302 modules.
