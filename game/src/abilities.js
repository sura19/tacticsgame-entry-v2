// The twelve keeper abilities, resolved through hooks the main module
// supplies (damage, shove, log, floaters) so death, explosions and the
// battle log stay in one place.

import { crossTiles, directionBetween, unitAt } from './board.js';

export function abilityTargets(state, actor, ability) {
  // Legal target tiles for highlighting, by target kind.
  const tiles = [];
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 10; x++) {
      const distance = Math.abs(x - actor.x) + Math.abs(y - actor.y);
      if (distance < ability.range[0] || distance > ability.range[1]) continue;
      const unit = unitAt(state.units, x, y);
      if (ability.target === 'enemy' && (!unit || unit.side !== 'enemy')) continue;
      if (ability.target === 'ally' && (!unit || unit.side !== 'hero')) continue;
      if (ability.target === 'self' && unit !== actor) continue;
      tiles.push({ x, y });
    }
  }
  return tiles;
}

export function executeAbility(state, actor, ability, tile, hooks) {
  const target = unitAt(state.units, tile.x, tile.y);
  const shieldBonus = state.relics.includes('plating') ? 3 : 0;
  const healBonus = state.relics.includes('salts') ? 4 : 0;
  switch (ability.id) {
    case 'aegis':
      target.shield += 7 + shieldBonus;
      hooks.floater(target, 'SHIELD +' + (7 + shieldBonus), '#ffd43b');
      return actor.name + ' raises a Beacon Aegis on ' + target.name + ' (+' + (7 + shieldBonus) + ' shield).';
    case 'slam': {
      const dir = directionBetween(actor, target);
      hooks.damageUnit(target, 4, actor);
      if (target.hp > 0) hooks.shove(target, dir.dx, dir.dy, 2, actor);
      return actor.name + ' slams ' + target.name + ' across the causeway.';
    }
    case 'drag': {
      const dir = directionBetween(target, actor);
      hooks.damageUnit(target, 3, actor);
      if (target.hp > 0) hooks.shove(target, dir.dx, dir.dy, 2, actor);
      return actor.name + ' drags ' + target.name + ' toward the lanterns.';
    }
    case 'net':
      target.rooted = 2;
      hooks.floater(target, 'ROOTED', '#7ee787');
      return actor.name + ' nets ' + target.name + ' — rooted for 2 rounds.';
    case 'mark':
      target.marked = 2;
      hooks.floater(target, 'MARKED', '#ffe066');
      return actor.name + ' marks ' + target.name + ' — allies +20% hit, +2 damage.';
    case 'dash':
      actor.moved = false;
      actor.bonusMove = 2;
      hooks.floater(actor, 'DASH +2', '#7ee787');
      return actor.name + ' finds a shortcut and can move again (+2).';
    case 'surge': {
      const hit = [];
      for (const cell of crossTiles(tile.x, tile.y)) {
        const unit = unitAt(state.units, cell.x, cell.y);
        if (!unit || unit.side !== 'enemy') continue;
        const dir = directionBetween(actor, unit);
        hooks.damageUnit(unit, 3, actor);
        if (unit.hp > 0) hooks.shove(unit, dir.dx, dir.dy, 1, actor);
        hit.push(unit.name);
      }
      return actor.name + ' surges the tide through ' + (hit.join(', ') || 'empty water') + '.';
    }
    case 'whirlpool': {
      const hit = [];
      for (const cell of crossTiles(tile.x, tile.y)) {
        const unit = unitAt(state.units, cell.x, cell.y);
        if (!unit || unit.side !== 'enemy') continue;
        const dir = directionBetween(unit, tile);
        hooks.damageUnit(unit, 2, actor);
        if (unit.hp > 0 && (dir.dx || dir.dy)) hooks.shove(unit, dir.dx, dir.dy, 1, actor);
        hit.push(unit.name);
      }
      return actor.name + ' opens a whirlpool under ' + (hit.join(', ') || 'empty water') + '.';
    }
    case 'mend': {
      const amount = 8 + healBonus;
      target.hp = Math.min(target.maxHp, target.hp + amount);
      hooks.floater(target, '+' + amount + ' HP', '#69f0ae');
      return actor.name + ' mends ' + target.name + ' for ' + amount + '.';
    }
    case 'ward':
      target.shield += 5 + shieldBonus;
      target.burning = 0;
      target.rooted = 0;
      hooks.floater(target, 'WARD +' + (5 + shieldBonus), '#69f0ae');
      return actor.name + ' wards ' + target.name + ' and cleanses burn and root.';
    case 'flask': {
      const hit = [];
      for (const cell of crossTiles(tile.x, tile.y)) {
        const unit = unitAt(state.units, cell.x, cell.y);
        if (!unit || unit.side !== 'enemy') continue;
        hooks.damageUnit(unit, 3, actor);
        if (unit.hp > 0) { unit.burning = 2; hooks.floater(unit, 'BURNING', '#ff922b'); }
        hit.push(unit.name);
      }
      return actor.name + ' bursts an ember flask over ' + (hit.join(', ') || 'empty stone') + '.';
    }
    case 'smoke':
      target.veiled = 2;
      hooks.floater(target, 'VEILED -30%', '#ced4da');
      return actor.name + ' veils ' + target.name + ' in smoke (-30% to be hit).';
    default:
      return actor.name + ' uses ' + ability.name + '.';
  }
}
