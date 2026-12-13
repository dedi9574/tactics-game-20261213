// Bannerfall Tactics — enemy commander: scores every move+strike it can make.
import { reachableTiles, attackTargets, forecast, dist } from './rules.js';
import { terrainAt } from './board.js';

// Returns {moveTo:{x,y}|null, target:unit|null, heal:unit|null, score}.
// Prefers kills, then expected damage, cover, and closing on the nearest foe;
// clerics mend the most wounded ally in reach instead of swinging.
export function planEnemyTurn(unit, units) {
  const foes = units.filter(u => u.alive && u.side !== unit.side);
  const spots = [...reachableTiles(unit, units).values()];
  let best = null;
  const consider = (plan) => { if (!best || plan.score > best.score) best = plan; };

  if (unit.cls === 'cleric') {
    for (const spot of spots) {
      const ghost = { ...unit, x: spot.x, y: spot.y };
      for (const ally of units.filter(u => u.alive && u.side === unit.side && u.hp < u.maxHp - 3)) {
        if (dist(ghost, ally) <= 2) {
          consider({ moveTo: spot, target: null, heal: ally, score: 40 + (ally.maxHp - ally.hp) });
        }
      }
    }
    if (best) return best;
  }
  for (const spot of spots) {
    const ghost = { ...unit, x: spot.x, y: spot.y };
    const cover = terrainAt(spot.x, spot.y).def * 3;
    const nearest = Math.min(...foes.map(f => dist(ghost, f)));
    consider({ moveTo: spot, target: null, heal: null, score: cover - nearest * 2 });
    for (const foe of attackTargets(ghost, units)) {
      const f = forecast(ghost, foe);
      let score = cover + f.dmg * (f.hit / 100) * 4 + (f.kills ? 60 : 0);
      if (f.counter) score -= f.counter.dmg * (f.counter.hit / 100) * 2.5;
      if (foe.cls === 'cleric' || foe.cls === 'mage') score += 8; // hunt the soft targets
      consider({ moveTo: spot, target: foe, heal: null, score });
    }
  }
  return best;
}
