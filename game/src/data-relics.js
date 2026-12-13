// Nine relics. After each cleared mission you draft one of three; every
// relic is a real rule the combat code checks, and owned relics ride in
// the left panel so a run's build is always visible.

export const RELICS = [
  { id: 'oil', name: 'Bright Lantern Oil', icon: 'oil',
    text: '+10% hit chance for every keeper.' },
  { id: 'hooks', name: 'Barbed Hooks', icon: 'hook',
    text: '+1 damage on ranged attacks (range 2+).' },
  { id: 'plating', name: 'Causeway Plating', icon: 'plate',
    text: 'Shields you grant are 3 points stronger.' },
  { id: 'salts', name: 'Mender Salts', icon: 'salt',
    text: 'Healing is 4 points stronger.' },
  { id: 'undertow', name: 'Undertow Charm', icon: 'charm',
    text: 'Push and pull hazards deal +3 damage.' },
  { id: 'boots', name: 'Tide Boots', icon: 'boot',
    text: '+1 movement for every keeper.' },
  { id: 'lens', name: 'Signal Lens', icon: 'lens',
    text: 'Marked targets take +2 extra damage.' },
  { id: 'ember', name: 'Ember Heart', icon: 'heart',
    text: 'Burning enemies take +2 burn damage.' },
  { id: 'bell', name: 'Second Bell', icon: 'bell',
    text: 'Ability cooldowns are 1 round shorter.' },
];

export function relicById(id) {
  return RELICS.find((relic) => relic.id === id);
}

export function draftChoices(owned, rng) {
  const pool = RELICS.filter((relic) => !owned.includes(relic.id));
  const picks = [];
  while (picks.length < 3 && pool.length > 0) {
    const index = Math.floor(rng() * pool.length);
    picks.push(pool.splice(index, 1)[0]);
  }
  return picks;
}
