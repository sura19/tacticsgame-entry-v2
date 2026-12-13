// Six hand-built campaign missions, three boss-rush arenas, three
// one-round puzzles and a seeded skirmish generator: four modes, one
// engine. Maps are 10x7; terrain letters are explained in terrain.js.

const HERO_LINE = [
  ['warden', 1, 3], ['harpooner', 1, 5], ['scout', 2, 1],
  ['tidecaller', 1, 1], ['mender', 0, 3], ['alchemist', 2, 5],
];

function mission(name, sub, objective, map, enemies, heroes = HERO_LINE) {
  return { name, sub, objective, map, enemies, heroes };
}

export function campaignMissions() {
  return [
    mission('Causeway at Dusk', 'Learn cover & beacons', 'rout', [
      '~~......~~',
      '.rr..#...r',
      '....b..r..',
      '..r....#..',
      '.~..b.....',
      '..rr...~~.',
      '~~......D~',
    ], [['hound', 8, 1], ['wraith', 7, 2], ['brute', 8, 3], ['spitter', 9, 4], ['hound', 8, 5]]),
    mission('Sunken Bell Bridges', 'Bridge chokepoints', 'rout', [
      '...DDD....',
      '.r.DDD..r.',
      '...===....',
      '..bDDD.b..',
      '...===....',
      '.r.DDD..e.',
      '...DDD....',
    ], [['spitter', 8, 1], ['brute', 7, 2], ['wraith', 8, 3], ['imp', 7, 4], ['spitter', 9, 5], ['hound', 8, 6]]),
    mission('The Tempest Herald', 'Boss: lash & hound-call', 'boss', [
      '~~..#...~~',
      '.b......b.',
      '.rr.DD.rr.',
      '....DD....',
      '.b..DD..b.',
      '..r....r..',
      '~~......~~',
    ], [['herald', 7, 3], ['wraith', 8, 1], ['wraith', 8, 5], ['spitter', 9, 2], ['hound', 8, 3], ['spitter', 9, 4]]),
    mission('Ember Shoals', 'Imps, eels & burning ground', 'rout', [
      '..e....e..',
      '.~~..#....',
      '..r..ee.r.',
      '.b..~~..b.',
      '....ee....',
      '.r..#..~~.',
      '..e....e..',
    ], [['imp', 7, 1], ['eel', 8, 2], ['archer', 9, 3], ['imp', 7, 4], ['eel', 8, 5], ['brute', 7, 3], ['imp', 9, 1]]),
    mission('Hold the Three Beacons', 'Defend: survive 5 rounds', 'defend', [
      '....b.....',
      '.rr...rr..',
      '..~~...~~.',
      '.b......b.',
      '..~~...~~.',
      '.rr...rr..',
      '....b.....',
    ], [['hound', 9, 0], ['wraith', 9, 2], ['brute', 8, 3], ['archer', 9, 4], ['hound', 9, 6], ['eel', 8, 1], ['imp', 8, 5]]),
    mission('The Cinder King', 'Final boss: burning hits', 'boss', [
      'e...##...e',
      '.b......b.',
      '..rr..rr..',
      '.e..DD..e.',
      '..rr..rr..',
      '.b......b.',
      'e...##...e',
    ], [['cinderking', 7, 3], ['archer', 9, 1], ['imp', 8, 2], ['imp', 8, 4], ['archer', 9, 5], ['brute', 8, 3], ['eel', 9, 3]]),
  ];
}

export function bossRushMissions() {
  const arena = [
    '~~......~~',
    '.b..rr..b.',
    '....DD....',
    '..r.DD.r..',
    '....DD....',
    '.b..rr..b.',
    '~~......~~',
  ];
  return [
    mission('Rush I — Tempest Herald', 'Boss rush 1 of 3', 'boss', arena,
      [['herald', 7, 3], ['hound', 8, 2], ['hound', 8, 4]]),
    mission('Rush II — Bellmother', 'Boss rush 2 of 3', 'boss', arena,
      [['bellmother', 7, 3], ['wraith', 8, 1], ['spitter', 8, 5], ['imp', 9, 3]]),
    mission('Rush III — Cinder King', 'Boss rush 3 of 3', 'boss', arena,
      [['cinderking', 7, 3], ['archer', 9, 1], ['archer', 9, 5], ['imp', 8, 3]]),
  ];
}

