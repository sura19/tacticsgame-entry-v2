// Combat maths with named reasons: every modifier that moves the hit
// chance or damage is listed, so the preview can show it before you
// commit and the log can explain every miss afterwards.

import { terrainAt } from './terrain.js';
import { manhattan } from './board.js';

export function attackPreview(state, attacker, defender) {
  const reasons = [];
  let hit = 85;
  let damage = attacker.damage;
  const distance = manhattan(attacker, defender);
  const attackerTile = terrainAt(state.map, attacker.x, attacker.y);
  const defenderTile = terrainAt(state.map, defender.x, defender.y);

  if (attackerTile && attackerTile.aim) {
    hit += attackerTile.aim;
    damage += 1;
    reasons.push('lantern post +' + attackerTile.aim + '% aim, +1 damage');
  }
  if (defenderTile && defenderTile.cover) {
    hit -= defenderTile.cover;
    reasons.push('reed cover -' + defenderTile.cover + '%');
  }
  if (defenderTile && defenderTile.exposed) {
    hit += defenderTile.exposed;
    reasons.push('exposed in shallow tide +' + defenderTile.exposed + '%');
  }
  if (defender.marked > 0 && attacker.side === 'hero') {
    hit += 20;
    damage += 2 + (state.relics.includes('lens') ? 2 : 0);
    reasons.push('marked target +20% aim, +' + (state.relics.includes('lens') ? 4 : 2) + ' damage');
  }
  if (defender.veiled > 0) {
    hit -= 30;
    reasons.push('smoke veil -30%');
  }
  if (attacker.side === 'hero' && state.relics.includes('oil')) {
    hit += 10;
    reasons.push('Bright Lantern Oil +10%');
  }
  if (attacker.side === 'hero' && distance >= 2 && state.relics.includes('hooks')) {
    damage += 1;
    reasons.push('Barbed Hooks +1 ranged damage');
  }
  if (attacker.kind === 'eel' && defenderTile) {
    const wet = terrainAt(state.map, attacker.x, attacker.y);
    if (wet && (wet.hazard || wet.exposed)) {
      damage += 2;
      reasons.push('glass eel in water +2 damage');
    }
  }
  hit = Math.max(5, Math.min(100, hit));
  const counter = defender.hp > 0 &&
    distance >= defender.range[0] && distance <= defender.range[1];
  return {
    hit, damage, critChance: 10, critDamage: Math.ceil(damage * 1.5),
    reasons, counter, counterDamage: counter ? Math.ceil(defender.damage / 2) : 0,
    lethal: damage >= defender.hp + defender.shield,
  };
}

export function rollAttack(state, attacker, defender) {
  const preview = attackPreview(state, attacker, defender);
  const roll = Math.floor(state.rng() * 100) + 1;
  if (roll > preview.hit) {
    return { hit: false, roll, preview, damage: 0, crit: false,
      why: preview.reasons.length ? preview.reasons.join('; ') : 'clean miss' };
  }
  const crit = state.rng() * 100 < preview.critChance;
  return { hit: true, roll, preview, crit,
    damage: crit ? preview.critDamage : preview.damage, why: '' };
}

export function applyDamage(state, unit, amount) {
  // Shields absorb first; returns the split for the log and floaters.
  const absorbed = Math.min(unit.shield, amount);
  unit.shield -= absorbed;
  const through = amount - absorbed;
  unit.hp = Math.max(0, unit.hp - through);
  return { absorbed, through, died: unit.hp <= 0 };
}

export function hazardDamage(state, landingChar, stoppedBy) {
  let damage = 0;
  const notes = [];
  const bonus = state.relics.includes('undertow') ? 3 : 0;
  if (landingChar === 'D') { damage += 6 + bonus; notes.push('deep water'); }
  if (landingChar === 'e') { damage += 3 + bonus; notes.push('ember shoal'); }
  if (stoppedBy === 'rock') { damage += 2 + bonus; notes.push('slammed into barnacle rock'); }
  if (stoppedBy === 'unit') { damage += 1; notes.push('crashed into another unit'); }
  return { damage, notes };
}
