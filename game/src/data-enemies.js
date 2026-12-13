// Ten storm-thing kinds, three of them bosses. Each kind has one rule
// that changes how you position: exploding imps, range-keeping spitters,
// a bellmother who shields her flock, a herald who calls hounds.

export const ENEMIES = {
  hound: {
    name: 'Storm Hound', hp: 13, move: 6, range: [1, 1], damage: 4, speed: 9,
    color: '#ff5d8f', glyph: 'fang', blurb: 'Fast rusher. Hunts your weakest keeper.',
  },
  wraith: {
    name: 'Mist Wraith', hp: 12, move: 5, range: [1, 1], damage: 5, speed: 8,
    color: '#c792ff', glyph: 'ghost', blurb: 'Drifts over shallow tide without slowing.',
  },
  brute: {
    name: 'Brine Brute', hp: 26, move: 3, range: [1, 1], damage: 8, speed: 3,
    color: '#ff6b6b', glyph: 'fist', blurb: 'Slow wall of brine. Shoves keepers when it hits.',
  },
  spitter: {
    name: 'Spitter', hp: 13, move: 4, range: [2, 3], damage: 4, speed: 6,
    color: '#ffa94d', glyph: 'target', blurb: 'Keeps range 2-3 and spits. Corner it or drag it in.',
  },
  imp: {
    name: 'Cinder Imp', hp: 9, move: 5, range: [1, 1], damage: 3, speed: 11,
    color: '#ffd43b', glyph: 'spark', blurb: 'Explodes for 4 on death. Kill it from a distance.',
  },
  eel: {
    name: 'Glass Eel', hp: 14, move: 6, range: [1, 2], damage: 5, speed: 10,
    color: '#4dd0e1', glyph: 'eel', blurb: '+2 damage while standing in tide or deep water.',
  },
  archer: {
    name: 'Ash Archer', hp: 12, move: 4, range: [2, 4], damage: 5, speed: 7,
    color: '#e599f7', glyph: 'bow', blurb: 'Range 4. Reeds and smoke are your friends.',
  },
  herald: {
    name: 'Tempest Herald', hp: 38, move: 4, range: [1, 2], damage: 7, speed: 6,
    color: '#ff4757', glyph: 'crown', boss: true,
    blurb: 'BOSS. Lashes from range 2 and calls a hound every 3 rounds.',
  },
  bellmother: {
    name: 'Bellmother', hp: 44, move: 3, range: [1, 2], damage: 6, speed: 4,
    color: '#f783ac', glyph: 'bell', boss: true,
    blurb: 'BOSS. Shields every storm-thing near her each round.',
  },
  cinderking: {
    name: 'Cinder King', hp: 52, move: 3, range: [1, 2], damage: 8, speed: 5,
    color: '#ff922b', glyph: 'flame', boss: true,
    blurb: 'BOSS. His hits set keepers burning. End it fast.',
  },
};

export function enemyKind(id) {
  return ENEMIES[id];
}

export function enemyKindCount() {
  return Object.keys(ENEMIES).length;
}

export function bossKindCount() {
  return Object.values(ENEMIES).filter((kind) => kind.boss).length;
}