export function puzzleMissions() {
  // One-round lethals: clear every storm-thing before you end the turn,
  // or the puzzle resets. Low enemy HP is the point — find the combo.
  const heroes = [
    ['warden', 3, 3], ['harpooner', 2, 5], ['scout', 3, 1],
    ['tidecaller', 2, 2], ['mender', 1, 3], ['alchemist', 2, 4],
  ];
  const weak = (list) => list.map(([kind, x, y, hp]) => [kind, x, y, hp]);
  return [
    mission('Puzzle I — Into the Deep', 'Kill all 3 in ONE round', 'puzzle', [
      '..........',
      '....rr....',
      '.....DD...',
      '......DD..',
      '.....DD...',
      '....rr....',
      '..........',
    ], weak([['brute', 6, 3, 6], ['hound', 6, 2, 4], ['wraith', 6, 4, 4]]), heroes),
    mission('Puzzle II — Crossfire', 'Kill all 4 in ONE round', 'puzzle', [
      '..........',
      '...b..b...',
      '....rr....',
      '..........',
      '....rr....',
      '...b..b...',
      '..........',
    ], weak([['spitter', 6, 3, 5], ['imp', 7, 3, 3], ['hound', 6, 2, 4], ['wraith', 6, 4, 5]]), heroes),
    mission('Puzzle III — The Bell Tolls', 'Kill all 4 in ONE round', 'puzzle', [
      '..........',
      '..e....e..',
      '....##....',
      '...b..b...',
      '....##....',
      '..e....e..',
      '..........',
    ], weak([['bellmother', 7, 3, 12], ['imp', 6, 2, 3], ['imp', 6, 4, 3], ['archer', 8, 3, 5]]), heroes),
  ];
}

export function skirmishMission(rng, wave) {
  // Seeded arena: scatter terrain, then a wave that grows with the round.
  const kinds = ['hound', 'wraith', 'brute', 'spitter', 'imp', 'eel', 'archer'];
  const rows = [];
  for (let y = 0; y < 7; y++) {
    let row = '';
    for (let x = 0; x < 10; x++) {
      const roll = rng();
      if (x < 3 || x > 6) row += roll < 0.12 ? 'r' : roll < 0.18 ? '~' : '.';
      else if (roll < 0.1) row += 'D';
      else if (roll < 0.2) row += 'r';
      else if (roll < 0.26) row += 'b';
      else if (roll < 0.32) row += '#';
      else if (roll < 0.38) row += 'e';
      else row += '.';
    }
    rows.push(row);
  }
  const count = Math.min(4 + wave, 9);
  const enemies = [];
  const used = new Set();
  while (enemies.length < count) {
    const x = 7 + Math.floor(rng() * 3);
    const y = Math.floor(rng() * 7);
    if (used.has(x + ',' + y)) continue;
    used.add(x + ',' + y);
    enemies.push([kinds[Math.floor(rng() * kinds.length)], x, y]);
  }
  if (wave % 3 === 0) enemies.push([['herald', 'bellmother', 'cinderking'][wave / 3 - 1] || 'herald', 8, 3]);
  return mission('Skirmish Wave ' + wave, 'Seeded arena — how long can you hold?', 'rout', rows, enemies);
}

export const MODES = [
  { id: 'campaign', name: 'Campaign', text: '6 missions · 3 bosses' },
  { id: 'skirmish', name: 'Skirmish', text: 'Seeded endless waves' },
  { id: 'bossrush', name: 'Boss Rush', text: '3 bosses in a row' },
  { id: 'puzzle', name: 'Puzzles', text: '3 one-round lethals' },
];
