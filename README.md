# HOLLOW

A browser action RPG where you play a cursed suit of armour. Adventurers keep putting you on, and when one dies, the next one picks you up. You choose who: each time, pick one of the next three adventurers in line.

![The self-trained bot playing a run of HOLLOW](docs/bot-demo.gif)

*The game's self-trained bot playing a run. It learned its own strategy (how far to keep from monsters, when to cast each skill, which upgrades to take) by playing thousands of games against itself, and it is used to test the game's balance. [Watch it play live](https://doptster.github.io/hollow/bot-demo.html) · [Play the game](https://doptster.github.io/hollow/) · [How the bot trains](#self-training-bot)*

- Clear five dungeon floors and beat the boss, Gary (a mimic, allegedly). Then escape, or go deeper into Act II.
- **Skill gems (trial):** your first two skills each have a socket. After floor 1 you choose one of three gems for the first skill, and that sets your path. Every later pile has a marked card for it: strengthen the gem, add a second one, or swap one the new wearer can't use well. Gems stay in the armour when a wearer dies.

  | Class | Paths |
  |---|---|
  | Mage | **Fire** (burning monsters pass the fire on), **Frost** (hits freeze, frozen monsters shatter), **Lightning** (hits jump to other monsters) |
  | Assassin | **Venom** (poisoned monsters burst into clouds), **Shadow** (skills ready sure critical ambushes), **Blood** (hits and kills heal) |
  | Crusader | **Iron** (takes less damage and hits back), **Blade** (faster, wider swings), **Holy** (ground that burns monsters and heals you) |
  | Necromancer | **Venom**, **Blood**, **Frost** |
  | Ranger | **Fire**, **Shadow**, **Lightning** |
  | Bard | **Lightning**, **Frost**, **Holy** |
  | Berserker | **Blade**, **Blood**, **Fire** |
  | Goose | **Blade**, **Iron**, **Lightning** |
  | Cleric | **Holy**, **Iron**, **Fire** |

  Every class also has a third skill (F, or the third round button) that takes its shape from your first gem:

  | Third skill | With a gem |
  |---|---|
  | Mage: **Spell Orb** rolls slowly through the crowd | Fire: Rolling Sun · Frost: Giant Snowball · Lightning: Ball Lightning |
  | Assassin: **Backstab** appears behind a monster, stabs it and returns | Venom: Viper Bite · Shadow: Five at Once · Blood: Last Drop |
  | Crusader: **Shield Toss** bounces between monsters | Iron: Anvil Toss · Blade: Buzzsaw · Holy: Halo |
  | Necromancer: **Open Grave** holds a crowd with bony hands, then a skeleton climbs out | Venom: Plague Pit · Blood: Hungry Grave · Frost: Cold Grave |
  | Ranger: **Pumpkin Patch** lobs pumpkins that explode when stepped on | Fire: Jack-o'-Lanterns · Shadow: Night Harvest · Lightning: Thunder Pumpkins |
  | Bard: **Big Drum** plays by itself in the middle of the crowd | Lightning: Thunder Drum · Frost: Winter Drum · Holy: Choir Drum |
  | Berserker: **Dinner Time** pulls everyone in, then swings the pan | Blade: Chopping Board · Blood: Rare Steak · Fire: Flambé |
  | Goose: **Angry Egg** explodes, and a goose hatches | Blade: Razor Egg · Iron: Iron Egg · Lightning: Thunder Egg |
  | Cleric: **Falling Bell** drops a church bell on a crowd | Holy: Blessed Bell · Iron: Guardian Bell · Fire: Burning Bell |

  Each of these gems redesigns every skill of its class (Frost Nova can become Flame Nova, Deep Freeze or Static Nova). Level III adds a payoff such as a lightning storm, and two different gems react: with Frost and Lightning, frozen monsters explode in sparks. That makes 81 redesigned skills. A gem from another class's path still works, with a simpler and weaker effect. Rules and numbers are in `src/gems.js`; `node tests/train/gems.cjs --even` measures how strong each path is.
- After each cleared floor, absorb one upgrade: one tap takes the card and moves you on (or take nothing). The loot pile always has one card of each kind, plus a full heal half the time:
  - **Attack:** a Weapon level (every class reads it differently: longer sword, more fireballs, more arrows…), Quick Hands, Keen Edge or Heavy Hitter.
  - **Skill:** evolve one of your skills. Tier I (Evolution) gives it a new effect: Frost Nova makes frozen monsters take +50% damage, Fan of Knives throws 18 piercing daggers, Goose Rush brings a goose ally, and so on for all 27 skills. Tier II (Mastery) adds +50% power. Each tier also cuts the cooldown by 20%, and casting an evolved skill makes the wearer untouchable for a moment (0.3 s, 0.5 s once mastered). Or upgrade the ultimate (+25% charge, +20% power, and half a charge right away).
  - **Combo** (gold): appears once you own both halves. Wildfire (Keen Edge + Smouldering Knuckle): crits set nearby monsters on fire. Spiked Rush (Rocket Soles + Hedgehog Plating): dashing deals 3× thorns. Prism (Mirror Visor + a tier II helm): reflected shots pierce for +50%. Momentum (Quick Hands + any skill upgrade): each skill cast gives +30% attack speed for 3 s.
  - **Body:** a better helm (crit, ult charge), chest (+50 HP and a 20% heal) or boots (speed), or a special piece: fire punches, thorns, a mirror visor or rocket boots.
  Everything stays with the armour, so later wearers benefit too.
- Floors end as soon as the last monster dies. Coins fly to you and you head downstairs.
- Corruption makes you stronger (more damage, faster ultimate) and decides which ending you get. Above 50%, the armour drains its wearer's HP: up to 3 HP/s at 100%, never below 1 HP.

## Features

- **Rooms that fight back:** walk into a powder keg to kick it, break a pillar and it falls on whoever is behind it, and knock monsters into pits, spikes, walls and each other. Several kills in a row by the room are called out and pay coins. Once per floor the ground gives way under the crowd. Each floor has its own layout, and boss rooms have pillars and kegs too.
- **Wear the monsters:** the green button (<kbd>G</kbd> or <kbd>4</kbd>) leaps off your wearer and onto the nearest monster for a few seconds. Each of the eight bodies has its own attack and trick, and goes off with a bang. The catch: your wearer waits without armour, monsters that are closer to them than to you attack them, and they can die while you are out. Press the button again to hurry back. When a wearer dies, the empty armour can grab a monster before the next one arrives.
- **Class skills:** every class has three skills on cooldowns of 4 to 12 seconds (E, R and F, or the round buttons). Crusader: Shield Bash, Bulwark, Shield Toss. Assassin: Fan of Knives, Smoke Bomb, Backstab. Mage: Frost Nova, Blink, Spell Orb. Necromancer: Bone Spear, Soul Drain, Open Grave. Ranger: Explosive Arrow, Leap Back, Pumpkin Patch. Bard: Power Chord, Lullaby, Big Drum. Berserker: Leap Slam, War Cry, Dinner Time. Goose: Honk, Goose Rush, Angry Egg. Cleric: Holy Nova, Mend, Falling Bell. The ultimate locks for 25 seconds after use, so it's always the slowest.
- **Portrait, mobile-game layout:** a 9:16 arena that fills a phone screen, with the side panel stacked below it. On desktop the panel sits beside it.

- **The Armoury:** every run earns rust, even a lost one. Spend it between runs on better starting gear, extra wearers, a bigger loot pile, a starting special piece, or more scrap.
- **Choose your wearer:** at the start of a run and after every death, pick one of the next three adventurers in line. Each card shows their class, HP, speed, attack, skills and ultimate. The others wait their turn.
- **Progress after every run:** the end screen lists records you broke, how much rust until the next Armoury upgrade, the closest achievement, and anything you just unlocked.
- **Hall of the Fallen:** every wearer who ever wore you, how often they fell, their deepest floor and their last words, plus your ten most recent deaths.
- **Class entrances:** each new wearer arrives in style: a superhero landing that cracks the floor (Crusader), a portal (Mage), rising from a grave (Necromancer), a smoke bomb (Assassin), a leap (Ranger), a spotlight (Bard), a charge and skid (Berserker), flying in (Goose) or a beam of holy light (Cleric). Tap or press any key to skip.
- **Daily Curse:** one run a day on Normal with a twist (The Swarm, Too Much Coffee, Glass Cannons, No Snacks, Bad Influence or Open Auditions). Everyone gets the same line-up of wearers that day. Your first attempt is scored, the result can be shared as text, and playing on consecutive days builds a streak.
- **Act II, The Undercroft:** after beating Gary, choose **Go deeper** to carry on the same run, with the same wearers, gear and souls, through four more floors: The Wet Cellar, Beetle Run, Candle Chapel and The Counting House. Monsters get tougher with every floor down there. The last floor ends at a new boss, **The Landlord**. Beating him takes the same rhythm as Gary (see Boss fights).

  Beating him earns the "With Interest" ending, ×1.5 rust for Act II and two achievements, and the Hall records who has beaten him per class. Act II has a brown tint, and the pause screen reads `Act II, floor 7 of 9`.
- **Bigger floors:** ordinary floors are about two and a half times as big as the screen (the first one is smaller) and different every time, with a camera that follows you and a small map. Packs of monsters sleep in their rooms until you come close. One pack holds the gate shut; beat it and take the stairs, or look into the side rooms first: a chest on every floor, and wells, idols and prisoners. Boss floors stay one room. Rules and numbers: `src/big.js`; pictures: `src/r3d/big3d.js`.
- **Ambushes and streaks:** open a fight on a sleeping pack with a skill and everybody in it panics and takes 25% more damage for a moment. Beat packs quickly one after another and you walk, attack and earn faster, up to five steps.
- **Pack leaders:** from floor 2 on, one pack per floor has a big leader with a name and a marked attack you can walk out of. Beat it for a piece of armour or a fat bag of scrap.
- **Greedy shrines:** a stone piggy bank in a side hall. Stand on it and it wakes a wave now, but pays scrap when the floor is done. Up to three times, each one worse; the third adds a free upgrade. Walking past costs nothing.
- **Floors with a twist:** about one floor in three is different: lights out, rising water, nap time (everybody sleeps until you are right next to them) or payday (double scrap and golden slimes that run).
- **Last wishes:** every wearer wants one small thing. Grant it and the armour keeps a small keepsake (damage, health, speed, scrap or ultimate charge) for the rest of the run.
- **Moving Day:** now and then a third door leads to a short bonus ride on a moving wagon, played sideways. At most once per run.
- **Fair arrows:** goblins stop, show a line and then shoot, two at a time at most (three on Cursed), and never from outside the picture.
- **Music that follows the fight:** quiet while you explore, bass and drums when a pack wakes, and a tune of their own for Gary and the Landlord. All of it is made in the browser.
- **Boss fights:** bumping into a boss costs nothing. Every hit is a big attack that is marked on the floor first (0.8 s or more) and never moves its mark, so walking out is always enough. No single blow takes a full health bar. After an attack the boss is worn out for a moment, and your hits do two to three times as much; then the next attack has to charge up again (the blue bar over its head). Stepping out at the last moment, or dashing through, charges your ultimate. Below half health attacks come in a row and small marks fall around you. Rules and numbers: `src/boss.js`; pictures: `src/r3d/boss3d.js`.
  - **Gary:** a leaping bite, a charge from wall to wall (lure him into a pillar and it falls on him), a sweep of the tongue, and a rain of coins.
  - **The Landlord:** a giant stamp, a fan of letters with gaps, a ring of closing locks with one door, a swing of the cane, and two bailiffs (beetles) from the walls.
- **New monsters:** four join the old ones in Act II and in Endless Descent, each with a warning first:
  - **Bull Beetle:** paws the ground, shows a red lane, then charges and stuns itself on a wall.
  - **Tunnel Mole:** burrows (it can't be hit), and a crack opens under you before it bites.
  - **Candle Acolyte:** keeps away and heals a hurt monster every few seconds, with a glowing line to its target. Kill it first.
  - **Coin Mimic:** looks like a scrap pile until you come close, then twitches and lunges.
- **Endless Descent:** after a win (or after Act II), keep going down. Floors keep coming, 12% tougher each time, with a new colour every five floors and a boss every fifth floor, alternating Gary's relatives and the Landlord's (The Landlord's Nephew, The Letting Agent…). Your deepest floor is recorded.
- **Absorb level-ups (switched off for now, `FEAT.perks` in `src/data.js`):** kills drop soul wisps that fill the ring around your level, next to your health bar. Each full ring banks a level without stopping the fight. Once the floor is cleared you pick a small perk for every level (attack speed, crit, skill damage, magnet and more), each stacking to rank V. The armour keeps them when a wearer dies.
- **Gear tiers:** armour upgrades climb a colour ladder, iron, steel blue, violet, then gold, on the armour itself, the loot cards and the gear slots.
- **Loot rarity:** a loot pile can gain an extra Legendary card: Second Skin, Haunted Plate or Bottomless Pockets, each once per run. (Rare cards and the Soul Furnace pay in Absorb levels, so they are off along with them.) Cards flip in one at a time, and a Legendary arrives with a gold burst.
- **Curse Levels:** after your first escape, stack up to 9 curses (Swarming, Thick-Skinned, Short Queue, Hasty Gary…) for up to Heat 27. Each point of heat pays +10% rust. The Hall records your highest heat per class, with heat achievements and two new skins.
- **Wearer bonds and the diary:** dying in the armour (or escaping in it) deepens a wearer's bond. Each bond level unlocks a new line and +5% HP and damage for that wearer, and Bond III unlocks their last chapter. Five pages of the armour's diary unlock as you play and reveal who cursed it.
- **Achievements:** 36 jokey achievements ("A Bad Day at the Office": lose 3 wearers on one floor), awarded with a toast, listed with progress bars in the Hall of the Fallen. The end screen shows the closest one.
- **The Wardrobe:** cosmetic armour skins (The Bucket, Rusty Gold, Bone Plate, Shiny and Righteous, Hollow King, Goose Plume, Everyone's Favourite, Abyssal, Ember-Forged, Voidplate, Master Key), each earned from an achievement. Skins recolour the armour only, so every class keeps its own colours.
- **Death postcards:** the end screen makes a picture of this run's fallen and their last words, to share or save. Saving also works from the preview pages hosted in Claude.
- **Settings:** sound, music, vibration, reduce motion (no shake or flashes; wearers appear instantly), manual aim and tips; a How to play page; a save code to back up your progress or move it to another device; and an erase button. Opens from the title screen and the pause menu.
- **Privacy:** nothing leaves your device: no accounts, ads, analytics or tracking (see `public/privacy.html`).
- **Music and vibration:** a small synthesised music loop, and short vibrations on hits, deaths and big landings on phones that support it. Both can be turned off in the pause menu.
- **Helper and swap gems (trial):** from the second pile on, one extra card may change how you play. It never adds a page or a tap.
  - **Helper gems** (two at most) work on all skills, whoever wears the armour, and each has a price:

  | Helper gem | What it does | The price |
  |---|---|---|
  | Wide | skills cover 35% more ground | 10% less skill damage |
  | Focus | 50% more skill damage | 20% less ground |
  | Echo | every skill happens again half a second later at 40% strength | 25% longer cooldowns |
  | Split | attacks and skills that shoot send two small extra shots | the other shots deal 15% less |
  | Overtime | your helpers hit 40% harder and stay 40% longer | you hit 15% weaker yourself |
  | Second Helping | 30% more healing, and the excess becomes a shield | 15% less damage |
  | Blood Price | 50% more skill damage | each skill costs 3% of your health |
  | Panic Button | when a hit leaves you under 30% health, your first skill goes off for free | once every 10 seconds |

  - **Swap gems** replace a skill: Frost Nova → Hailstorm and Blink → Wax Double (Mage), Bone Spear → Rattle and Soul Drain → Night Shift (Necromancer), Holy Nova → Long Sermon and Mend → Vigil Candle (Cleric), Shield Bash → Groundbreaker and Bulwark → War Banner (Crusader), Fan of Knives → Boomerknives and Smoke Bomb → Price on Your Head (Assassin), Explosive Arrow → Scarecrow and Leap Back → Bramble Run (Ranger), Power Chord → Earworm and Lullaby → Disco Ball (Bard), Leap Slam → Hot Potato and War Cry → Extra Spicy (Berserker), Honk → Flock Off and Goose Rush → Pillow Fight (Goose). Each has its own version for the three element gems of its class.
  - Both stay in the armour when a wearer dies. A swap gem works on every class: it swaps the same slot of whoever comes next. A helper gem the next class can't use sleeps, without its price, and a later pile offers to replace it. The code is in `src/help.js`, `src/swap.js` and `src/swap6.js`; the bot measures their strength with `tests/train/helpers.cjs` (`training/helpers/strength.json`).
- **Promotions:** a wearer who clears a floor alive picks one of two advanced classes, each with a new trick and a new hat. It is gone when they fall; gems and armour stay (`PROMO` in `src/data.js`, the tricks in `src/own.js`, strength measured by the bot with `tests/train/promo.cjs`):
  - **Wizard:** fireballs burst into four rockets. **Chronomancer:** every 8 seconds time stops for the monsters nearby.
  - **Gravelord:** raises one huge skeleton that grows. **Bonecaller:** skeletons rise twice as often and crumble in a blast.
  - **Pathfinder:** shoots faster while moving. **Sharpshooter:** hits up to twice as hard after standing still for a moment.
  - **Warden:** every 15 seconds one hit only goes CLANG and stuns everything nearby. **Avenger:** blocked blows charge up the first skill.
  - **Toxicologist:** poisoned monsters burst when they die. **Phantom:** a dodge means 1.5 seconds as an untouchable ghost that always crits.
  - **Conductor:** every fourth attack hits the whole room. **Rockstar:** dancing monsters hurt their neighbours.
  - **Butcher:** kills make you faster. **Head Chef:** monsters leave snacks that heal and enrage you.
  - **Mother Goose:** three goslings follow you and steal snacks for you. **Golden Goose:** every scrap you pick up makes you hit harder, and stolen snacks heal twice as much.
  - **Saint:** healing at full health bursts out as damage. **Exorcist:** every fourth bolt that hits drops a small bell.
- **Shelved wearers:** the game has one wearer per class for now. Six more are finished but switched off (`SHELF` and `BACK` in `src/data.js`), so no run, page or achievement mentions them. They share a class's skills and gems, but each has one trick of their own (`src/own.js`, strength measured by the bot with `tests/train/own.cjs`):
  - **Barnaby** (Crusader, reach floor 3): every 15 seconds one hit does nothing but go CLANG and stun everything nearby.
  - **Madame Fizz** (Mage, win on Normal or Cursed): fireballs burst into four rockets that fly on to other monsters.
  - **Gravedigger Moss** (Necromancer, mourn 25 wearers): raises one huge skeleton that grows, instead of many small ones.
  - **Twig** (Ranger, defeat 500 monsters): shoots up to 30% faster while moving.
  - **Sister Agnes** (Cleric, win with the "A Decent Bucket" ending): healing at full health builds up and bursts out as damage.
  - **Sir Honksalot** (Goose, win while a Goose wears you): three goslings follow him everywhere and peck.
- **Guided first run:** your very first run starts with Sir Brenda (sturdy and forgiving) and short tips at the top of the arena about skills, the ultimate, pausing and low HP. The loot and door screens explain the choices. Tips can be turned on or off from the pause menu.
- **Bars on the characters:** your health (green) and ultimate charge (blue) float over your head, with your level beside them. Monsters show health in red and, if they have a special attack, a blue bar that fills until they use it. There is no top bar: the floor and your scrap are on the pause screen, and scrap shows between floors and in the shop.
- **Pause to read your wearer:** P, Escape or the ❚❚ button pauses the game and shows what the current wearer can do: HP, damage per hit, attacks per second, crit and speed, then the basic attack, both skills (with their current cooldowns and upgrades), the ultimate and its charge, dash, specials and training.
- **Difficulty:** Easy (8 wearers; monsters have 1.6× HP, 1.1× damage, 1.3× count), Normal (4 wearers; 2.4× HP, 1.7× damage, 1.6× count, 20% faster; from floor 2 on, 10 to 15% more HP, 20 to 50% more damage and up to 35% more monsters, except for Gary) or Cursed (4 wearers; 2.7× HP, 2.3× damage, 2.2× count, 40% faster, ×1.5 rust). Monsters arrive in waves.
- **Crowds:** floors without a boss hold about two and a half times as many monsters, each with about half the health, and they come in packs. Every class can hit several at once: swings are wide, and shots splash onto whatever stands next to their target. A lone boss takes the same damage as before. Each kill pays less scrap, ultimate charge and healing, so a whole floor is worth about the same.
- **Branching paths:** after floors 1 to 3, choose between two doors:
  - **Fight:** a regular floor. Clearing it heals 20% of max HP.
  - **Elite:** 70% as many monsters, but fast, tough or splitting ones, for double scrap.
  - **Shop:** a side room: spend scrap on healing or an extra wearer, then you still fight the floor.
  - **Shrine:** a side room: trade corruption for power, or pray for another wearer, then you still fight the floor.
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
| Lady Honk | Goose | Pecks that can steal scrap and a snack (+3 HP), thick down that soaks up 25% of every hit, stunning honks | The Flock |
| Brother Gerald | Cleric | Holy bolts that heal him, 2× damage to skeletons | Smite |

The Goose used to be the weakest wearer by far; how her down and snacks were tuned is in `training/goose/strength.json`.

- **3D cast:** the game is drawn in real-time 3D. The curse always looks the same (yellow button eyes, sharp teeth and a tongue that trails like a scarf), and the armour reshapes itself around whoever puts it on: a teapot for Grandma Edna, a church bell for Brother Gerald, an upturned mop bucket for Kevin. All 15 wearers have their own, and you can see them inside the mouth. Armour upgrades show on every shape: the helm's rim takes the tier colour, horns grow, and a tier 4 helm gives the curse gold teeth. The characters are original, sculpted in code (`art/`) and packed into `src/r3d/cast-data.js`. Settings can switch back to the 2D art described below.
- **Class looks (2D):** each class wears its own suit over the armour, so you can tell them apart at a glance: a blue cape (Crusader), a dark hood and strap (Assassin), a violet robe and pointed hat (Mage), a dark hood and green robe (Necromancer), a green mantle and quiver (Ranger), puffed pink sleeves (Bard), red spiked pauldrons (Berserker), white with an orange tail (Goose) and a cream tabard (Cleric). The armour starts with a plain Padded Tunic in a darker shade of the wearer's class colour. A class emblem sits on the helm, on the back, next to the wearer's name in the HUD and on the wearer cards, the Hall of the Fallen, the pause screen and the death postcards.
- **Homing shots:** basic ranged attacks (fireballs, bones, arrows, notes, holy bolts and daggers) curve towards the monster ahead of them, so a dodging bat or a sidestepping skeleton still gets hit. A fan of shots spreads over different monsters. Ultimates fly straight.
- **Sprite art (on by default):** every class, the allies (the Necromancer's skeletons, ghosts and geese) and every monster (Gary and the Landlord included) are drawn with pixel-art sprites from **DawnLike** by DragonDePlatino, with DawnBringer's palette (CC-BY-SA 3.0; see `src/sprites/CREDITS.md`). The 16 px art is redrawn at 6x with smooth outlines and soft shading (`scripts/hd-sprites.py`), so it stays sharp on phone and desktop screens. Turn it off in Settings > Sprite art to get the drawn look back everywhere. Warnings, trait icons and health bars are unchanged. Wardrobe skins tint the whole sprite (and add their crown, halo, bucket or plume), and armour upgrades recolour the helm, chest and boots in their tier colour (faces and hands keep their colour); a tier 4 helm or chest adds a gold glow. The two-frame sprites get extra motion from the game: heroes hop, squash and kick up dust while walking, lean into melee swings and recoil with a muzzle flash on ranged shots; monsters hop or bob, tremble and swell while winding up, stretch when charging, snap forward when they bite and squash when hit (Reduce motion keeps just the frames). As the pack asks, its artist's own sprite, Platino, is hidden somewhere in the game.
- **Power looks:** the stronger your armour, the grander the wearer looks. Effects stack in three stages, counted from the total tiers of helm, chest, weapon and boots (out of 16): a soul aura with drifting souls at 3, plus three orbiting crystal shards at 6, plus pale ghost wings at 10. They show on both the sprite and the drawn look, and allies (the Necromancer's skeletons, ghosts and the Goose's geese) carry the same stage at their smaller size; with Reduce motion they hold still.
- **Monster tells:** modded monsters show an icon for each modifier (chevrons for fast, a shield for tough, three dots for splits). Goblins draw a dashed aim line just before they throw, and bosses mark the floor where each attack will land.
- **Last Words:** the game keeps the last few seconds of play in memory, so every death can be saved as a short vertical video: slow-motion ending, the wearer's last words and a gravestone with their epitaph. It works in every graphics style, nothing leaves the device unless you share it, and Settings turns it off (`src/clip.js`).
- **Dare a friend:** after a run, send a link. It opens the same line-up of adventurers on the same difficulty, with your fallen wearer's grave (and last words) on the floor where they died. The whole dare is a few numbers inside the link, so there is no server and nothing personal in it (`src/dare.js`).
- **Sound effects**, synthesised in the browser with no audio files.

Progress is saved in your browser's localStorage.

## Trials (only in the test-panel build)

Experiments that can be switched on in the title screen of `npx vite build --mode tester`. The normal game has no button for them and never uses them.

- **Room toys** (`toys` in `store.wild`, rules in `src/toys.js`, pictures in `src/r3d/toys3d.js` and `src/toys2d.js`, tests in `tests/t41.js`). Things in the room you use on purpose:
  - **Kegs** may hold ice (freezes the crowd), slime (glues it down) or honey (the others chase and bite whoever is covered).
  - **Chandelier:** run into its rope and it drops on everybody under it, then burns.
  - **Levers** open trapdoors or raise spikes. The dashes on the floor show which ones.
  - **Mine cart:** step in and it races along the rails to another room, through whatever is in the way.
  - **Removal Troll:** a big monster that throws kegs and walks through pillars. Wear it and you do the same.
  - **Combos:** 13 named ones, such as dropping a chandelier on frozen monsters. A new one pays 12 scrap, a repeat 4, and the pause screen lists them.
  - The bot uses all of it on purpose. The watch-the-bot page has a switch for it.
- **Moving Day:** the phone is held sideways and the dungeon is a wagon train without walls. Knock monsters overboard, duck the low signs, hold on for the bumps. The bot finds it easier than the normal game, so it needs balancing before it could join. Rules and numbers: `src/wild.js`; pictures: `src/r3d/wild3d.js`.

## Play

- **On the web or your phone:** https://doptster.github.io/hollow/ (updated automatically on every push to `main`). On a phone, use *Add to Home Screen* to install it: it opens full-screen and works offline.
- **Controls:** WASD or arrow keys to move (attacks are automatic), E, R and F for your class skills, Space or Q for your ultimate, Shift to dash (needs Rocket Soles), P to pause, M to mute. On a phone, drag anywhere on the arena to move (a floating joystick appears under your thumb), tap the round skill, Ult and Dash buttons, and tap ❚❚ to pause.

## Develop

Needs Node 20+.

```bash
npm install
npm run dev
```

That serves the game with instant reload at http://localhost:5173. The same command also prints a Network address: open it on a phone on the same Wi-Fi to test there.

| Command | What it does |
|---|---|
| `npm run dev` | Local server with instant reload (also reachable from your phone on the same Wi-Fi) |
| `npm run build` | `dist/`: the installable web app. `dist/index.html` is also a complete single-file copy of the game |
| `npm run build:tester` | `dist-tester/`: the game with a test panel to switch wearer mid-fight, try any skill, helper or swap gem, jump to a floor and see the frame rate |
| `npm run build:demo` | Rebuilds `bot-demo.html`, where the balance-test bot plays live |
| `npm test` | Builds the game and runs every automated check (see [`tests/`](tests/README.md)) |
| `npm run icons` | Re-renders the app icons in `public/` from the game's own model of the empty armour |
| `npm run sculpt` | Rebuilds the 3D characters from `art/cast.js` (add names, such as `npm run sculpt edna pip`, to rebuild only those) |

**Code layout** (`src/`):
- `main.js`: the entry point and frame loop.
- `state.js`: shared basics and saving.
- `data.js`: all the content (classes, skills, enemies, floors, wearers).
- `game.js`: the simulation.
- `draw.js`: the canvas.
- `r3d/`: the 3D view. `bite.js` holds the wearers and how they move; `models.js` and `poses.js` hold the monsters.
- `ui.js`: menus and the side panel.
- `input.js`: controls.
- `audio.js`: sound.
- `pwa.js`: offline support.
- `hooks.js` and `bot.js` are only used by the test and demo builds.

<a id="self-training-bot"></a>**Self-training bot:** `src/policy.js` describes the bot's behaviour as about 60 tunable numbers: how far it keeps from monsters, when it casts each skill, and which cards, doors and shop items it prefers. Training evolves those numbers by playing thousands of headless games.

The bot can also play like a person. A human profile (`HUMAN` in `src/policy.js`) adds:
- a reaction delay
- fewer steering changes per second
- imprecise steering
- missed shots
- occasional "looked away" pauses
- late button presses
- sometimes picking the second-best card or door

The profiles are `perfect` (the raw bot), `expert` (150 ms), `average` (250 ms) and `casual` (350 ms).

A playstyle report in [`training/playstyle/`](training/playstyle/report.html) traces 300 bot runs: heatmaps of where the suit stands and where monsters die, where wearers fall, what deals the damage, class stats and fun facts (`node tests/train/playstyle.cjs`, then `node tests/train/playstylereport.cjs`). The armour workshop was checked in [`training/workshop/`](training/workshop/REPORT.md): chest and weapon were the strongest buys, so workshop chest tiers now give +25 HP and workshop weapon tiers +1 damage (half of an in-run tier). That roughly halves the Cursed Act II gain from the chest (`node tests/train/workshop.cjs`). Power looks were measured in [`training/power/`](training/power/REPORT.md): with the stages at 3, 6 and 10 tiers, a fresh save reaches the aura in 39–49% of Normal runs (was 3.5–10.5% at 5, 9 and 13), and with a full armour workshop the wings show by floor 6–7 in 67–87% of runs (was 1.5–6%) (`node tests/train/power.cjs`, then `node tests/train/powerreport.cjs`). Homing shots were evaluated in [`training/homing/`](training/homing/REPORT.md): Normal moves from 91.5% to 94% for an expert, Cursed from 46% to 52%, and the Ranger gains most (0.93 to 1.34 floors per life). Act II was evaluated with the same tuned policy in [`training/act2/`](training/act2/REPORT.md): Act I is unchanged (91.5% for an expert on Normal), and after one tuning pass on the Landlord (1000 hp, 22 damage) an expert clears Act II 68% of the time, an average player 59% (`node tests/train/act2.cjs`, then `node tests/train/act2report.cjs`). The latest balance round (harsher Swarming and Elite Everything, a sturdier Goose, bigger elite rooms) was evaluated with the tuned policy in [`training/round2/`](training/round2/REPORT.md): Normal stays at 90% for an expert, Swarming now costs 1.7 points per heat, and Elite Everything and the Goose still need work. Round 3 in [`training/round3/`](training/round3/REPORT.md) gave the Goose a longer, harder peck (40 px, 0.75× damage), lifting it from 0.14 to 0.40 floors per life, and found the bot picks Elite doors at random rather than for the scrap. The current policy was trained as an average human under the balance tweaks (stronger Skill/helm/chest cards, easier Cursed, class buffs, a heal after a Fight); see [`training/balance/`](training/balance/REPORT.md). `node tests/train/cards.cjs --dir training/balance` replays it forcing one card kind at a time, to tell a weak card from an unpopular one. Earlier runs: door fix and Attack/Skill/Body rewards in [`training/rewards/`](training/rewards/REPORT.md), the average human under the old rules in [`training/human-average/`](training/human-average/REPORT.md), and the perfect-reflex run in [`training/`](training/REPORT.md).

```bash
npm run build:test
node tests/train/train.cjs --total-hours 1 --human average --out training/balance --init training/rewards/best-policy.json
node tests/train/eval.cjs --dir training/balance --human average
node tests/train/report.cjs --dir training/balance
```

- `train.cjs` resumes from `<out>/checkpoint.json` if it exists. `--init` starts a new run from a saved policy.
- `eval.cjs` compares the trained bot with the simple bot on fresh games, under all four human profiles.
- `report.cjs` writes `report.html` and `REPORT.md` into the folder.
- The bot demo (`npm run build:demo`) plays with that policy. Pick a class by its face, and set the speed and how well the bot plays.

**Deploying:** a GitHub Action runs the tests on every pull request. On `main` it also publishes `dist/` to GitHub Pages. To turn this on, set *Settings → Pages → Source* to **GitHub Actions** once.
