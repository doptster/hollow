# What the self-training bot learned

19 generations (62 min). Evaluated on 200 fresh games per difficulty. Open `report.html` for the charts.

| Difficulty | Trained wins | Simple wins | Trained wearers lost | Simple wearers lost |
|---|---|---|---|---|
| easy | 100% (98.1%–100%) | 100% (98.1%–100%) | 1.29 | 2.20 |
| normal | 79% (72.8%–84.1%) | 32% (25.9%–38.8%) | 3.47 | 5.26 |
| cursed | 3% (1.4%–6.4%) | 1% (0.3%–3.6%) | 4.14 | 4.02 |

## Findings
- **Normal is now in the target range.** An average human with the trained strategy wins 79% (95% CI 73–84%), down from 97.5% under the old rules. The ladder by skill is perfect 85.5%, expert 82.5%, average 79% and casual 74%. The simple strategy wins 32–39%. Strategy still matters most, but reflexes now matter too.
- **Cursed overshot and is now too hard.** Win rates are perfect 5%, expert 6%, average 3% and casual 0%, against 33.5 / 28 / 24 / 19% before. The door fix alone, still with the old policy, gave 20 / 14 / 11.5 / 11.5%. Halving the weapon's flat damage bonus (+4 to +2 per tier) took away the scaling Cursed relied on.
- **The weapon no longer dominates loot.** It fell from 90% of picks (349 of 387) to 23% (183 of 796). The trained bot's picks:
  - Special: 33%
  - Attack perks (Quick Hands, Keen Edge, Heavy Hitter): 28%
  - Weapon: 23%
  - Boots: 14%
  - Skill upgrades: 1.4%
  - Ultimate upgrades: 1.5%
  - Helm and chest: never
- **By kind, Skill cards are effectively dead.** Attack takes 51% (weapon plus perks), Body 46% (boots plus specials) and Skill 3%. A bot with no preferences picks Skill 33% of the time. Training learned to avoid it (preferences: skill −0.3, ultimate −0.7, weapon +1.9). Part of this is the bot: it casts skills on a simple range rule, so it gets less out of them than a person aiming would. Even so, −20% cooldown and +25% damage per tier doesn't beat a sure damage or speed boost.
- **Helm and chest were never picked.** +35 HP and +10% crit with +15% ult charge lose to boots every time, because speed is what lets a slow reactor stay out of reach.
- **Side rooms work as intended.** The bot still visits Shrine (270) and Shop (191), but every visit is now followed by a fight. In the Shop it still always leaves without buying.
- **Elite beats Fight almost every time:** 528 against 72 door picks (88%). A plain Fight has no reward the Elite lacks.
- **Class ranking as an average human (floors per wearer):**
  - Strongest: Assassin 1.77, Berserker 1.69, Crusader 1.68.
  - Middle: Cleric 1.28, Bard 1.13.
  - Weakest: Mage 0.73, Ranger 0.67, Necromancer 0.63, Goose 0.49 (97% die).
  - Mage fell hardest (1.68 to 0.73), along with Necromancer: ranged casters leaned on the weapon's flat damage, and their Skill cards don't make up for it.

## Suggested balance changes (not applied)
- Skill cards: make them worth taking, for example −25% cooldown and +40% damage per tier. Or have the first tier add a new effect (Frost Nova also slows, Smoke Bomb also heals). Ultimate card: also fill 50% of the ultimate's charge when picked, so the payoff comes right away.
- Helm and chest: chest +50 HP plus a 20% heal when taken; helm +15% crit and +25% ult charge.
- Cursed: give back some scaling without bringing back the weapon's dominance. Either lower Cursed monster HP by about 15%, or let Heavy Hitter and the weapon scale with Cursed corruption. Target 25–35% for an expert.
- Casters: buff Mage and Necromancer base damage by about 15%. Keep the earlier Ranger and Goose buffs (Goose 75 → 95 HP).
- Fight vs Elite: heal 20% after clearing a plain Fight, so it's a real choice.
- Shop: the bot never buys. Lower the prices (Bandage 4 scrap) or add one shop-only upgrade.
- Re-check after the changes with the eval script, using --dir training/rewards --human average. Targets: Normal 70–80% for an average human, Cursed 25–35% for an expert, and no card kind under 20% of picks.

## Class strength on Normal (floors cleared per wearer)
| Class | Trained | Simple | Trained death rate |
|---|---|---|---|
| Assassin | 1.77 | 1.11 | 69.3% |
| Berserker | 1.69 | 1.02 | 89.9% |
| Crusader | 1.68 | 0.97 | 70% |
| Cleric | 1.28 | 0.62 | 81.7% |
| Bard | 1.13 | 0.59 | 78.7% |
| Mage | 0.73 | 0.60 | 81.8% |
| Ranger | 0.67 | 0.57 | 74.7% |
| Necromancer | 0.63 | 0.57 | 91.8% |
| Goose | 0.49 | 0.38 | 96.7% |

## Settings that changed most
| Setting | Simple | Trained |
|---|---|---|
| how strongly it drifts back to the middle of the room | 0.15 | 0.54 |
| crusader: cast skill 1 when a monster is within this (px) | 160 | 316 |
| assassin: cast skill 1 when a monster is within this (px) | 160 | 316 |
| preference for helm cards | 0.00 | -1.9 |
| preference for the Weapon card | 0.00 | 1.9 |
| preference for Fight doors | 0.00 | -1.9 |
| ranger: monsters closer than this (px) push the wearer away | 140 | 249 |
| necro: monsters closer than this (px) push the wearer away | 140 | 248 |
| cleric: cast skill 1 when a monster is within this (px) | 160 | 309 |
| goose: monsters closer than this (px) push the wearer away | 140 | 239 |
| preference for chest cards | 0.00 | -1.7 |
| preference for Elite doors | 0.00 | -1.6 |
| berserker: cast skill 2 when a monster is within this (px) | 160 | 287 |
| berserker: monsters closer than this (px) push the wearer away | 140 | 221 |
| mage: monsters closer than this (px) push the wearer away | 140 | 218 |
| preference for boots cards | 0.00 | 1.3 |
