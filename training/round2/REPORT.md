# What the self-training bot learned

13 generations (61 min). Evaluated on 200 fresh games per difficulty. Open `report.html` for the charts.

| Difficulty | Trained wins | Simple wins | Trained wearers lost | Simple wearers lost |
|---|---|---|---|---|
| easy | 100% (98.1%–100%) | 100% (98.1%–100%) | 0.78 | 1.78 |
| normal | 90% (85.1%–93.4%) | 16.5% (12%–22.3%) | 2.85 | 3.75 |
| cursed | 49.5% (42.6%–56.4%) | 5% (2.7%–9%) | 5.66 | 3.94 |

## Findings
- **This round's changes:** Swarming adds +20% monsters per rank (was +15%). Elite Everything elites also deal +20% damage. Goose wearers get +10% HP (Lady Honk 105, Sir Honksalot 120) and a 4 s Honk cooldown (was 5 s). Elite rooms keep 70% of a floor's monsters (was 60%). The policy is the same one as `training/tuned`; nothing was retrained.
- **Normal held within the 3-point limit.** Trained-bot wins over 200 seeds, before → after: perfect 95.5% → 92%, expert 92.5% → 90% (95% CI 85–93%), average 86% → 88%, casual 90% → 80% (CI 74–85%). Only the casual drop is larger than the noise; it is worth watching but was not backed out because the target profile (expert) moved 2.5 points.
- **Cursed got a little harder.** Perfect 64.5% → 55%, expert 60% → 49.5%, average 46% → 41.5%, casual 30.5% → 25.5%. Bigger elite rooms are the likely cause, since the bot takes the Elite door about half the time.
- **Swarming now costs its heat.** Expert, Normal, base 90%: Swarming rank 3 wins 85%, 1.7 points per heat (was 0.7). The monster-heavy Heat 5 stack dropped from 75.5% to 70%.
- **Elite Everything is still free** (93.5% at rank 2, -0.9 per heat). It only touches Fight rooms (elite rooms are already all elite) and only 25% of monsters per rank, and the bot mostly takes Elite, Shop and Shrine doors (only 41 plain Fights of 1,071 doors). Extra damage on a few monsters in a room the bot rarely enters changes nothing.
- **Other curses:** Thick-Skinned 3.7, Sharp Teeth 3.8, Short Queue 3.8, Gary 3.3, Closed for Lunch 5.5, Fragile 2, Cursed Loot about 0 points per heat. These curses were not changed, so the shifts from last round are noise.
- **The Goose buff did not move the Goose.** Floors cleared per life: Crusader 2.07, Assassin 2.01, Cleric 1.86, Berserker 1.69, Ranger 0.96, Bard 0.96, Necromancer 0.95, Mage 0.83, Goose 0.14 (was 0.18). Extra HP and a faster Honk do not fix a 30 px melee reach.
- **The Elite door is picked even more:** 556 of 1,071 doors (was 517 of 1,049), with Shops 288, Shrines 186 and Fights 41. Slightly bigger elite rooms did not make it a harder choice for the bot.

## Suggested balance changes (not applied)
- Elite Everything: make it apply in Elite rooms too (for example a second modifier on every elite), or raise the share of affected monsters, so the curse touches the rooms the bot actually plays.
- Goose: the problem is reach, not survival. Try a longer peck (30 → 40 px) or a Goose Rush that deals real damage, and keep the HP buff only if it helps.
- Elite door: the double scrap is still worth the risk. Lower it to 1.5× before making elite rooms bigger again.
- Watch casual Normal (80%) in playtests before tuning further; it is the one profile that moved more than the noise.

## Class strength on Normal (floors cleared per wearer)
| Class | Trained | Simple | Trained death rate |
|---|---|---|---|
| Crusader | 2.07 | 1.34 | 61.6% |
| Assassin | 2.01 | 1.28 | 63.2% |
| Cleric | 1.86 | 0.64 | 77.1% |
| Berserker | 1.69 | 1.26 | 73.8% |
| Ranger | 0.96 | 0.74 | 79.3% |
| Bard | 0.96 | 0.59 | 73% |
| Necromancer | 0.95 | 0.74 | 76.3% |
| Mage | 0.83 | 0.72 | 88% |
| Goose | 0.14 | 0.52 | 92.9% |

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
