# What the self-training bot learned

18 generations (62 min). Evaluated on 200 fresh games per difficulty. Open `report.html` for the charts.

| Difficulty | Trained wins | Simple wins | Trained wearers lost | Simple wearers lost |
|---|---|---|---|---|
| easy | 100% (98.1%–100%) | 100% (98.1%–100%) | 1.06 | 1.97 |
| normal | 88.5% (83.3%–92.2%) | 50% (43.1%–56.9%) | 3.21 | 4.86 |
| cursed | 11% (7.4%–16.1%) | 1.5% (0.5%–4.3%) | 4.20 | 4.02 |

## Findings
- **Skill cards are much better on Normal, but still the weakest pick.** The same 200 games (average human, Normal), with one card kind forced each time:
  - As trained: 86.5%
  - Always Body: 87%
  - Always Attack: 83%
  - Always Skill: 76% (was 62% before evolutions)
  The gap between Skill and the best kind shrank from 27.5 points to 11. Its confidence interval (70–81%) now touches Attack's (77–88%).
- **On Cursed, Skill is still clearly the worst.** Forced picks win: as trained 7.5%, always Body 6.5%, always Attack 5%, always Skill 2% (was 4.5%). Evolutions help when you live long enough to use them; on Cursed, wearers die before skills pay off.
- **The bot still almost never takes Skill cards.** Loot picks by kind: Attack 53%, Body 43%, Skill 3.1% (14 skill and 11 ultimate picks out of 797) and Combo 0.6% (5). The 1-hour retrain started from the old policy and kept its card preferences, so the target of about 15% Skill picks was not met. This measures what the bot learned, not what is strong.
- **Normal got a bit easier.** Average human: 88.5% (was 84.5%). The skill ladder is perfect 88%, expert 90%, average 88.5%, casual 82%; the top three are within noise of each other. Normal is now above the 70–80% target for an average player.
- **Cursed is slightly more winnable:** perfect 10.5%, expert 9%, average 11%, casual 6% (average was 8%). That is still short of the 25–35% expert target, and the player reaches about 3 floors.
- **Class ranking (floors cleared per wearer, average human):** Assassin 1.79, Crusader 1.60, Berserker 1.57, Cleric 1.38, Bard 1.10, Ranger 0.99, Mage 0.90, Necromancer 0.86, Goose 0.57. Goose is still the weakest.

## Suggested balance changes (not applied)
- Raise Normal monster HP from 2.2× to about 2.4× so Normal stops drifting easier (target 70–80% for an average player).
- Give each skill evolution a small immediate benefit when picked (for example +15% max HP or a cooldown reset), so Skill is a real choice on Cursed too.
- Retrain from scratch with a wider loot prior rather than from the old policy, to see whether the bot learns to take Skill and Combo cards.

## Class strength on Normal (floors cleared per wearer)
| Class | Trained | Simple | Trained death rate |
|---|---|---|---|
| Assassin | 1.79 | 1.23 | 73.6% |
| Crusader | 1.60 | 1.11 | 75% |
| Berserker | 1.57 | 0.99 | 83.1% |
| Cleric | 1.38 | 0.66 | 87.2% |
| Bard | 1.10 | 0.63 | 69.7% |
| Ranger | 0.99 | 0.76 | 73.9% |
| Mage | 0.90 | 0.73 | 78.7% |
| Necromancer | 0.86 | 0.68 | 72% |
| Goose | 0.57 | 0.44 | 92.3% |

## Settings that changed most
| Setting | Simple | Trained |
|---|---|---|
| how strongly it drifts back to the middle of the room | 0.15 | 0.57 |
| assassin: cast skill 1 when a monster is within this (px) | 160 | 317 |
| crusader: cast skill 1 when a monster is within this (px) | 160 | 317 |
| preference for the Weapon card | 0.00 | 1.9 |
| preference for helm cards | 0.00 | -1.9 |
| preference for Fight doors | 0.00 | -1.9 |
| preference for combo cards | 1.0 | -0.74 |
| necro: monsters closer than this (px) push the wearer away | 140 | 239 |
| ranger: cast skill 2 when a monster is within this (px) | 160 | 296 |
| berserker: monsters closer than this (px) push the wearer away | 140 | 237 |
| berserker: cast skill 2 when a monster is within this (px) | 160 | 295 |
| preference for chest cards | 0.00 | -1.6 |
| preference for Elite doors | 0.00 | -1.5 |
| necro: cast skill 1 when a monster is within this (px) | 160 | 278 |
| hire a wearer when fewer than this many are waiting | 0.00 | 2.1 |
| ranger: cast skill 1 when a monster is within this (px) | 160 | 263 |
