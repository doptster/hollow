# What the self-training bot learned

20 generations (62 min). Evaluated on 200 fresh games per difficulty. Open `report.html` for the charts.

| Difficulty | Trained wins | Simple wins | Trained wearers lost | Simple wearers lost |
|---|---|---|---|---|
| easy | 100% (98.1%–100%) | 100% (98.1%–100%) | 1.07 | 2.03 |
| normal | 84.5% (78.8%–88.9%) | 42% (35.4%–48.9%) | 3.44 | 5.08 |
| cursed | 8% (5%–12.6%) | 1.5% (0.5%–4.3%) | 4.33 | 4.02 |

## Findings
- **Normal is a little easier than the target.** An average human wins 84.5% (95% CI 79–89%), up from 79% before these tweaks. The skill ladder is perfect 93%, expert 86.5%, average 84.5%, casual 77.5%. The target was 70–80% for an average player, so Normal is now slightly too easy.
- **Cursed is more winnable, but still short of the target.** Win rates are perfect 19.5%, expert 11%, average 8% and casual 5.5%, up from 5 / 6 / 3 / 0%. Players clear about 3 floors on average (2.4–2.7 before). The target was 25–35% for an expert.
- **Skill cards really are weak.** A controlled test on the same 200 games forced one card kind each time (average human, Normal):
  - As trained: 81%
  - Always Body: 89.5%
  - Always Attack: 78%
  - Always Skill: 62%
  On Cursed, always Skill was also lowest (4.5% against 7.5–9.5%). Skills make up a small share of total damage, so +40% to a skill is worth less than +15% to every hit.
- **Body cards are undervalued, not weak.** Always taking Body wins the most on Normal (89.5%). The bot still never picks helm or chest; it takes Body through specials (251) and boots (94).
- **Loot picks by kind:** Attack 53%, Body 43.5%, Skill 3.3% (Skill 15 and Ultimate 11 picks out of 795). Nearly the same as before the tweaks. Training started from the previous policy and kept its card preferences.
- **The Fight heal didn't change door choices:** Elite 521 against Fight 79 (87%).
- **Class ranking as an average human (floors per wearer):**
  - Assassin 1.79, Crusader 1.56, Berserker 1.28, Bard 1.28, Cleric 1.21
  - Necromancer 0.91 (from 0.63), Mage 0.89 (from 0.73), Ranger 0.75 (from 0.67), Goose 0.48 (no change; 92% die)
  The caster buffs helped. Goose is still far behind.
- **Wearer choice:** training and evaluation pick the first wearer in line, the same as the old random order, so these numbers don't yet include the benefit of choosing.

## Suggested balance changes (not applied)
- Skill cards: change what they do instead of adding more percentage. For example, tier I also makes the skill hit everything nearby or adds an effect (slow, heal, extra projectile), and tier II gives a second charge. Then re-run the card-value test with tests/train/cards.cjs.
- Normal: raise monster HP from 2.2× to about 2.35× to bring an average player back to around 80%.
- Cursed: lower monster damage from 2.3× to about 2.0×. HP alone didn't close the gap: wearers still die at about the same rate.
- Goose: the HP buff did nothing. Give the Goose 1 HP per peck or a longer Honk stun.
- Fight vs Elite: a 20% heal isn't enough. Give a Fight +1 card on its loot screen.
- Teach the bot to choose wearers (for example, prefer the strongest class at the front of the line) to measure how much choosing helps.

## Class strength on Normal (floors cleared per wearer)
| Class | Trained | Simple | Trained death rate |
|---|---|---|---|
| Assassin | 1.79 | 1.14 | 83.3% |
| Crusader | 1.56 | 0.99 | 77.8% |
| Berserker | 1.28 | 0.94 | 82.6% |
| Bard | 1.28 | 0.63 | 75.6% |
| Cleric | 1.21 | 0.67 | 83.3% |
| Necromancer | 0.91 | 0.66 | 77.2% |
| Mage | 0.89 | 0.59 | 80.9% |
| Ranger | 0.75 | 0.77 | 69.6% |
| Goose | 0.48 | 0.40 | 91.8% |

## Settings that changed most
| Setting | Simple | Trained |
|---|---|---|
| how strongly it drifts back to the middle of the room | 0.15 | 0.55 |
| preference for the Weapon card | 0.00 | 2.0 |
| preference for helm cards | 0.00 | -2.0 |
| preference for Fight doors | 0.00 | -1.9 |
| assassin: cast skill 1 when a monster is within this (px) | 160 | 314 |
| crusader: cast skill 1 when a monster is within this (px) | 160 | 314 |
| preference for Elite doors | 0.00 | -1.9 |
| necro: monsters closer than this (px) push the wearer away | 140 | 244 |
| ranger: monsters closer than this (px) push the wearer away | 140 | 240 |
| berserker: cast skill 2 when a monster is within this (px) | 160 | 294 |
| cleric: cast skill 1 when a monster is within this (px) | 160 | 293 |
| preference for chest cards | 0.00 | -1.6 |
| goose: monsters closer than this (px) push the wearer away | 140 | 223 |
| necro: cast skill 1 when a monster is within this (px) | 160 | 265 |
| berserker: cast skill 1 when a monster is within this (px) | 160 | 264 |
| hire a wearer when fewer than this many are waiting | 0.00 | 1.9 |
