# Act II balance report

200 runs per row with `training/tuned/best-policy.json`, no retraining; the bot always goes deeper after Gary. Open [report.html](report.html) for the chart.

| Difficulty | Skill | Act I win | Act II before | Act II after | Act II of Act I winners | Ends on 6/7/8/9 | Timeouts |
|---|---|---|---|---|---|---|---|
| normal | expert | 91.5% | 73.0% (66–79%) | 68.0% (61–74%) | 74.3% | 2 / 2 / 5 / 38 | 1 |
| normal | average | 89.5% | 65.0% (58–71%) | 59.0% (52–66%) | 65.9% | 1 / 6 / 2 / 52 | 0 |
| normal | casual | 80.5% | 41.5% (35–48%) | 28.0% (22–35%) | 34.8% | 7 / 2 / 8 / 88 | 3 |
| cursed | expert | 46.0% | 14.0% (10–19%) | 10.5% (7–16%) | 22.8% | 15 / 11 / 12 / 33 | 0 |
| cursed | average | 39.0% | 6.0% (3–10%) | 4.0% (2–8%) | 10.3% | 11 / 16 / 15 / 28 | 0 |
| cursed | casual | 28.0% | 0.5% (0–3%) | 1.0% (0–4%) | 3.6% | 13 / 15 / 8 / 18 | 0 |

## Findings

- **Act I is unchanged.** Expert bots on Normal still win Act I 91.5% of the time (87-95%), inside the 87-93% target, as are the average and casual bots (89.5% and 80.5%). Going deeper only adds floors after Gary.
- **Act II is a little easier than planned for experts.** After the one tuning pass, expert bots on Normal clear Act II 68% of the time (61-74%). That is down from 73% but still above the 50-65% target, although the range overlaps it. Average bots clear it 59% of the time, inside the target. Per the plan, there was no second pass.
- **The Landlord is the wall, as intended.** 81% of expert Act II losses on Normal now happen on his floor (38 of 47), and 88 of 105 for casual bots. Floors 6-8 cost few lives: the new monsters' warnings are readable even to the bot.
- **The tuning pass: Landlord 800 to 1000 hp, 18 to 22 damage.** It moved expert clears from 73% to 68%, average from 65% to 59%, and casual from 41.5% to 28%. The weaker the player, the more the extra hp and damage hurt, because the fight lasts longer.
- **Cursed Act II is for the very best.** On Cursed, expert bots clear Act II 10.5% of the time (23% of those who beat Gary), and casual bots 1%. Act II is optional, so this is an extra challenge rather than a wall.
- **The acolyte fix removed the stalemates.** Before acolytes stopped healing each other, 16 of 200 expert runs timed out at 45 minutes in the Candle Chapel. Now 1 of 200 does on Normal (3 casual), and runs take about 8.5 minutes.
- **Class spread carries over.** In Act II runs, Crusader (1.90 floors per life), Assassin (1.51) and Cleric (1.42) lead, and Mage (0.33) and Goose (0.26) still trail, as in Act I.
