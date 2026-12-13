// Enemy AI under the same rules as the player: terrain costs, ranges,
// cover. Each kind keeps its own habit — hounds hunt the weakest,
// spitters and archers keep their range, bosses use their signature.

import { manhattan, reachableTiles, unitAt } from './board.js';
import { terrainAt } from './terrain.js';

export function planEnemyTurn(state, enemy) {
  const heroes = state.units.filter((unit) => unit.side === 'hero' && unit.hp > 0);
  if (heroes.length === 0) return { moveTo: null, target: null };
  const target = pickTarget(enemy, heroes);
  const inRange = (unit, from) => {
    const distance = Math.abs(unit.x - from.x) + Math.abs(unit.y - from.y);
    return distance >= enemy.range[0] && distance <= enemy.range[1];
  };
  if (enemy.rooted > 0) {
    return { moveTo: null, target: inRange(target, enemy) ? target : null, rooted: true };
  }
  const keepsRange = enemy.range[0] >= 2;
  if (keepsRange && inRange(target, enemy)) return { moveTo: null, target };
  if (!keepsRange && inRange(target, enemy)) return { moveTo: null, target };

  const reachable = reachableTiles(state.map, state.units, enemy, enemy.move);
  let best = null;
  let bestScore = -Infinity;
  const consider = (x, y) => {
    const from = { x, y };
    const distance = manhattan(from, target);
    let score = -distance * 10;
    if (inRange(target, from)) score += 100;
    if (keepsRange && distance < enemy.range[0]) score -= 60;
    const tile = terrainAt(state.map, x, y);
    if (tile && tile.cover) score += 8;
    if (tile && tile.exposed) score -= 6;
    if (tile && tile.hazard) score -= 25;
    if (enemy.kind === 'eel' && tile && (tile.exposed || tile.hazard)) score += 15;
    // Do not end beside a hero who can counter for free.
    for (const hero of heroes) {
      if (manhattan(from, hero) === 1 && hero !== target) score -= 4;
    }
    if (score > bestScore) { bestScore = score; best = { x, y }; }
  };
  consider(enemy.x, enemy.y);
  for (const tileKey of reachable.keys()) {
    const [x, y] = tileKey.split(',').map(Number);
    consider(x, y);
  }
  const moveTo = best && (best.x !== enemy.x || best.y !== enemy.y) ? best : null;
  const finalFrom = moveTo || enemy;
  return { moveTo, target: inRange(target, finalFrom) ? target : null };
}

function pickTarget(enemy, heroes) {
  const sorted = [...heroes].sort((a, b) => {
    if (enemy.kind === 'hound' || enemy.kind === 'imp') {
      return (a.hp + a.shield) - (b.hp + b.shield) || manhattan(enemy, a) - manhattan(enemy, b);
    }
    if (enemy.boss) return (b.damage - a.damage) || manhattan(enemy, a) - manhattan(enemy, b);
    return manhattan(enemy, a) - manhattan(enemy, b);
  });
  return sorted[0];
}

export function bellmotherShield(state, boss) {
  // Boss signature: every storm-thing within 2 tiles gains shield.
  const shielded = [];
  for (const unit of state.units) {
    if (unit.side !== 'enemy' || unit.hp <= 0 || unit === boss) continue;
    if (manhattan(boss, unit) <= 2) { unit.shield += 4; shielded.push(unit.name); }
  }
  return shielded;
}

export function freeSpawnTile(state, near) {
  for (const [dx, dy] of [[1, 0], [0, 1], [0, -1], [-1, 0], [1, 1], [1, -1]]) {
    const x = near.x + dx;
    const y = near.y + dy;
    if (x < 0 || y < 0 || x > 9 || y > 6) continue;
    if (!unitAt(state.units, x, y)) return { x, y };
  }
  return null;
}
