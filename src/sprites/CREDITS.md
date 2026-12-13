# Sprite credits

`heroes-0x72.png`: hero frames from **DungeonTileset II** by **0x72**,
https://0x72.itch.io/dungeontileset-ii, one row per class, 9 frames of
16 × 28 each (idle 0-3, run 4-7, hit 8):

| HOLLOW class | 0x72 sprite |
|---|---|
| Crusader | knight_m |
| Ranger | elf_m |
| Mage | wizzard_m |
| Assassin | lizard_m |

`monsters-0x72.png`: monster frames from the same pack, one row per HOLLOW
monster (row heights and frame counts are listed in `MON` in `src/draw.js`):

| HOLLOW monster | 0x72 sprite | Frames |
|---|---|---|
| Slime | tiny_zombie | idle 4, run 4 |
| Skeleton | skelet | idle 4, run 4 |
| Bat | imp | idle 4, run 4 |
| Goblin | goblin | idle 4, run 4 |
| Bull Beetle | masked_orc | idle 4, run 4 |
| Tunnel Mole | chort | idle 4, run 4 |
| Candle Acolyte | orc_shaman | idle 4, run 4 |
| Coin Mimic | chest_mimic_open | 3 (closed to open) |
| Gary | chest_full_open | 3 (closed to open), drawn at 4x |
| The Landlord | big_demon | idle 4, run 4 |

The Necromancer's skeleton minions reuse the skelet row (run frames, smaller
and with a teal glow so they read as allies).

The frames were taken from a public mirror of the pack on GitHub. Where the
official files' checksums were available, the mirror's pixels were checked
against them and are identical (the mirror re-saved the PNGs).

Licence: CC0 1.0 (public domain). The creator writes on the pack page:
"You can use this tileset for whatever you like (CC-0)." Attribution is
not required but is given here with thanks.
