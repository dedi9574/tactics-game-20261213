// Bannerfall Tactics — movement, ranges, combat maths and forecasts.
import { COLS, ROWS, terrainAt, tileAt } from './board.js';

export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const key = (x, y) => x + ',' + y;
export const unitAt = (units, x, y) => units.find(u => u.alive && u.x === x && u.y === y);

// Dijkstra over terrain costs. Enemies block passage; allies may be passed
// through but not stopped on. Returns Map key -> {x,y,cost,path}.
export function reachableTiles(unit, units, bonusMove = 0) {
  const budget = unit.move + bonusMove;
  const best = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, path: [] }]]);
  const frontier = [{ x: unit.x, y: unit.y, cost: 0, path: [] }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    if (cur.cost > best.get(key(cur.x, cur.y)).cost) continue;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const t = terrainAt(x, y);
      if (t.cost >= 99) continue;
      const occ = unitAt(units, x, y);
      if (occ && occ.side !== unit.side) continue;
      const cost = cur.cost + t.cost;
      if (cost > budget) continue;
      const k = key(x, y);
      if (!best.has(k) || cost < best.get(k).cost) {
        const node = { x, y, cost, path: [...cur.path, { x, y }] };
        best.set(k, node); frontier.push(node);
      }
    }
  }
  for (const [k, v] of best) {
    const occ = unitAt(units, v.x, v.y);
    if (occ && occ.id !== unit.id) best.delete(k);
  }
  return best;
}

// Hills extend bow and staff range by one.
export function rangeOf(unit) {
  const hill = tileAt(unit.x, unit.y) === 'H' && (unit.cls === 'archer' || unit.cls === 'mage' || unit.cls === 'hexer');
  return { min: unit.rMin, max: unit.rMax + (hill ? 1 : 0) };
}
export function inRange(attacker, target) {
  const r = rangeOf(attacker), d = dist(attacker, target);
  return d >= r.min && d <= r.max;
}
export function attackTargets(unit, units) {
  return units.filter(u => u.alive && u.side !== unit.side && inRange(unit, u));
}

// Hit chance: 90 base, forest cover -20, hill -10, fort -15, speed edge ±.
export function hitChance(attacker, defender) {
  let hit = 90 + (attacker.spd - defender.spd) * 2;
  const t = tileAt(defender.x, defender.y);
  if (t === 'F') hit -= 20; else if (t === 'H') hit -= 10; else if (t === 'T') hit -= 15;
  return Math.max(45, Math.min(100, hit));
}
export function damageOf(attacker, defender, bonus = 0, ignoreTerrain = false) {
  const tDef = ignoreTerrain ? 0 : terrainAt(defender.x, defender.y).def;
  return Math.max(1, attacker.atk + bonus - defender.def - tDef);
}
// What the forecast panel shows before you commit to a strike.
export function forecast(attacker, defender, bonus = 0, ignoreTerrain = false) {
  const dmg = damageOf(attacker, defender, bonus, ignoreTerrain);
  const counter = inRange(defender, attacker) && !defender.stunned
    ? { dmg: damageOf(defender, attacker), hit: hitChance(defender, attacker) } : null;
  return { dmg, hit: hitChance(attacker, defender), kills: dmg >= defender.hp, counter };
}
// Tiles a unit could strike from a given tile (for danger-zone display).
export function threatTiles(unit, units) {
  const out = new Set();
  for (const spot of reachableTiles(unit, units).values()) {
    const ghost = { ...unit, x: spot.x, y: spot.y };
    const r = rangeOf(ghost);
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
      const d = Math.abs(x - spot.x) + Math.abs(y - spot.y);
      if (d >= r.min && d <= r.max) out.add(key(x, y));
    }
  }
  return out;
}
