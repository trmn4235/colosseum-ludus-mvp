# V302 — GX Story fighters and rehearsal

Five authored opponents reuse the existing gladiator body and licensed equipment, with six real +7 items each. Class attributes retain the ordinary class profile and level 1; no hidden general stat multiplier or extra stones are added. The screenshot outfits use the existing long double axe/green tower shield and heavy mace/eagle shield/closed helmet combinations.

- Gx-1: Retiarius, 80% chance per eligible net cast, predictive aim, visible travel, ordinary range, obstruction and dodge rules.
- Gx-2: Murmillo, heals 50% of actual HP removed, capped by missing health. Blocked hits do not heal; overkill and projectile wrappers do not duplicate healing.
- Gx-3: a 2.5 m, 120-degree frontal axe sweep during the actual attack window. Each enemy is affected at most once per swing, with normal dodge/block defenses and no friendly damage.
- Gx-4: one shield contact breaks the shield; each landed body hit removes one remaining piece in shield, chest, helmet, arm, leg order. Only the encounter copy changes; refresh removes its defense contribution.
- Gx-5: 80% eligible whip pull, tactical movement toward allied support, and six simulation seconds of enemy focus when the player is successfully pulled. A valid spear opportunity has a 60% decision chance, while a conservative predicted finishing shot takes priority. The same +7 spear travels through throw, visible landing and owner-only recovery; no replacement item is minted.

The percentages are per-attempt probabilities, not an exact quota in every ten random attempts. Pulls retain the existing two-metre reach and animation. The requested final 60% clause is interpreted as the chance to choose an occasional valid spear throw, not damage scaling.

**Story savaşçıları** in the single-player preparation screen provides reward-free local rehearsal with the selected owned gladiator and equipment. Gx-3 has two player allies to demonstrate the sweep; Gx-5 has two enemy helpers and one player ally to demonstrate target focus. The rehearsal has no account battle start/finish RPC, reward outbox, inventory mutation or permanent equipment loss. The Story season, chapter assignment and rewards remain unauthored. Existing arena, ranked, naval and survival rosters do not receive GX fighters.

The combat hooks belong to the explicitly enabled Story instance. The animal target callback is optional; ordinary Hayvan Arenası continues using the player, while a future mixed Story fight can switch between the temporary focus and nearest living enemy. Pause uses the existing stopped simulation; finish, reset and invalid context clear temporary GX state.

Validation covers canonical +7 stats and item identity, the five abilities in the actual arena runtime, multi-target contact at 120/60/20 Hz, six-second focus expiry, spear identity/recovery, mode isolation, and browser preparation-to-combat paths with real equipment, mobile bounds and blocked persistence. Physical iPhone performance is not inferred from software-rendered Chromium.
