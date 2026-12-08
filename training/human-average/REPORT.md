# What the self-training bot learned

54 generations (61 min). Evaluated on 200 fresh games per difficulty. Open `report.html` for the charts.

| Difficulty | Trained wins | Simple wins | Trained wearers lost | Simple wearers lost |
|---|---|---|---|---|
| easy | 100% (98.1%–100%) | 100% (98.1%–100%) | 0.63 | 1.55 |
| normal | 97.5% (94.3%–98.9%) | 75% (68.6%–80.5%) | 2.25 | 4.00 |
| cursed | 24% (18.6%–30.4%) | 2.5% (1.1%–5.7%) | 3.67 | 4.00 |

## Findings
- **Doors let you skip most of the fighting. This is the biggest balance problem.** Shop and Shrine rooms count as a cleared floor, so the human-like bot learned to avoid combat: 69% of its door choices were Shop or Shrine (411 of 600). It walked into the shop 195 times and left without buying. It mostly fights floor 1 and the final boss. This one exploit explains most of why Normal is so easy.
- **Reflexes matter less than strategy.** With the trained strategy, Normal is won 97.5% of the time by an average human (95% CI 94–99%) and 98.5% by a casual one (96–99%). With the simple strategy, every skill level wins only 70–75%. Picking the right doors and cards decides Normal; reaction time barely does.
- **Cursed is where reflexes count.** The trained strategy wins 33.5% with perfect reflexes, 28% as an expert, 24% as average and 19% as casual. That's a sensible ladder for a top difficulty.
- **What changed when it learned to play like a human:**
  - It keeps much more distance: Ranger's danger radius went from 103 to 243 px and Assassin's from 125 to 210 px.
  - It casts skills earlier, because button presses now arrive late.
  - It saves the ultimate until about 3 enemies are up (it was 2).
  - It avoids Elite doors (preference −1.4) in favour of non-combat rooms.
- **Loot is still almost all weapon:** 349 of 387 picks. Boots climbed a little (11 picks), because extra speed helps when you react late.
- **Shrine: Feed still dominates (190 against 26 Pray),** though menu slips now make the bot pray sometimes.
- **Class ranking as an average human (floors per wearer):**
  - Strongest: Assassin 2.15 (38% die), Bard 1.79, Crusader 1.71.
  - Weakest: Necromancer 1.29, Goose 1.09 (94% die) and Ranger 0.89.
  - Ranger fell from mid-table to last once reflexes were slowed: it needs precise kiting that a human can't keep up.

## Suggested balance changes (not applied)
- Doors, fix first: make Shop and Shrine side rooms that don't advance the floor. After leaving one, you still choose a Fight or Elite door for that floor. Or offer at most one non-combat room per run. Re-measure before changing anything else, because this alone may make Normal hard enough.
- Loot: give armour cards a reason to exist (chest +35 HP, helm +10% crit and +20% ult charge, boots +12% speed), or cap the weapon's extra projectiles.
- Fight vs Elite: once the doors are fixed, give a plain Fight a small reward (a heal after clearing it) so it isn't strictly worse than Elite.
- Shrine: make Pray competitive, for example −30 corruption plus a 25% heal.
- Shop: once it's no longer a free skip, make it worth entering: Bandage 4 scrap, Wanted Poster 25 scrap, plus one shop-only upgrade.
- Classes: buff Ranger (more HP or a stronger Leap Back) and Goose (75 → 95 HP, 1 HP per peck). Both struggle without perfect reflexes.
- Targets to re-check after the changes, using the eval script with --dir training/human-average --human average: Normal at about 70–80% for an average human and 40–50% for a casual one; Cursed at about 30–40% for an expert.

## Class strength on Normal (floors cleared per wearer)
| Class | Trained | Simple | Trained death rate |
|---|---|---|---|
| Assassin | 2.15 | 1.47 | 37.5% |
| Bard | 1.79 | 0.93 | 62% |
| Crusader | 1.71 | 1.22 | 69.2% |
| Mage | 1.68 | 0.94 | 75.8% |
| Berserker | 1.66 | 1.11 | 70.4% |
| Cleric | 1.55 | 0.90 | 79.2% |
| Necromancer | 1.29 | 0.86 | 79.2% |
| Goose | 1.09 | 0.53 | 94.2% |
| Ranger | 0.89 | 0.95 | 65.3% |

## Settings that changed most
| Setting | Simple | Trained |
|---|---|---|
| how strongly it drifts back to the middle of the room | 0.15 | 0.57 |
| cleric: cast skill 1 when a monster is within this (px) | 160 | 316 |
| crusader: cast skill 1 when a monster is within this (px) | 160 | 316 |
| preference for helm cards | 0.00 | -1.9 |
| necro: monsters closer than this (px) push the wearer away | 140 | 250 |
| goose: monsters closer than this (px) push the wearer away | 140 | 247 |
| ranger: monsters closer than this (px) push the wearer away | 140 | 243 |
| preference for Fight doors | 0.00 | -1.7 |
| bard: cast skill 1 when a monster is within this (px) | 160 | 295 |
| preference for chest cards | 0.00 | -1.6 |
| assassin: cast skill 1 when a monster is within this (px) | 160 | 291 |
| preference for the Weapon card | 0.00 | 1.5 |
| preference for Elite doors | 0.00 | -1.4 |
| mage: cast skill 1 when a monster is within this (px) | 160 | 46 |
| ranger: cast skill 1 when a monster is within this (px) | 160 | 274 |
| cleric: cast skill 2 when a monster is within this (px) | 160 | 58 |
