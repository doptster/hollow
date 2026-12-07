# Tests

Playwright scripts that drive the game headless. They need Node and `playwright` with Chromium.

```bash
./tests/build.sh
```

Then run any script from inside `tests/`, e.g. `cd tests && node t3.js`.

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
| `tdemo.js` | Smoke test for `bot-demo.html` |

`build.sh` also regenerates `bot-demo.html` (via `mkdemo.py`): the game with the kiting bot playing live, a danger-zone ring, a direction arrow and a 1×/2×/4× speed toggle.
