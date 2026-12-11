# What the self-training bot learned

13 generations (61 min). Evaluated on 200 fresh games per difficulty. Open `report.html` for the charts.

| Difficulty | Trained wins | Simple wins | Trained wearers lost | Simple wearers lost |
|---|---|---|---|---|
| easy | 100% (98.1%–100%) | 100% (98.1%–100%) | 0.81 | 1.75 |
| normal | 91.5% (86.8%–94.6%) | 15.5% (11.1%–21.2%) | 2.85 | 3.79 |
| cursed | 46% (39.2%–52.9%) | 5.5% (3.1%–9.6%) | 5.54 | 3.96 |

## Findings
- **This round's changes:** the Goose's peck reaches 40 px (was 30) and deals 0.75× damage per peck (was 0.5×). The policy is the same as `training/tuned`; nothing was retrained.
- **The Goose nearly tripled, but is still last.** Floors cleared per life: Crusader 2.07, Assassin 1.96, Cleric 1.79, Berserker 1.63, Necromancer 0.98, Ranger 0.93, Bard 0.90, Mage 0.81, Goose 0.40 (was 0.14 in round 2, 0.20 with the longer reach alone).
- **Normal held steady.** Trained-bot wins over 200 seeds: perfect 90.5%, expert 91.5% (95% CI 87–95%), average 89.5%, casual 80.5%. Round 2 had expert at 90%.
- **Cursed is unchanged within noise:** perfect 57.5%, expert 46%, average 39%, casual 28%.
- **The Elite door was never about scrap.** The tuned policy's door weights are Fight −2, Elite −2, Shop +2, Shrine +1.2: Fight and Elite are tied, so after the side rooms the bot picks between them at random (557 Elite, 39 Fight of 1,087 doors; the ratio comes from which doors are offered). Cutting elite scrap to 1.5× changed nothing, so double scrap was restored.
- **Tried and reverted:** monsters with a trait dropping 1.5× scrap instead of 2×.

## Suggested balance changes (not applied)
- Goose: if it should catch up further, the next lever is survival in melee (for example 20% less damage taken), not more reach or damage.
- Elite door: judge it by forcing the bot through Elite or Fight rooms (as `cards.cjs` does for cards) before changing its rewards again.
- Retraining the policy would let it learn a real Fight/Elite preference; the current one was trained before several balance rounds.

## Class strength on Normal (floors cleared per wearer)
| Class | Trained | Simple | Trained death rate |
|---|---|---|---|
| Crusader | 2.07 | 1.24 | 54.8% |
| Assassin | 1.96 | 1.26 | 63.3% |
| Cleric | 1.79 | 0.65 | 73.7% |
| Berserker | 1.63 | 1.23 | 80.2% |
| Necromancer | 0.98 | 0.73 | 78.3% |
| Ranger | 0.93 | 0.68 | 78.3% |
| Bard | 0.90 | 0.54 | 75.6% |
| Mage | 0.81 | 0.77 | 90.5% |
| Goose | 0.40 | 0.73 | 89.4% |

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
