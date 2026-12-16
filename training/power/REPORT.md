# Power looks report

200 runs per row with `training/tuned/best-policy.json`; the bot always goes deeper after Gary. Each cell: share of runs reaching the stage (95% CI), median floor. Open [report.html](report.html) for the chart.

| Save | Difficulty | Skill | Stage 1 · aura | Stage 2 · shards | Stage 3 · wings | Act I win | Act II clear |
|---|---|---|---|---|---|---|---|
| Fresh save | Normal | expert | 49% (42–56%), floor 7 | 4% (2–7%), floor 9 | 0% (0–2%), floor – | 91% | 72% |
| Fresh save | Normal | average | 49% (42–56%), floor 8 | 2% (1–5%), floor 8 | 0% (0–2%), floor – | 93% | 66% |
| Fresh save | Normal | casual | 39% (33–46%), floor 8 | 2% (1–4%), floor 9 | 0% (0–2%), floor – | 85% | 45% |
| Fresh save | Cursed | expert | 28% (22–35%), floor 7 | 1% (0–3%), floor 9 | 0% (0–2%), floor – | 60% | 10% |
| Fresh save | Cursed | average | 22% (17–28%), floor 6.5 | 1% (0–3%), floor 9 | 0% (0–2%), floor – | 47% | 6% |
| Fresh save | Cursed | casual | 9% (5–13%), floor 7 | 0% (0–2%), floor – | 0% (0–2%), floor – | 28% | 2% |
| Full workshop | Normal | expert | 100% (98–100%), floor 1 | 100% (98–100%), floor 1 | 87% (82–91%), floor 6 | 100% | 100% |
| Full workshop | Normal | average | 100% (98–100%), floor 1 | 100% (98–100%), floor 1 | 82% (76–87%), floor 7 | 100% | 100% |
| Full workshop | Normal | casual | 100% (98–100%), floor 1 | 100% (98–100%), floor 1 | 67% (60–73%), floor 7 | 100% | 100% |
| Full workshop | Cursed | expert | 100% (98–100%), floor 1 | 100% (98–100%), floor 1 | 81% (75–86%), floor 6 | 100% | 100% |
| Full workshop | Cursed | average | 100% (98–100%), floor 1 | 100% (98–100%), floor 1 | 81% (74–85%), floor 6 | 100% | 100% |
| Full workshop | Cursed | casual | 100% (98–100%), floor 1 | 100% (98–100%), floor 1 | 75% (68–80%), floor 7 | 100% | 99% |

## Findings

- **The stages now start at 3, 6 and 10 armour tiers (were 5, 9 and 13).** The first evaluation (kept as before.json) found that new players almost never saw a power look and that the wings were rare even with a full workshop. The thresholds were lowered; this page shows the new numbers.
- **Fresh saves now see the aura in many runs.** On Normal the bot reaches Stage 1 in 39–49% of runs (was 3.5–10.5%), typically around floor 7–8, early in Act II. On Cursed it is 8.5–28% (was 1–5%). Stage 2 still appears only rarely on a fresh save (up to 3.5%), and the wings never do: they remain a reward for upgraded suits.
- **With a full workshop, the wings are now the normal late-run look.** A fully upgraded workshop starts the suit at 8 tiers, so Stages 1 and 2 show from floor 1. The wings follow in 67–87% of runs, typically by floor 6–7 (was 1.5–6%), and in about a quarter of runs before Act I ends.
- **Side finding: the armour workshop makes runs very safe.** With all four armour upgrades maxed, the bot cleared Act II in 99–100% of runs on both Normal and Cursed, at every skill level. On a fresh save the expert cleared 72% (Normal) and 10% (Cursed). This is being looked at separately (training/workshop).
- **Balance is unchanged.** Power looks are cosmetic: win rates are identical to the first evaluation (fresh-save Act I: Normal expert 91%, average 93%, casual 85%).
