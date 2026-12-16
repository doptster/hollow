# Power looks report

200 runs per row with `training/tuned/best-policy.json`; the bot always goes deeper after Gary. Each cell: share of runs reaching the stage (95% CI), median floor. Open [report.html](report.html) for the chart.

| Save | Difficulty | Skill | Stage 1 · aura | Stage 2 · shards | Stage 3 · wings | Act I win | Act II clear |
|---|---|---|---|---|---|---|---|
| Fresh save | Normal | expert | 11% (7–16%), floor 8 | 0% (0–2%), floor – | 0% (0–2%), floor – | 91% | 72% |
| Fresh save | Normal | average | 6% (3–10%), floor 8.5 | 0% (0–2%), floor – | 0% (0–2%), floor – | 93% | 66% |
| Fresh save | Normal | casual | 4% (2–7%), floor 8 | 0% (0–2%), floor – | 0% (0–2%), floor – | 85% | 45% |
| Fresh save | Cursed | expert | 3% (1–6%), floor 9 | 0% (0–2%), floor – | 0% (0–2%), floor – | 60% | 10% |
| Fresh save | Cursed | average | 5% (3–9%), floor 9 | 0% (0–2%), floor – | 0% (0–2%), floor – | 47% | 6% |
| Fresh save | Cursed | casual | 1% (0–4%), floor 9 | 0% (0–2%), floor – | 0% (0–2%), floor – | 28% | 2% |
| Full workshop | Normal | expert | 100% (98–100%), floor 1 | 99% (96–99%), floor 4 | 5% (3–9%), floor 9 | 100% | 100% |
| Full workshop | Normal | average | 100% (98–100%), floor 1 | 97% (94–99%), floor 4 | 4% (2–7%), floor 8 | 100% | 100% |
| Full workshop | Normal | casual | 100% (98–100%), floor 1 | 91% (86–94%), floor 4 | 2% (1–4%), floor 7 | 100% | 100% |
| Full workshop | Cursed | expert | 100% (98–100%), floor 1 | 96% (92–98%), floor 4 | 6% (3–10%), floor 8 | 100% | 100% |
| Full workshop | Cursed | average | 100% (98–100%), floor 1 | 96% (92–98%), floor 4 | 2% (1–4%), floor 8 | 100% | 100% |
| Full workshop | Cursed | casual | 100% (98–100%), floor 1 | 97% (93–98%), floor 4 | 2% (1–4%), floor 8 | 100% | 99% |

## Findings

- **New players almost never see a power look.** On a fresh save the bot reaches Stage 1 (5 total armour tiers) in only 1–11% of runs, and only around floor 8–9 in Act II. Stages 2 and 3 never appeared in 1,200 fresh-save runs. Armour drops come too slowly for a single run to get far up the 16-tier ladder.
- **With a full workshop, Stage 2 is the normal look.** Buying all four armour upgrades twice starts the suit at 8 tiers, so Stage 1 shows from floor 1. Stage 2 (shards) follows in 90–99% of runs, typically by floor 4, and in 60–75% of runs before Act I ends.
- **The wings are a rare sight.** Stage 3 (13 tiers) appeared in only 1.5–6% of full-workshop runs, around floors 7–9, and never on a fresh save. Most players will only see wings in long Endless runs. If the wings should be a regular late-run reward, the thresholds could come down (for example 3, 6 and 10 tiers). Nothing was changed; this is a design choice.
- **Side finding: the armour workshop makes runs very safe.** With all four armour upgrades maxed, the bot cleared Act II in 99–100% of runs on both Normal and Cursed, at every skill level. On a fresh save the expert cleared 72% (Normal) and 10% (Cursed). The workshop's starting armour may be worth a balance look. Nothing was changed.
- **Balance is unchanged.** Fresh-save Act I win rates (Normal expert 91%, average 93%, casual 85%) match earlier evaluations, so recording stages did not change how runs play.
