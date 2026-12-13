// Terrain is rules, not paint: every tile kind changes a decision.

export const TERRAIN = {
  '.': { name: 'Causeway', moveCost: 1 },
  'r': { name: 'Reeds', moveCost: 1, cover: 25, label: 'REEDS',
    rule: 'Reed cover: -25% to be hit.' },
  'b': { name: 'Lantern post', moveCost: 1, aim: 10, label: 'BEACON',
    rule: 'Lantern post: +10% aim, +1 damage.' },
  '~': { name: 'Shallow tide', moveCost: 2, exposed: 10, label: 'TIDE',
    rule: 'Shallow tide: 2 movement to enter, +10% to be hit.' },
  'D': { name: 'Deep water', moveCost: 3, hazard: 6, label: 'DEEP',
    rule: 'Deep water: pushed in = 6 damage; standing in it = 2/round.' },
  '=': { name: 'Plank bridge', moveCost: 1, label: 'BRIDGE',
    rule: 'Plank bridge: the only way across. Hold the chokepoint.' },
  '#': { name: 'Barnacle rock', moveCost: 99, blocked: true, label: 'ROCK',
    rule: 'Barnacle rock: impassable; pushed into it = +2 damage.' },
  'e': { name: 'Ember shoal', moveCost: 1, hazard: 3, label: 'EMBER',
    rule: 'Ember shoal: pushed in = 3 damage and burning.' },
};

export function terrainAt(map, x, y) {
  if (y < 0 || y >= map.length || x < 0 || x >= map[0].length) return null;
  return TERRAIN[map[y][x]] || TERRAIN['.'];
}

export function terrainCharAt(map, x, y) {
  if (y < 0 || y >= map.length || x < 0 || x >= map[0].length) return '#';
  return map[y][x];
}

export function legendEntries() {
  return ['r', 'b', '~', 'D', '=', '#', 'e'].map((char) => ({
    char, name: TERRAIN[char].name, rule: TERRAIN[char].rule,
  }));
}
