# What the self-training bot learned

15 generations (61 min). Evaluated on 200 fresh games per difficulty. Open `report.html` for the charts.

| Difficulty | Trained wins | Simple wins | Trained wearers lost | Simple wearers lost |
|---|---|---|---|---|
| easy | 100% (98.1%–100%) | 100% (98.1%–100%) | 0.82 | 2.00 |
| normal | 88% (82.8%–91.8%) | 38% (31.6%–44.9%) | 3.16 | 5.16 |
| cursed | 16% (11.6%–21.7%) | 1.5% (0.5%–4.3%) | 4.72 | 4.05 |

## Findings
- **Normal did not get harder for a trained player.** Average human, 200 seeds: 88% (progression: 88.5%). The ladder is perfect 92.5%, average 88%, casual 79.5%. Raising monster HP from 2.2× to 2.4× was cancelled out by the retrained bot: it now loses 3.2 wearers per Normal win instead of breezing through, but still wins. The untrained baseline did drop (average 38%), so the change is real, but the 70–80% target is still not met for a player who has learned the game.
- **Cursed is more winnable.** Average 16% (was 11%), perfect 15.5%, casual 8%. Still short of the 25–35% expert target.
- **Skill cards improved but are still the weakest kind.** Forced-pick card test, Normal: as trained 88%, always Body 85.5%, always Attack 81.5%, always Skill 71.5% (was 76% in the progression test, but the whole table moved with the new HP). Cursed: as trained 16.5%, Attack 13.5%, Body 9%, Skill 4.5% (was 2%). The heal and cooldown reset more than doubled Skill's Cursed win rate, but on Normal the gap to the best kind is 16.5 points.
- **The bot now takes Skill cards more often, but far short of 15%.** With loot preferences reset to baseline, picks by kind: Body 68.7%, Attack 25.6%, Skill 5.4% (43 skill picks, was 14), Combo 0.3%. The retrain swung from Attack to Body (helm, chest, boots and specials) rather than to Skill.
- **Doors are unchanged:** the bot still prefers Elite rooms (531 of 1,067 door picks) and Shrines over Fights.

## Suggested balance changes (not applied)
- Normal is still too easy for an average player who has learned the game. Rather than another HP bump, the hooks2 features (Absorb level-ups, rarity) add power, so re-check after that retrain; if Normal stays above 85%, cut Normal to 5 wearers instead.
- Skill is the weakest card on both difficulties. Next lever: let Skill cards also give +1 skill charge or a short invulnerability on evolution, or lower their corruption to +5 so they compete with Body.
- Body cards dominate the retrained bot's picks; check that helm crit (+15% per tier) is not over-tuned, since Body includes the helm.
- Cursed at 16% for an average player: leave it, since Curse Levels now cover the long-term challenge for strong players.

## Class strength on Normal (floors cleared per wearer)
| Class | Trained | Simple | Trained death rate |
|---|---|---|---|
| Assassin | 1.74 | 1.16 | 71.7% |
| Berserker | 1.53 | 1.05 | 80.9% |
| Cleric | 1.50 | 0.66 | 81.3% |
| Bard | 1.46 | 0.61 | 70% |
| Crusader | 1.44 | 0.95 | 67.4% |
| Ranger | 1.08 | 0.69 | 75.8% |
| Mage | 0.86 | 0.68 | 86.8% |
| Necromancer | 0.61 | 0.57 | 80.6% |
| Goose | 0.57 | 0.40 | 90.1% |

## Settings that changed most
| Setting | Simple | Trained |
|---|---|---|
| how strongly it drifts back to the middle of the room | 0.15 | 0.58 |
| hire a wearer when fewer than this many are waiting | 0.00 | 3.0 |
| crusader: cast skill 1 when a monster is within this (px) | 160 | 316 |
| assassin: cast skill 1 when a monster is within this (px) | 160 | 313 |
| berserker: monsters closer than this (px) push the wearer away | 140 | 250 |
| preference for Fight doors | 0.00 | -1.8 |
| assassin: if the nearest monster is further than this (px), walk towards it | 320 | 176 |
| necro: monsters closer than this (px) push the wearer away | 140 | 242 |
| mage: cast skill 1 when a monster is within this (px) | 160 | 23 |
| preference for combo cards | 1.0 | -0.70 |
| bard: cast skill 2 when a monster is within this (px) | 160 | 293 |
| berserker: cast skill 2 when a monster is within this (px) | 160 | 291 |
| ranger: cast skill 2 when a monster is within this (px) | 160 | 290 |
| necro: cast skill 1 when a monster is within this (px) | 160 | 284 |
| goose: cast skill 2 when a monster is within this (px) | 160 | 278 |
| ranger: cast skill 1 when a monster is within this (px) | 160 | 277 |
