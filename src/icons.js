// Skill, ultimate and dash icons for the round touch/desktop buttons. Plain inline SVG (24×24, drawn with
// currentColor) so they read the same on every device, unlike emoji. Keyed by skill name (see SK in data.js).
const P=(d,extra='')=>`<path d="${d}"${extra}/>`,C=(x,y,r,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}"${extra}/>`,F=' fill="currentColor" stroke="none"';
const shield='M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z';
const ICONS={
 'Shield Bash':`<g transform="translate(3 1) scale(.85)">${P(shield)}</g>`+P('M1.5 9h3M1 13h3.5M1.5 17h3'),
 'Bulwark':P(shield)+P('M12 8v8M8.5 11.5h7'),
 'Fan of Knives':P('M12 21L5.5 7M12 21V4.5M12 21l6.5-14')+P('M4 9.5l3.2-1.4M10.4 8h3.2M16.8 8.1l3.2 1.4'),
 'Smoke Bomb':P('M7 18a4 4 0 1 1 .9-7.9A5 5 0 0 1 17.6 9.4 3.6 3.6 0 1 1 17.5 18z')+P('M15 6c0-2 1-3 3-3'),
 'Frost Nova':P('M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9')+P('M9.5 4.3L12 6.8l2.5-2.5M9.5 19.7L12 17.2l2.5 2.5'),
 'Blink':P('M3 12h11',' stroke-dasharray="2.2 2.8"')+P('M13.5 6.5l6 5.5-6 5.5')+P('M5 5.5v3M3.5 7h3'),
 'Spell Orb':C(14,13,6.5)+P('M11 13a3 3 0 0 1 3-3')+P('M1.5 8.5h5M1 13h4M1.5 17.5h5'),
 'Backstab':P('M20 4L10.5 13.5M8 11l5 5M9.2 14.8L6 18')+P('M3 9c0-3.5 2.5-6 6-6')+P('M6.5 1L9.2 3 7 5.6'),
 'Shield Toss':C(12,12,5.5)+C(12,12,1.6,F)+P('M3.5 8.5A9.5 9.5 0 0 1 12 2.5M20.5 15.5A9.5 9.5 0 0 1 12 21.5')+P('M12 .8v3.4l2.5-1.7zM12 23.2v-3.4l-2.5 1.7z'),
 'Bone Spear':P('M7.5 16.5l9-9')+C(5.6,16.4,2.1)+C(7.6,18.4,2.1)+C(16.4,5.6,2.1)+C(18.4,7.6,2.1),
 'Soul Drain':P('M12 12a1 1 0 0 1 2 0a3 3 0 0 1-6 0a5 5 0 0 1 10 0a7 7 0 0 1-14 0'),
 'Explosive Arrow':P('M4 20L14.5 9.5')+P('M9.5 8.5h6v6')+P('M18.5 2v3M22 5.5h-3M21.2 2.8L19.4 4.6'),
 'Leap Back':P('M19 18c0-6-4-9.5-11-9.5')+P('M11.5 4.5l-4 4 4 4'),
 'Power Chord':P('M9 18V6l9-2.5V15.5')+C(6.5,18,2.5,F)+C(15.5,15.5,2.5,F),
 'Lullaby':P('M12.5 5a7 7 0 1 0 6.3 10.8A6 6 0 0 1 12.5 5z')+P('M16 2.5h4.5L16 7h4.5'),
 'Leap Slam':P('M12 3v10')+P('M7.5 9l4.5 4.5L16.5 9')+P('M2.5 20h5l2-2.2 2.5 2.2 2.5-2.2 2 2.2h5'),
 'War Cry':C(9,12,4.5)+C(9,12,1.5,F)+P('M16 7.5l4.5-2M16.5 12H21.5M16 16.5l4.5 2'),
 'Honk':P('M3.5 9L13 12l-9.5 3z')+P('M15.5 8a5.5 5.5 0 0 1 0 8M18.5 5a9.5 9.5 0 0 1 0 14'),
 'Goose Rush':P('M2 8h5M1.5 12h5M2 16h5')+P('M9.5 18c6.5 0 11-4.5 11-12-3 3-6.5 3.5-11 3.5z'),
 'Holy Nova':P('M12 7v10M8 10.5h8')+P('M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4M4.8 4.8l1.7 1.7M17.5 17.5l1.7 1.7M4.8 19.2l1.7-1.7M17.5 6.5l1.7-1.7'),
 'Mend':P('M12 20.5s-7.5-4.6-7.5-10.5a4.2 4.2 0 0 1 7.5-2.6 4.2 4.2 0 0 1 7.5 2.6c0 5.9-7.5 10.5-7.5 10.5z')+P('M12 9.5v6M9 12.5h6'),
 'Open Grave':P('M6 20V9.5a6 6 0 0 1 12 0V20')+P('M3 20.5h18M12 7.5v6M9.7 9.8h4.6'),
 'Pumpkin Patch':P('M12 7.5c5.500-2.500 9 .5 9 5s-3.500 7.500-9 7.500-9-3-9-7.500 3.500-7.500 9-5z')+P('M12 7.500c0-2 .5-3.500 2.500-4.500M12 8v11.500')+P('M7.500 12.500v1M16.500 12.500v1'),
 'Big Drum':P('M4 9v8c0 1.800 3.600 3.200 8 3.200s8-1.400 8-3.200V9')+P('M4 9c0-1.800 3.600-3.200 8-3.200S20 7.200 20 9s-3.600 3.200-8 3.200S4 10.800 4 9z')+P('M8 1.800l3 5.200M17.500 2l-4 5'),
 'Dinner Time':P('M5.500 3v5.500a2.200 2.200 0 0 0 4.400 0V3M7.700 3v18')+P('M17.500 21V3c-2.500 1.500-3.700 4.500-3.700 9h3.700'),
 'Angry Egg':P('M12 3c4 0 7 6 7 10.500A7 7 0 0 1 5 13.500C5 9 8 3 12 3z')+P('M8 10.500l2.700 1.500M16 10.500L13.300 12M9.500 16.500l1.700-1 1.700 1 1.600-1'),
 'Falling Bell':P('M12 5a6 6 0 0 1 6 6v4l2 2.500H4L6 15v-4a6 6 0 0 1 6-6z')+C(12,20.300,1.300,F)+P('M12 5V2.500M3 4.500l1.500 2M21 4.500l-1.500 2'),
 ult:P('M12 2l2.6 6.3 6.9.6-5.2 4.5 1.6 6.7L12 16.6l-5.9 3.5 1.6-6.7-5.2-4.5 6.9-.6z',F),
 atk:P('M14.5 3.5H20.5V9.5L10 20l-3-3z')+P('M4 16l4 4M3 21l2-2'),
 dash:P('M5.5 4h5v8.5l5.5 2.3c1 .4 1.5 1.2 1.5 2.2V19H5.5z')+P('M13.5 5.5h7M14.5 9h5'),
};
export const icon=k=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]||ICONS.ult}</svg>`;
export const ICON_KEYS=Object.keys(ICONS);
// Gem icons: one cut-stone outline with the element's mark inside
const GEM={fire:P('M12 6.5c.6 2.6 3.4 3.8 3.4 6.9a3.4 3.4 0 0 1-6.8 0c0-1.500.9-2.300 1.400-3.200.7.7 1 .9 1.200 1.700.7-1.300 1.100-3 .8-5.400z',F),
 frost:P('M12 7v10M7.700 9.500l8.600 5M7.700 14.500l8.600-5'),storm:P('M13.200 6l-4.700 6.600h3.200L10.800 18l4.900-7h-3.300z',F),
 venom:P('M12 6.500c2 2.900 3.500 4.700 3.500 6.900a3.500 3.500 0 0 1-7 0c0-2.200 1.500-4 3.500-6.900z',F),shadow:P('M14.800 14.900A5 5 0 1 1 11 7a4.300 4.300 0 0 0 3.800 7.900z',F),
 blood:P('M12 17s-4.600-2.800-4.600-6a2.500 2.500 0 0 1 4.600-1.400A2.500 2.500 0 0 1 16.600 11c0 3.200-4.600 6-4.600 6z',F),
 iron:P('M12 6.800l4 1.600v3.200c0 2.700-1.700 4.500-4 5.600-2.300-1.100-4-2.900-4-5.600V8.400z',F),blade:P('M15.800 7.200l-5 6.300 1.200 1.200 5-6.300zM9.400 13.200l2.900 2.900M8 16.500l1.800-1.500'),
 holy:P('M12 7v10M8.800 10.200h6.400')};
export const gemIcon=(id,col)=>`<svg class="gem" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#140e19" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1.500l8.500 5.300v10.400L12 22.500l-8.500-5.300V6.800z" fill="${col}"/><path d="M12 1.500l8.500 5.300L12 9 3.500 6.800z" fill="#fff" fill-opacity=".35" stroke="none"/>${GEM[id]}</svg>`;
