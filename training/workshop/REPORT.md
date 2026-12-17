# Armour workshop balance check

`node tests/train/workshop.cjs --seeds 100`: the tuned bot plays Act I and then Act II (`deeper:true`). Each row is 100 seeds (`333000001+k*104729`) with one workshop setup. No balance was changed.

| Setup | Rust | Normal expert I / II | Normal average I / II | Cursed expert I / II | Cursed average I / II |
|---|---|---|---|---|---|
| fresh | 0 | 92 / 78 | 91 / 61 | 61 / 15 | 39 / 10 |
| helm2 | 65 | 96 / 84 | 98 / 83 | 58 / 23 | 63 / 10 |
| boots2 | 65 | 98 / 87 | 97 / 78 | 79 / 30 | 76 / 13 |
| weapon2 | 65 | 100 / 97 | 100 / 95 | 90 / 55 | 93 / 46 |
| chest2 | 65 | 100 / 99 | 100 / 100 | 95 / 71 | 87 / 61 |
| all1 | 80 | 100 / 99 | 100 / 99 | 100 / 91 | 97 / 81 |
| all2 | 260 | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 |

The figures are the Act I win % and the Act II clear %. The 95% intervals are in `workshop.json`.

## Findings
- **Chest is the strongest slot, then the weapon.** Either one at level 2 (65 rust) takes Normal to 95–100% Act II and roughly quadruples Cursed Act II.
- **Helm and boots are mild.** At level 2 they add 6–22 points on Normal and only small gains on Cursed.
- **Level 1 in every slot (80 rust) already solves Normal** (99%) and takes Cursed Act II to 81–91%.
- **Rust comes quickly.** A Normal Act I win pays about 85 plus kills/4. An Act II clear adds about 156 plus kills, times 1.5 on Cursed. One or two good runs buy `all1`, and about three buy everything.
