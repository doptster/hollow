# HOLLOW

A browser action RPG where you play a cursed suit of armour. Adventurers keep putting you on, and when one dies, the next one picks you up.

- Clear five dungeon floors and beat the boss, Gary (a mimic, allegedly).
- After each cleared floor, absorb one upgrade: a better helm, chest, gauntlets or boots, or a special piece: fire punches, thorns, a mirror visor and rocket boots.
- Corruption makes you stronger and decides which ending you get.

## Features

- **The Armoury:** every run earns rust, even a lost one. Spend it between runs on better starting gear, extra wearers, a bigger loot pile, a starting special piece, or more scrap.
- **Difficulty:** Easy (8 wearers), Normal (6 wearers, 1.4× monster HP, 1.3× monster count) or Cursed (4 wearers, 2.2× HP, 1.7× count, ×1.5 rust). Monsters arrive in waves.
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
| Sir Brenda | Crusader | Sword sweeps; her shield blocks shots | Holy Ground |
| Pip | Assassin | Poison daggers, 30% dodge | Shadow Step |
| Kevin | Mage | Fireballs, auto Frost Nova | Meteor Shower |
| Grandma Edna | Necromancer | Bone bolts; kills rise as skeletons | Mass Grave |
| Doug | Ranger | Piercing arrows | Volley |
| Lute-ella | Bard | Notes; her song heals and speeds her up | Encore (enemies dance) |
| Chef Bernard | Berserker | Frying-pan spins, stronger at low HP | Frenzy |
| Lady Honk | Goose | Pecks, stunning honks | The Flock |
| Brother Gerald | Cleric | Holy bolts, slow healing | Smite |
- **Sound effects**, synthesised in the browser with no audio files.

Progress is saved in your browser's localStorage.

## Play

Open `index.html` in a browser. It's a single file with no build step.

**Controls:** WASD or arrow keys to move (attacks are automatic), Space or Q for your ultimate, Shift to dash (needs Rocket Soles), P to pause, M to mute. On touch screens you get an on-screen joystick and buttons.
