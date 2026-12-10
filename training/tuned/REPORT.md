# What the self-training bot learned

13 generations (61 min). Evaluated on 200 fresh games per difficulty. Open `report.html` for the charts.

| Difficulty | Trained wins | Simple wins | Trained wearers lost | Simple wearers lost |
|---|---|---|---|---|
| easy | 100% (98.1%–100%) | 100% (98.1%–100%) | 0.56 | 1.51 |
| normal | 86% (80.5%–90.1%) | 20.5% (15.5%–26.6%) | 2.85 | 3.70 |
| cursed | 46% (39.2%–52.9%) | 1.5% (0.5%–4.3%) | 5.44 | 4.04 |

## Findings
- **Normal now sits close to the target for real players.** Normal has 4 wearers, and skill invulnerability is 0.3 s (0.5 s mastered). Win rates over 200 seeds: perfect 95.5%, expert 92.5%, average 86% (95% CI 81–90%), casual 90%. The untrained baseline wins only 15–25%, so learning the game matters. The average human loses 2.85 of 4 wearers per run, so most wins are close.
- **Cursed is now a real challenge rather than a wall.** Perfect 64.5%, expert 60%, average 46%, casual 30.5%, with about 5 of 8 wearers lost per run. The untrained baseline wins 1.5–4%.
- **Card kinds are close to balanced on Normal.** Forced-pick test, Normal: as trained 90.5%, always Body 91%, Attack 88.5%, Skill 87.5%. Skill is no longer far behind; the gap is 3.5 points and inside the confidence intervals. On Cursed the bot's own mix wins clearly: as trained 49%, Body 43%, Skill 37.5%, Attack 33.5%.
- **The bot now picks Skill cards often.** Loot picks: Special 292, Skill 190, Chest 96, Weapon 89, Attack 49, Ult 21, Legendary 13, Helm 10, Combo 8, Boots 0. Skill is about a quarter of picks, up from 5% last round.
- **Curse costs mostly match their heat** (expert, Normal, base 92.5%).
  - Win-rate cost per heat point: Cursed Loot 1.3, Thick-Skinned 2.5, Fragile 2.5, Short Queue 3.8, Sharp Teeth 4, Gary 4.3, Closed for Lunch 5.
  - Swarming (0.7 per heat) and Elite Everything (0 per heat: 92.5% at rank 2) are nearly free.
  - Mixed Heat 5 stacks land at 70–80%.
- **Goose is the weakest wearer by far.** Floors cleared per life with the trained bot: Crusader 1.98, Assassin 1.95, Berserker 1.68, Cleric 1.63, Bard 1.26, Ranger 1.09, Necromancer 1.00, Mage 0.88, Goose 0.18.
- **Doors:** the bot strongly prefers Elite rooms (517 of 1,049 picks), then Shops (252) and Shrines (197); plain Fights only 83.

## Suggested balance changes (not applied)
- Strengthen Swarming and Elite Everything so their heat costs something: more monsters per rank for Swarming, and give Elite Everything elites a modifier as well as +50% HP.
- Look at the Goose: 0.18 floors per life is far below every other wearer. Its melee range (36 px) is the shortest. Try a longer Honk stun or more Goose Rush damage before touching other classes.
- Elite rooms are picked half the time. If that is too safe a choice, make elite rewards a little smaller or elite rooms a little harder.
- Normal at 86% for an average player is at the top of the 70–85% target band. Leave it unless playtests say otherwise.

## Class strength on Normal (floors cleared per wearer)
| Class | Trained | Simple | Trained death rate |
|---|---|---|---|
| Crusader | 1.98 | 1.43 | 61.9% |
| Assassin | 1.95 | 1.51 | 75.9% |
| Berserker | 1.68 | 1.23 | 76.2% |
| Cleric | 1.63 | 0.68 | 71.9% |
| Bard | 1.26 | 0.71 | 73.8% |
| Ranger | 1.09 | 0.73 | 75% |
| Necromancer | 1.00 | 0.90 | 80.5% |
| Mage | 0.88 | 0.61 | 84.2% |
| Goose | 0.18 | 0.59 | 93.9% |

## Settings that changed most
| Setting | Simple | Trained |
|---|---|---|
| hire a wearer when fewer than this many are waiting | 0.00 | 5.5 |
| how strongly it drifts back to the middle of the room | 0.15 | 0.60 |
| assassin: if the nearest monster is further than this (px), walk towards it | 320 | 94 |
| crusader: if the nearest monster is further than this (px), walk towards it | 320 | 131 |
| take the heal card when HP is below this fraction | 0.00 | 0.53 |
| preference for Fight doors | 0.00 | -2.0 |
| crusader: cast skill 1 when a monster is within this (px) | 160 | 318 |
| preference for Shop doors | 0.00 | 2.0 |
| preference for Elite doors | 0.00 | -2.0 |
| bard: cast skill 2 when a monster is within this (px) | 160 | 314 |
| assassin: cast skill 1 when a monster is within this (px) | 160 | 312 |
| preference for special pieces | 0.00 | 1.9 |
| ranger: cast skill 1 when a monster is within this (px) | 160 | 308 |
| ranger: cast skill 2 when a monster is within this (px) | 160 | 308 |
| Absorb level-up: preference for cdr | 0.00 | 1.7 |
| preference for boots cards | 0.00 | -1.7 |
