# What the self-training bot learned

36 generations (40 min). Evaluated on 200 fresh games per difficulty. Open `report.html` for the charts.

| Difficulty | Trained wins | Simple wins | Trained wearers lost | Simple wearers lost |
|---|---|---|---|---|
| easy | 99.5% (97.2%–99.9%) | 100% (98.1%–100%) | 0.63 | 1.24 |
| normal | 99.5% (97.2%–99.9%) | 70.5% (63.8%–76.4%) | 1.62 | 3.77 |
| cursed | 37% (30.6%–43.9%) | 4.5% (2.4%–8.3%) | 3.32 | 3.93 |

## Findings
- **Normal is too easy for a skilled player.** The trained bot wins 99.5% of Normal runs (95% CI 97–100%) and loses 1.6 wearers per run. The simple bot wins 70.5% (64–76%). Normal plays more like Easy (99.5–100% for both bots) than the middle step it should be.
- **Cursed is the real difficulty.** The trained bot wins 37% (31–44%), up from 4.5% for the simple bot. It's hard but beatable, which suits a top tier.
- **Loot is a single choice: always the weapon.** The trained bot took the weapon card in all 441 loot picks. It learned to rank helm, chest and specials far below it. Armour cards don't compete with the damage upgrade.
- **The shop is never worth a visit.** Both bots left the shop without buying in every visit (116 for the trained bot, 136 for the simple one), and the trained bot learned to avoid Shop doors. Healing and the 40-scrap Wanted Poster don't pay off for their cost.
- **Elite beats Fight.** The trained bot never picked a plain Fight door when another option was shown. It took Elite 242 times: fewer monsters for double scrap is strictly better than a full wave.
- **Shrine: always feed.** In all 241 shrine visits the trained bot fed the shrine (a free upgrade for +25 corruption) and never prayed.
- **Goose is the weakest class by a wide margin:** 0.96 floors per life, and 95% of Goose wearers die. That's under half the trained average of about 1.9. Assassin (2.57 floors per life, 34% die) and Bard (2.43) are the strongest. With good play Bard jumps from the weakest tier to near the top, so it's skill-heavy rather than underpowered.
- **What the bot learned in fights:** Mage, Necromancer and Goose kite much wider (danger radius 200–250 px against the baseline's 140), while Bard fights close (90 px). It pulls harder towards the room centre (weight 0.42 against 0.15), which avoids getting cornered, and it saves the ultimate until about 2 or more enemies are alive.

## Suggested balance changes (not applied)
- Normal: raise enemy HP or damage by about 15–20%, or add one enemy per wave, aiming for about 80–85% for strong play. Re-check with the eval script (tests/train/eval.cjs) afterwards.
- Loot: make armour cards matter by giving helm, chest and boots a stat the weapon can't (for example max HP, damage reduction or speed), or offer the weapon card less often.
- Shop: make it worth the door. Cheaper Bandage and Poster, a shop-only upgrade, or a discount scaled with corruption.
- Fight vs Elite: give plain Fight a reward of its own (a guaranteed card or a small heal), or make Elite more dangerous (2 modifiers per elite on later floors).
- Shrine: make Pray competitive. For example −35 corruption, or a small heal on top of the wearer.
- Goose: buff its base stats or a skill by about 20%, then re-run the class table.

## Class strength on Normal (floors cleared per wearer)
| Class | Trained | Simple | Trained death rate |
|---|---|---|---|
| Assassin | 2.57 | 1.88 | 33.8% |
| Bard | 2.43 | 0.91 | 51.7% |
| Crusader | 2.23 | 1.47 | 44.6% |
| Berserker | 2.00 | 1.21 | 45.6% |
| Cleric | 1.97 | 0.68 | 73.4% |
| Ranger | 1.84 | 0.60 | 65.6% |
| Mage | 1.63 | 0.97 | 61.5% |
| Necromancer | 1.33 | 0.84 | 88.9% |
| Goose | 0.96 | 0.62 | 94.7% |

## Settings that changed most
| Setting | Simple | Trained |
|---|---|---|
| preference for helm cards | 0.00 | -1.9 |
| goose: monsters closer than this (px) push the wearer away | 140 | 247 |
| how strongly it drifts back to the middle of the room | 0.15 | 0.42 |
| preference for the Weapon card | 0.00 | 1.7 |
| crusader: cast skill 1 when a monster is within this (px) | 160 | 291 |
| cleric: cast skill 1 when a monster is within this (px) | 160 | 286 |
| necro: monsters closer than this (px) push the wearer away | 140 | 227 |
| assassin: cast skill 2 when a monster is within this (px) | 160 | 53 |
| preference for Fight doors | 0.00 | -1.3 |
| preference for chest cards | 0.00 | -1.2 |
| cleric: cast skill 2 when a monster is within this (px) | 160 | 65 |
| mage: cast skill 1 when a monster is within this (px) | 160 | 67 |
| mage: cast skill 2 when a monster is within this (px) | 160 | 245 |
| mage: monsters closer than this (px) push the wearer away | 140 | 197 |
| assassin: cast skill 1 when a monster is within this (px) | 160 | 238 |
| preference for special pieces | 0.00 | -0.95 |
