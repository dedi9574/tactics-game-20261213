// Bannerfall Tactics — the battlefield: terrain, unit classes, army rosters.
export const COLS = 11, ROWS = 8, TILE = 72, OX = 24, OY = 88;

// . plain   F forest (cost 2, +2 DEF)   H hill (cost 2, +1 DEF, +1 range for bow/staff)
// W river (impassable)   T fort (+2 DEF, heals 3 at activation start)
export const MAP = [
  "..F...W...F",
  ".H..F.W..H.",
  "....F.W....",
  ".T......T..",
  "....F...F..",
  "..F...W....",
  ".H..F.W..H.",
  "F....W...F.",
];
export const TERRAIN = {
  '.': { name: 'Plain', cost: 1, def: 0 },
  'F': { name: 'Forest', cost: 2, def: 2 },
  'H': { name: 'Hill', cost: 2, def: 1 },
  'W': { name: 'River', cost: 99, def: 0 },
  'T': { name: 'Fort', cost: 1, def: 2 },
};
export const tileAt = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS) ? 'W' : MAP[y][x];
export const terrainAt = (x, y) => TERRAIN[tileAt(x, y)];

export const CLASSES = {
  knight: { label: 'Knight', hp: 30, atk: 11, def: 5, move: 4, rMin: 1, rMax: 1, spd: 5,
            ability: 'Shield Slam', abilityText: 'Adjacent hit, +2 dmg, stuns the target for its next activation.' },
  archer: { label: 'Archer', hp: 20, atk: 10, def: 2, move: 4, rMin: 2, rMax: 3, spd: 8,
            ability: 'Piercing Shot', abilityText: 'Range 2-3, +3 dmg, ignores terrain defence.' },
  mage:   { label: 'Mage', hp: 18, atk: 13, def: 1, move: 3, rMin: 1, rMax: 2, spd: 6,
            ability: 'Ember Nova', abilityText: 'Blast a tile within 2: full damage to it and half to its neighbours.' },
  cleric: { label: 'Cleric', hp: 22, atk: 7, def: 3, move: 4, rMin: 1, rMax: 1, spd: 7,
            ability: 'Mend', abilityText: 'Restore 12 HP to an ally within 2 tiles (instead of attacking).' },
  scout:  { label: 'Scout', hp: 22, atk: 9, def: 3, move: 6, rMin: 1, rMax: 1, spd: 10,
            ability: 'Swift Step', abilityText: 'Gain +3 movement this activation, before or after moving.' },
  brute:  { label: 'Brute', hp: 34, atk: 12, def: 4, move: 3, rMin: 1, rMax: 1, spd: 3,
            ability: 'Cleave', abilityText: 'Adjacent hit that also wounds enemies beside the target.' },
  hexer:  { label: 'Hexer', hp: 17, atk: 12, def: 1, move: 3, rMin: 1, rMax: 2, spd: 6,
            ability: 'Ember Nova', abilityText: 'Blast a tile within 2: full damage to it and half to its neighbours.' },
};

let nextId = 1;
function unit(side, cls, name, x, y) {
  const c = CLASSES[cls];
  return { id: nextId++, side, cls, name, x, y, hp: c.hp, maxHp: c.hp, atk: c.atk, def: c.def,
           move: c.move, rMin: c.rMin, rMax: c.rMax, spd: c.spd, stunned: false, cooldown: 0, alive: true };
}

export function createBattle() {
  nextId = 1;
  return [
    unit('player', 'scout', 'Wren', 1, 3),
    unit('player', 'archer', 'Sella', 0, 2),
    unit('player', 'cleric', 'Mira', 0, 4),
    unit('player', 'mage', 'Odo', 1, 5),
    unit('player', 'knight', 'Bram', 2, 3),
    unit('enemy', 'scout', 'Skarr', 9, 4),
    unit('enemy', 'archer', 'Vexa', 10, 2),
    unit('enemy', 'hexer', 'Morvain', 9, 5),
    unit('enemy', 'knight', 'Durgan', 8, 3),
    unit('enemy', 'brute', 'Ghorza', 8, 4),
    unit('enemy', 'cleric', 'Sister Ash', 10, 5),
  ];
}

// Deterministic RNG so ?seed= replays the same battle.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
