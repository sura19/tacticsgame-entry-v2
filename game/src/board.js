// Board geometry: movement flood-fill with terrain costs, attack ranges,
// and push/pull resolution into hazards. Pure functions over unit lists.

import { terrainAt, terrainCharAt } from './terrain.js';

export const BOARD_W = 10;
export const BOARD_H = 7;

export function key(x, y) { return x + ',' + y; }
export function inBoard(x, y) { return x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H; }
export function manhattan(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
export function unitAt(units, x, y) {
  return units.find((unit) => unit.hp > 0 && unit.x === x && unit.y === y) || null;
}

export function reachableTiles(map, units, unit, movePoints) {
  // Dijkstra over terrain costs; occupied tiles block, rock blocks.
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const current = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = current.x + dx;
      const y = current.y + dy;
      if (!inBoard(x, y)) continue;
      const tile = terrainAt(map, x, y);
      if (!tile || tile.blocked) continue;
      if (unitAt(units, x, y)) continue;
      let cost = tile.moveCost;
      if (unit.kind === 'wraith' && terrainCharAt(map, x, y) === '~') cost = 1;
      const total = current.cost + cost;
      if (total > movePoints) continue;
      if (best.has(key(x, y)) && best.get(key(x, y)) <= total) continue;
      best.set(key(x, y), total);
      queue.push({ x, y, cost: total });
    }
  }
  best.delete(key(unit.x, unit.y));
  return best;
}

export function tilesInRange(unit, range) {
  const tiles = [];
  for (let y = 0; y < BOARD_H; y++) {
    for (let x = 0; x < BOARD_W; x++) {
      const distance = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (distance >= range[0] && distance <= range[1]) tiles.push({ x, y, distance });
    }
  }
  return tiles;
}

export function crossTiles(x, y) {
  return [[x, y], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]
    .filter(([cx, cy]) => inBoard(cx, cy))
    .map(([cx, cy]) => ({ x: cx, y: cy }));
}

// Move `unit` step by step along (dx,dy). Returns what happened so the
// caller can apply hazard damage and write the battle log.
export function shoveUnit(map, units, unit, dx, dy, steps) {
  let moved = 0;
  let stoppedBy = null;
  for (let i = 0; i < steps; i++) {
    const nx = unit.x + dx;
    const ny = unit.y + dy;
    if (!inBoard(nx, ny)) { stoppedBy = 'edge'; break; }
    const tile = terrainAt(map, nx, ny);
    if (tile.blocked) { stoppedBy = 'rock'; break; }
    if (unitAt(units, nx, ny)) { stoppedBy = 'unit'; break; }
    unit.x = nx;
    unit.y = ny;
    moved++;
  }
  return { moved, stoppedBy, landing: terrainCharAt(map, unit.x, unit.y) };
}

export function directionBetween(from, to) {
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  if (Math.abs(to.x - from.x) >= Math.abs(to.y - from.y)) return { dx: dx || 1, dy: 0 };
  return { dx: 0, dy: dy || 1 };
}
