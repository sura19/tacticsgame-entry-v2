// The six lantern keepers: stats, silhouettes and two abilities each.
// Twelve abilities in all, built to combine: mark, drag, surge, burn.

export const HEROES = [
  {
    id: 'warden', name: 'Warden', role: 'Front-line anchor', hp: 24, move: 4,
    range: [1, 1], damage: 7, speed: 5, color: '#ffb340', glyph: 'shield',
    blurb: 'Hits hard up close. Shields whoever the boss is facing.',
    abilities: [
      { id: 'aegis', name: 'Beacon Aegis', target: 'ally', range: [0, 2], cooldown: 2,
        text: 'Give an ally (or yourself) a 7-point shield.' },
      { id: 'slam', name: 'Causeway Slam', target: 'enemy', range: [1, 1], cooldown: 2,
        text: '4 damage and shove an adjacent enemy 2 tiles away.' },
    ],
  },
  {
    id: 'harpooner', name: 'Harpooner', role: 'Ranged puller', hp: 17, move: 4,
    range: [2, 3], damage: 5, speed: 7, color: '#39c2d7', glyph: 'harpoon',
    blurb: 'Drags storm-things out of cover and into the tide.',
    abilities: [
      { id: 'drag', name: 'Harpoon Drag', target: 'enemy', range: [2, 4], cooldown: 2,
        text: '3 damage and pull an enemy 2 tiles toward you.' },
      { id: 'net', name: 'Gull Net', target: 'enemy', range: [1, 3], cooldown: 3,
        text: 'Root an enemy for 2 rounds: it cannot move.' },
    ],
  },
  {
    id: 'scout', name: 'Scout', role: 'Marker and runner', hp: 15, move: 6,
    range: [1, 2], damage: 4, speed: 10, color: '#7ee787', glyph: 'flag',
    blurb: 'Marks targets so every ally hits harder. Never stands still.',
    abilities: [
      { id: 'mark', name: 'Signal Mark', target: 'enemy', range: [1, 4], cooldown: 1,
        text: 'Mark an enemy: allies gain +20% hit and +2 damage on it.' },
      { id: 'dash', name: 'Shortcut Dash', target: 'self', range: [0, 0], cooldown: 3,
        text: 'Move again this round, with +2 movement.' },
    ],
  },
  {
    id: 'tidecaller', name: 'Tidecaller', role: 'Area control', hp: 16, move: 4,
    range: [2, 3], damage: 4, speed: 6, color: '#b388ff', glyph: 'wave',
    blurb: 'Shoves whole clusters toward deep water and breaks formations.',
    abilities: [
      { id: 'surge', name: 'Tide Surge', target: 'tile', range: [1, 3], cooldown: 3,
        text: 'Wave on a tile + cross: enemies take 3 and are shoved away from you.' },
      { id: 'whirlpool', name: 'Whirlpool', target: 'tile', range: [1, 3], cooldown: 3,
        text: 'Cross of water pulls enemies toward its centre for 2 damage.' },
    ],
  },
  {
    id: 'mender', name: 'Mender', role: 'Healer', hp: 16, move: 5,
    range: [1, 2], damage: 3, speed: 8, color: '#69f0ae', glyph: 'cross',
    blurb: 'Keeps the line standing. Wards cleanse burn and roots.',
    abilities: [
      { id: 'mend', name: 'Lantern Mend', target: 'ally', range: [0, 3], cooldown: 2,
        text: 'Heal an ally (or yourself) for 8.' },
      { id: 'ward', name: 'Salt Ward', target: 'ally', range: [0, 2], cooldown: 3,
        text: 'Shield 5 and cleanse burn and root from an ally.' },
    ],
  },
  {
    id: 'alchemist', name: 'Alchemist', role: 'Burn and smoke', hp: 15, move: 4,
    range: [2, 3], damage: 4, speed: 9, color: '#ff7a59', glyph: 'flask',
    blurb: 'Ember flasks set clusters burning. Smoke makes allies hard to hit.',
    abilities: [
      { id: 'flask', name: 'Ember Flask', target: 'tile', range: [1, 3], cooldown: 3,
        text: 'Tile + cross: enemies take 3 and burn for 3 more each round.' },
      { id: 'smoke', name: 'Smoke Veil', target: 'ally', range: [0, 3], cooldown: 3,
        text: 'Veil an ally: enemies have -30% hit on them for 2 rounds.' },
    ],
  },
];

export function heroById(id) {
  return HEROES.find((hero) => hero.id === id);
}

export function abilityById(id) {
  for (const hero of HEROES) {
    const found = hero.abilities.find((ability) => ability.id === id);
    if (found) return found;
  }
  return null;
}
