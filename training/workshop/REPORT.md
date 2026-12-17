# Armour workshop balance check

`node tests/train/workshop.cjs --seeds 100`: the tuned bot plays Act I and then Act II (`deeper:true`). Each row is 100 seeds (`333000001+k*104729`) with one workshop setup. The first table is from before the nerf, which came out of this check.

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

## After the nerf
Workshop chest tiers now give +25 max HP each (was +50), and workshop weapon tiers +1 damage each (was +2). Tiers found during a run are unchanged, so the fresh, helm and boots rows above still hold. Re-run with `--only chest2,weapon2,all1,all2` (`after-nerf.json`).

| Setup | Normal expert I / II | Normal average I / II | Cursed expert I / II | Cursed average I / II |
|---|---|---|---|---|
| chest2 | 98 / 95 (was 99) | 99 / 90 (was 100) | 90 / 42 (was 71) | 75 / 29 (was 61) |
| weapon2 | 100 / 97 (was 97) | 98 / 94 (was 95) | 86 / 46 (was 55) | 84 / 35 (was 46) |
| all1 | 100 / 100 (was 99) | 99 / 98 (was 99) | 99 / 72 (was 91) | 91 / 52 (was 81) |
| all2 | 100 / 100 (was 100) | 100 / 99 (was 100) | 99 / 99 (was 100) | 100 / 94 (was 100) |

- **Chest:** Cursed Act II clears roughly halve. On Normal it is still a big help.
- **Weapon:** it hardly moves. Most of its power comes from the weapon-level effects (reach, cooldown and the class multipliers), not the flat damage.
- **Workshop progress still matters on Cursed** at level 1 (72% / 52% instead of 91% / 81%). A full workshop still clears almost everything, and on Normal any two upgrades do.
