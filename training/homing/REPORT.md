# What the self-training bot learned

13 generations (61 min). Evaluated on 200 fresh games per difficulty. Open `report.html` for the charts.

| Difficulty | Trained wins | Simple wins | Trained wearers lost | Simple wearers lost |
|---|---|---|---|---|
| easy | 100% (98.1%–100%) | 100% (98.1%–100%) | 0.64 | 1.50 |
| normal | 94% (89.8%–96.5%) | 22.5% (17.3%–28.8%) | 2.62 | 3.68 |
| cursed | 52% (45.1%–58.8%) | 4% (2%–7.7%) | 5.36 | 3.98 |

## Findings
- **This round's change:** basic ranged attacks home in. Each shot locks onto the nearest monster within about 40 degrees of its path and turns towards it; a fan spreads over different monsters, and ultimates still fly straight. The policy is the same as `training/tuned`; nothing was retrained, so the learning curve is the original one.
- **Normal stays in range.** Expert 94.0% [90-97] (was 91.5%), perfect 92.5%, average 91.0% (was 89.5%), casual 83.5% (was 80.5%). That is within 3 points of 90% for the expert, the line the balance rounds hold to.
- **Cursed got easier.** Expert 52% (was 46%), average 48%, casual 33.5%. Cursed has more and faster monsters, so missed shots cost more there, and homing helps most.
- **The Ranger gains most.** Floors cleared per life: Ranger 0.93 to 1.34, Necromancer 0.98 to 1.09, Mage 0.81 to 0.90, Goose 0.40 to 0.44 (melee, so unchanged in effect), Bard 0.90 to 0.90, Cleric 1.79 to 1.80. Piercing arrows benefit twice, because after passing through one monster they find the next one ahead. The Bard does not improve: its notes are slow and wobble, and the bot already fought up close with it.
- **Melee classes are flat** (Crusader 2.07 to 2.22, Assassin 1.96 to 2.00, Berserker 1.63 to 1.65), within run-to-run noise. The Assassin's daggers home too, but they only fly 0.45 s.

## Suggested balance changes (not applied)
- **Leave Normal alone.** Expert 94% is inside the 3-point band; no retune needed for homing.
- **If Cursed should stay harder,** raise its monster count a little (2.2x to about 2.35x) rather than weakening homing.
- **The Bard is now the weakest ranged class** (0.90 floors per life). Faster notes (220 to about 260) would let homing help it as it helps the others.

## Class strength on Normal (floors cleared per wearer)
| Class | Trained | Simple | Trained death rate |
|---|---|---|---|
| Crusader | 2.22 | 1.26 | 46.1% |
| Assassin | 2.00 | 1.28 | 58% |
| Cleric | 1.80 | 0.71 | 73.2% |
| Berserker | 1.65 | 1.20 | 83.8% |
| Ranger | 1.34 | 0.82 | 77.2% |
| Necromancer | 1.09 | 0.81 | 81.3% |
| Bard | 0.90 | 0.57 | 72% |
| Mage | 0.90 | 0.76 | 77.5% |
| Goose | 0.44 | 0.86 | 94.9% |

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
