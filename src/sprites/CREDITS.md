# Sprite credits

`dawnlike.png` holds every sprite the game draws when Settings > Sprite art is on (the default). All of it is cut
from **DawnLike** (16x16 Universal Rogue-like tileset, v1.81) by **DragonDePlatino**, using the palette by
**DawnBringer**. Each row is one character with its two animation frames (16 × 16 each).

Licence: **CC-BY-SA 3.0** (https://creativecommons.org/licenses/by-sa/3.0/). This file, `dawnlike.png`, is a
rearranged excerpt of DawnLike and is shared under the same licence. The licence covers the art only; the game's
code is not affected.

The game draws `dawnlike-hd.png`, a redraw of `dawnlike.png` at 6x (96 × 96 frames) made by
`scripts/hd-sprites.py`: Scale3x, then smoothed outlines in the same palette, then soft shading.
`dawnlike-hd-faces.png` holds only its skin pixels, so armour tints leave faces and hands alone. Both are
derived from DawnLike and shared under the same CC-BY-SA 3.0 licence.

As the pack's readme requests, the game hides the artist's own sprite, Platino, somewhere in the game.

| Row | HOLLOW character | DawnLike sheet (row, column) |
|---|---|---|
| 0 | Crusader | Characters/Player (3, 1) |
| 1 | Ranger | Characters/Player (3, 2) |
| 2 | Mage | Characters/Player (3, 6) |
| 3 | Assassin | Characters/Player (4, 2) |
| 4 | Necromancer | Characters/Player (3, 7) |
| 5 | Berserker | Characters/Player (11, 1) |
| 6 | Cleric | Characters/Player (4, 0) |
| 7 | Bard | Characters/Player (3, 3) |
| 8 | Goose (and goose allies) | Characters/Avian (4, 3) |
| 9 | Slime | Characters/Slime (0, 3) |
| 10 | Skeleton (and Necromancer minions) | Characters/Undead (2, 0) |
| 11 | Bat | Characters/Avian (11, 0) |
| 12 | Goblin | Characters/Player (14, 0) |
| 13 | Bull Beetle | Characters/Pest (10, 0) |
| 14 | Tunnel Mole | Characters/Rodent (2, 2) |
| 15 | Candle Acolyte | Characters/Humanoid (2, 1) |
| 16 | Coin Mimic | Items/Chest0 (0, 0) closed, (0, 1) open |
| 17 | Gary | Items/Chest0 (0, 3) closed, (0, 4) open |
| 18 | The Landlord | Characters/Demon (1, 3) |
| 19 | Ghost ally | Characters/Undead (4, 0) |
| 20 | Platino | Characters/Reptile (12, 3) |

Characters use the "0" and "1" sheets of DawnLike as their two frames. The sprites were taken from a public mirror
of the pack on GitHub (hadean-mirrors/dawnlike), whose readme carries the licence text above.

## hero3d/*.png (trial)

Original art made for HOLLOW: all nine heroes rendered from the project's own 3D style demo models (toon shading,
orthographic camera, 3/4 front and back views, one shared scale), then cut into 96 px frames with `scripts/sheet-3d.py`.
No third-party art.

## mon3d/*.png (trial)

Original art made for HOLLOW: the monsters, both bosses and the Necromancer's ghost, modelled in the 3D style demo
after the game's own drawn monsters, rendered the same way and cut with `scripts/sheet-3d.py`. No third-party art.
Platino keeps his DawnLike sprite, as DawnLike asks.

