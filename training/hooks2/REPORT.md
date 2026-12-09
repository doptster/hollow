# What the self-training bot learned

14 generations (61 min). Evaluated on 200 fresh games per difficulty. Open `report.html` for the charts.

| Difficulty | Trained wins | Simple wins | Trained wearers lost | Simple wearers lost |
|---|---|---|---|---|
| easy | 100% (98.1%–100%) | 100% (98.1%–100%) | 0.67 | 1.54 |
| normal | 86% (80.5%–90.1%) | 37.5% (31.1%–44.4%) | 2.75 | 4.26 |
| cursed | 20% (15%–26.1%) | 0.5% (0.1%–2.8%) | 4.46 | 4.03 |

## Findings
- **Normal is at the edge of the target.** After cutting Normal to 5 wearers and making Absorb level-ups slower (8+4n souls) and smaller (about two-thirds strength), the average human wins 86% [81–90]. The skill ladder now spreads out: perfect 95%, expert 87.5%, average 86%, casual 74%. Before the Absorb changes it was 93.5% with 5 wearers and 98% with 6.
- **Cursed reached its expert target for the first time.** Expert 27.5% and perfect 33% fall in the 25–35% target; average 20% (rebalance: 16%), casual 16%.
- **Rewards come every ~17 s.** Loot picks and Absorb level-ups together arrive every 16.6 s on average on Normal (goal: under 40 s). Before hooks2 there were about 5 loot picks per run and nothing in between.
- **Skill cards are finally taken.** The retrained bot's loot picks: Body (special, chest, boots, helm) 53%, Skill 22% (target ~15%, was 5.4%), Legendary 11.7%, Weapon and Attack 12.4%. Rare cards carry a free Absorb level, which makes any card kind attractive when it rolls Rare.
- **Skill is still the weakest forced pick.** Card test, Normal: as trained 85.5%, Body 84.5%, Attack 83.5%, Skill 67%. Cursed: as trained 22.5%, Body 20.5%, Attack 17.5%, Skill 10.5% (rebalance: 4.5%).
- **Absorb perks the bot likes:** Self-Polishing regen (449 picks), Restless Spirit cooldowns (340), Greased Joints speed (247), Loud Skills (199), Magnetic Personality (162). It rarely takes flat damage (34) or HP (32).
- **Legendary cards now join the pile instead of replacing a card** (t7 caught piles losing their only Skill or Body option). Re-checked on the same 200 seeds: Normal 87% [82–91], Cursed 19.5% [15–26], within noise of the full evaluation above.

## Suggested balance changes (not applied)
- Normal sits at 86% for an average player, 1 point above the 70–85% range. A retrain on the new numbers may move it a few points; if it stays above 85%, lower regen to 0.3 HP/s per rank, since it is the most-picked perk.
- Skill as a forced pick still trails by 17 points on Normal; give Skill evolutions a short invulnerability or +1 charge.
- Curse Levels are untested by the bot; train a policy at Heat 5 to check that each curse costs roughly the same win rate per heat point.

## Class strength on Normal (floors cleared per wearer)
| Class | Trained | Simple | Trained death rate |
|---|---|---|---|
| Assassin | 1.99 | 1.38 | 65% |
| Crusader | 1.95 | 1.22 | 54.3% |
| Berserker | 1.91 | 1.16 | 78.4% |
| Bard | 1.38 | 0.66 | 85.4% |
| Ranger | 1.17 | 0.72 | 81% |
| Cleric | 1.05 | 0.66 | 73.5% |
| Necromancer | 0.96 | 0.90 | 78.8% |
| Mage | 0.95 | 0.55 | 79.5% |
| Goose | 0.79 | 0.51 | 89.4% |

## Settings that changed most
| Setting | Simple | Trained |
|---|---|---|
| how strongly it drifts back to the middle of the room | 0.15 | 0.59 |
| assassin: if the nearest monster is further than this (px), walk towards it | 320 | 144 |
| berserker: monsters closer than this (px) push the wearer away | 140 | 253 |
| hire a wearer when fewer than this many are waiting | 0.00 | 2.9 |
| preference for Fight doors | 0.00 | -1.9 |
| crusader: cast skill 1 when a monster is within this (px) | 160 | 315 |
| assassin: cast skill 1 when a monster is within this (px) | 160 | 315 |
| preference for Elite doors | 0.00 | -1.7 |
| ranger: cast skill 2 when a monster is within this (px) | 160 | 292 |
| mage: cast skill 1 when a monster is within this (px) | 160 | 33 |
| ranger: cast skill 1 when a monster is within this (px) | 160 | 285 |
| bard: cast skill 2 when a monster is within this (px) | 160 | 284 |
| goose: cast skill 2 when a monster is within this (px) | 160 | 278 |
| berserker: cast skill 2 when a monster is within this (px) | 160 | 265 |
| preference for Shrine doors | 0.00 | 1.3 |
| preference for Shop doors | 0.00 | 1.3 |
