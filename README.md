# HOLLOW

A browser action RPG where you play a cursed suit of armour. Adventurers keep putting you on, and when one dies, the next one picks you up.

- Clear five dungeon floors and beat the boss, Gary (a mimic, allegedly).
- After each cleared floor, absorb one upgrade: a **Weapon** level, a better helm, chest or boots, or a special piece. The Weapon card is always offered, and every class reads it differently: longer sword, more fireballs, bigger poison clouds, more arrows, and so on. The level stays with the armour, so later wearers benefit too: fire punches, thorns, a mirror visor and rocket boots.
- Floors end as soon as the last monster dies. Coins fly to you and you head downstairs.
- Corruption makes you stronger (more damage, faster ultimate) and decides which ending you get. Above 50%, the armour drains its wearer's HP: up to 3 HP/s at 100%, never below 1 HP.

## Features

- **Class skills:** every class has two skills on cooldowns of 5 to 12 seconds (E and R, or the round buttons). Crusader: Shield Bash, Bulwark. Assassin: Fan of Knives, Smoke Bomb. Mage: Frost Nova, Blink. Necromancer: Bone Spear, Soul Drain. Ranger: Explosive Arrow, Leap Back. Bard: Power Chord, Lullaby. Berserker: Leap Slam, War Cry. Goose: Honk, Goose Rush. Cleric: Holy Nova, Mend. The ultimate locks for 25 seconds after use, so it's always the slowest.
- **Portrait, mobile-game layout:** a 9:16 arena that fills a phone screen, with the side panel stacked below it. On desktop the panel sits beside it.

- **The Armoury:** every run earns rust, even a lost one. Spend it between runs on better starting gear, extra wearers, a bigger loot pile, a starting special piece, or more scrap.
- **Difficulty:** Easy (8 wearers), Normal (6 wearers; monsters have 1.8× HP, 1.5× damage, 1.6× count, 20% speed) or Cursed (4 wearers; 2.6× HP, 2× damage, 2.2× count, ×1.5 rust). Monsters arrive in waves.
- **Branching paths:** after floors 1 to 3, choose between two doors:
  - **Fight:** a regular floor.
  - **Elite:** monsters that are fast, tough or split when they die, for double scrap.
  - **Shop:** spend scrap on healing or an extra wearer, with no fighting.
  - **Shrine:** trade corruption for power, or pray for another wearer.
- **Automatic attacks:** your wearer attacks the nearest enemy on their own; you steer. Manual aim is in the pause menu.
- **Ultimates:** a meter fills over time and with kills. Press Space or Q when it's full.
- **Every wearer is a class:**

| Wearer | Class | Attack | Ultimate |
|---|---|---|---|
| Sir Brenda | Crusader | Sword sweeps that stun; her shield blocks shots | Holy Ground |
| Pip | Assassin | Poison daggers, 30% dodge | Shadow Step |
| Kevin | Mage | Long-range fireballs with wide explosions that burn; auto Frost Nova | Meteor Shower |
| Grandma Edna | Necromancer | Bone bolts that slow; kills rise as skeletons | Mass Grave |
| Doug | Ranger | Piercing arrows that can pin enemies | Volley |
| Lute-ella | Bard | Notes that heal her and can make monsters dance | Encore (enemies dance) |
| Chef Bernard | Berserker | Frying-pan spins with lifesteal, stronger at low HP | Frenzy |
| Lady Honk | Goose | Pecks that can steal scrap, stunning honks | The Flock |
| Brother Gerald | Cleric | Holy bolts that heal him, 2× damage to skeletons | Smite |
- **Sound effects**, synthesised in the browser with no audio files.

Progress is saved in your browser's localStorage.

## Play

Open `index.html` in a browser. It's a single file with no build step.

**Controls:** WASD or arrow keys to move (attacks are automatic), E and R for your two class skills, Space or Q for your ultimate, Shift to dash (needs Rocket Soles), P to pause, M to mute. On a phone, drag anywhere on the arena to move (a floating joystick appears under your thumb) and tap the round Ult and Dash buttons.

## Testing

Open `bot-demo.html` to watch the balance-test bot play live. The automated checks and balance bots are in [`tests/`](tests/README.md).
