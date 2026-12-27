// Dare links: "my wearer died on floor 3, do better". The whole dare is in the link (numbers only, no names or text
// typed by anyone, no server): the same line-up, the same difficulty, and the fallen wearer's grave on that floor.
import { DIFF, SHELF, WEARERS } from './data.js';
const ALL = [...WEARERS, ...SHELF], DF = Object.keys(DIFF), HOME = 'https://doptster.github.io/hollow/', b36 = n => Math.max(0, Math.round(n)).toString(36);
export const encodeDare = d => ['1', b36(DF.indexOf(d.diff)), d.line.map(n => b36(ALL.findIndex(w => w.n === n))).join(''), b36(ALL.findIndex(w => w.n === d.who)), b36(d.floor), b36(d.kills), b36(d.lived)].join('.');
export function decodeDare(s) { const m = /^1\.([0-9a-z])\.([0-9a-z]{3,20})\.([0-9a-z])\.([0-9a-z]{1,2})\.([0-9a-z]{1,3})\.([0-9a-z]{1,4})$/.exec(String(s || '')); if (!m) return null; const n = m.map(x => parseInt(x, 36)), line = [...m[2]].map(c => ALL[parseInt(c, 36)]), diff = DF[n[1]], who = ALL[n[3]]; return line.every(Boolean) && new Set(line).size === line.length && diff && who && n[4] > 0 ? { diff, line: line.map(w => w.n), who: who.n, floor: n[4], kills: n[5], lived: n[6] } : null; }
// The line-up for a dared run: the sender's order, minus wearers who are shelved or whom this player hasn't found, plus anyone missing
export const dareLine = (d, have) => { const by = d.line.map(n => have.find(w => w.n === n)).filter(Boolean); return by.concat(have.filter(w => !by.includes(w))); };
export const wearerOf = n => ALL.find(w => w.n === n);
// Links point at the page being played; artifact previews, files and test servers point at the public site
export const dareURL = code => { const own = /^https:$/.test(location.protocol) && !/claude/.test(location.hostname) && window === window.top; return (own ? location.origin + location.pathname : HOME) + '#dare=' + code; };
export const readDare = () => decodeDare((/[#&]dare=([0-9a-z.]+)/.exec(location.hash) || [])[1]);
export const time = s => s < 60 ? `${s} second${s === 1 ? '' : 's'}` : `${Math.floor(s / 60)} min ${s % 60} s`;
