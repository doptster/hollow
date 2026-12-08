# Tests

Playwright scripts that drive the game headless. Run everything with:

```bash
npm test
```

That builds `dist-test/` (the game plus a `window.T` hook the scripts use) and `dist/`, then runs `run-all.js`. To run one script, build first with `npm run build:test`, then for example `cd tests && node t3.js`.

| Script | What it checks |
|---|---|
| `t3.js` | 17 regression checks: runs, doors, shop, shrine, elites, Armoury, saving |
| `t6.js` | Each class's on-hit effect (burn, poison, freeze and so on) |
| `t7.js` | Weapon upgrade levels and auto-advance when a room is clear |
| `t8.js` | Corruption HP drain above 50 |
| `t11.js` | Class skills: all 18 fire, respect cooldowns and do something; the 25 s ultimate lockout; E/R keys and phone buttons |
| `t10.js` | Portrait layout on an emulated iPhone 13: fits the screen, touch-drag moves, Ult and Dash buttons |
| `sim.js` | Balance: a bot that stands still |
| `sim2.js` | Balance: the kiting bot (uses skills), 2 batches of 12 runs on Normal. `node sim2.js noskills` turns skills off |
| `t12-pwa.js` | Installable app: manifest served, service worker takes over, the game reloads with the server shut down (offline), and `dist/index.html` works on its own |
| `train/train.cjs` | Self-training: evolves the bot policy (`src/policy.js`) with an evolution strategy, checkpointing to `training/` (or `--out`); `--human` trains under a human profile |
| `train/eval.cjs` | Trained vs simple bot on fresh games, every difficulty, per class |
| `train/report.cjs` | Builds `report.html` and `REPORT.md` for a training folder (`--dir`) |
| `tdemo.js` | Smoke test for `bot-demo.html` |

`npm run build:demo` regenerates `bot-demo.html` from `src/bot.js`: the game with a bot playing live (Trained or Simple), a danger-zone ring, a direction arrow and a 1×/2×/4× speed toggle.
