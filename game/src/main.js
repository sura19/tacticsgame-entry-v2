// Lantern Tide II — main module: game state, turn flow and input.
// Six keepers with two abilities each hold a tidal causeway against ten
// kinds of storm-thing across six missions, four modes and nine relics.
// Rules live in board/combat/abilities/enemy-ai; this file orchestrates.

import { HEROES, heroById } from './data-heroes.js';
import { ENEMIES, enemyKind, enemyKindCount, bossKindCount } from './data-enemies.js';
import { campaignMissions, bossRushMissions, puzzleMissions, skirmishMission, MODES } from './data-missions.js';
import { RELICS, draftChoices } from './data-relics.js';
import { reachableTiles, manhattan, unitAt, crossTiles, shoveUnit, key } from './board.js';
import { attackPreview, rollAttack, applyDamage, hazardDamage } from './combat.js';
import { abilityTargets, executeAbility } from './abilities.js';
import { planEnemyTurn, bellmotherShield, freeSpawnTile } from './enemy-ai.js';
import { renderTopbar, renderFeatureStrip, renderLeft, renderBoard, renderBanner, renderRight, renderBottom, renderOverlay } from './render.js';
import { cue, setMuted, isMuted } from './audio.js';
import { applyShot, runAutotest } from './shots.js';

const SHORT_NAMES = {
  warden: 'Warden', harpooner: 'Harpoon', scout: 'Scout', tidecaller: 'Tide',
  mender: 'Mender', alchemist: 'Alchem.', hound: 'Hound', wraith: 'Wraith',
  brute: 'Brute', spitter: 'Spitter', imp: 'Imp', eel: 'Eel', archer: 'Archer',
  herald: 'Herald', bellmother: 'Bellmom', cinderking: 'C. King',
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;

const state = {
  mode: 'campaign', modeName: 'Campaign', queue: [], queueIndex: 0,
  mission: null, map: [], units: [], round: 1, phase: 'hero',
  selectedId: null, pending: null, moveTiles: new Map(),
  targetTiles: new Set(), crossTiles: new Set(), attackTargets: new Set(),
  preview: null, log: [], floaters: [], relics: [], score: 0,
  overlay: null, undo: null, bannerNote: '', hint: '', muted: false,
  rng: mulberry32(seed),
  featureLine: [
    [HEROES.length, 'KEEPERS'], [HEROES.length * 2, 'ABILITIES'],
    [enemyKindCount(), 'STORM KINDS'], [bossKindCount(), 'BOSSES'],
    [6, 'MISSIONS'], [MODES.length, 'MODES'], [RELICS.length, 'RELICS'],
  ],
};

let unitCounter = 0;
function makeHero(id, x, y) {
  const base = heroById(id);
  return {
    uid: ++unitCounter, id, side: 'hero', kind: id, name: base.name,
    shortName: SHORT_NAMES[id], role: base.role, blurb: base.blurb,
    glyph: base.glyph, color: base.color, x, y, hp: base.hp, maxHp: base.hp,
    move: base.move, range: base.range, damage: base.damage, speed: base.speed,
    abilities: base.abilities, cooldowns: {}, moved: false, acted: false,
    shield: 0, marked: 0, rooted: 0, burning: 0, veiled: 0, bonusMove: 0, boss: false,
  };
}

function makeEnemy(kind, x, y, hpOverride) {
  const base = enemyKind(kind);
  return {
    uid: ++unitCounter, id: kind + '-' + unitCounter, side: 'enemy', kind,
    name: base.name, shortName: SHORT_NAMES[kind], role: base.blurb, blurb: base.blurb,
    glyph: base.glyph, color: base.color, x, y,
    hp: hpOverride || base.hp, maxHp: hpOverride || base.hp,
    move: base.move, range: base.range, damage: base.damage, speed: base.speed,
    abilities: [], cooldowns: {}, moved: false, acted: false,
    shield: 0, marked: 0, rooted: 0, burning: 0, veiled: 0, bonusMove: 0,
    boss: Boolean(base.boss),
  };
}

function objectiveText(mission) {
  if (mission.objective === 'boss') return 'Defeat the boss.';
  if (mission.objective === 'defend') return 'Hold the beacons: survive 5 rounds.';
  if (mission.objective === 'puzzle') return 'One-round lethal: kill all THIS round.';
  return 'Defeat all ' + mission.enemies.length + ' storm-things.';
}

function startMode(modeId) {
  state.mode = modeId;
  state.modeName = MODES.find((mode) => mode.id === modeId).name;
  state.relics = [];
  state.score = 0;
  state.queueIndex = 0;
  if (modeId === 'campaign') state.queue = campaignMissions();
  else if (modeId === 'bossrush') state.queue = bossRushMissions();
  else if (modeId === 'puzzle') state.queue = puzzleMissions();
  else state.queue = [skirmishMission(state.rng, 1)];
  startMission();
}

function startMission() {
  const mission = state.queue[state.queueIndex];
  state.mission = mission;
  state.map = mission.map;
  state.objectiveText = objectiveText(mission);
  state.units = [
    ...mission.heroes.map(([id, x, y]) => makeHero(id, x, y)),
    ...mission.enemies.map(([kind, x, y, hp]) => makeEnemy(kind, x, y, hp)),
  ];
  state.round = 1;
  state.phase = 'hero';
  state.pending = null;
  state.preview = null;
  state.overlay = null;
  state.undo = null;
  state.floaters = [];
  state.log = [
    mission.name + ' — ' + mission.sub + '.',
    'Mark, drag, surge, burn: combos beat raw damage.',
    'Your turn, round 1. Click a keeper to move and act.',
  ];
  selectUnit(state.units.find((unit) => unit.side === 'hero').id, true);
  render();
}

function heroesAlive() { return state.units.filter((u) => u.side === 'hero' && u.hp > 0); }
function enemiesAlive() { return state.units.filter((u) => u.side === 'enemy' && u.hp > 0); }
function selectedUnit() { return state.units.find((u) => u.id === state.selectedId) || null; }

function addLog(line) { state.log.push(line); }
function addFloater(unit, text, color) {
  const floater = { x: unit.x, y: unit.y, text, color };
  state.floaters.push(floater);
  setTimeout(() => {
    state.floaters = state.floaters.filter((item) => item !== floater);
    render();
  }, 1600);
}

function selectUnit(id, silent = false) {
  state.selectedId = id;
  state.pending = null;
  state.crossTiles = new Set();
  refreshHighlights();
  const unit = selectedUnit();
  if (unit && unit.side === 'hero') {
    state.hint = '<b>' + unit.name + '</b> can move on <b class="blue">blue tiles</b>, attack ' +
      '<b class="red">red-ringed</b> enemies, or use an ability below. Hover an enemy for the preview.';
  } else if (unit) {
    state.hint = '<b>' + unit.name + '</b> — ' + unit.blurb;
  }
  if (!silent) cue('select');
}

function refreshHighlights() {
  const unit = selectedUnit();
  state.moveTiles = new Map();
  state.attackTargets = new Set();
  state.targetTiles = new Set();
  if (!unit || unit.side !== 'hero' || state.phase !== 'hero') return;
  if (!unit.moved && unit.rooted === 0 && !state.pending) {
    const movePoints = unit.move + unit.bonusMove + (state.relics.includes('boots') ? 1 : 0);
    state.moveTiles = reachableTiles(state.map, state.units, unit, movePoints);
  }
  if (!unit.acted) {
    for (const enemy of enemiesAlive()) {
      const distance = manhattan(unit, enemy);
      if (distance >= unit.range[0] && distance <= unit.range[1]) state.attackTargets.add(enemy.id);
    }
  }
  if (state.pending === 'attack') {
    for (const enemy of enemiesAlive()) {
      const distance = manhattan(unit, enemy);
      if (distance >= unit.range[0] && distance <= unit.range[1]) state.targetTiles.add(key(enemy.x, enemy.y));
    }
  } else if (state.pending) {
    const ability = unit.abilities.find((item) => item.id === state.pending);
    if (ability) {
      for (const tile of abilityTargets(state, unit, ability)) state.targetTiles.add(key(tile.x, tile.y));
    }
  }
}

function previewFor(attacker, defender) {
  const preview = attackPreview(state, attacker, defender);
  const distance = manhattan(attacker, defender);
  const inRange = distance >= attacker.range[0] && distance <= attacker.range[1];
  const lines = [];
  if (!inRange) lines.push('Out of range — ' + attacker.name + ' strikes at range ' +
    attacker.range[0] + '–' + attacker.range[1] + ', this target is ' + distance + ' away.');
  lines.push('Crit ' + preview.critChance + '% for ' + preview.critDamage + ' damage.');
  if (preview.reasons.length) lines.push(preview.reasons.join('; ') + '.');
  lines.push(preview.counter
    ? 'Counter-attack: ' + preview.counterDamage + ' damage back if it survives.'
    : 'No counter — outside its range.');
  if (preview.lethal && inRange) lines.push('This kills. Click the red-ringed target to strike.');
  else if (inRange) lines.push('Click the red-ringed target to strike.');
  return {
    title: '⚔ ' + attacker.name + ' → ' + defender.name,
    big: preview.damage + ' damage · ' + preview.hit + '% hit',
    lines,
  };
}

const hooks = {
  floater: addFloater,
  damageUnit(unit, amount, source) { damageUnit(unit, amount, source); },
  shove(unit, dx, dy, steps) { shoveWithHazards(unit, dx, dy, steps); },
};

function damageUnit(unit, amount, source) {
  if (unit.hp <= 0) return;
  const result = applyDamage(state, unit, amount);
  if (result.through > 0) addFloater(unit, '-' + result.through, unit.side === 'enemy' ? '#ffd43b' : '#ff7a93');
  if (result.absorbed > 0) addFloater(unit, 'SHIELD -' + result.absorbed, '#ced4da');
  if (result.died) {
    addLog(unit.name + ' is defeated' + (source ? ' by ' + source.name : '') + '.');
    addFloater(unit, 'DEFEATED', '#ffffff');
    if (unit.kind === 'imp') {
      addLog('The Cinder Imp explodes for 4!');
      for (const other of [...state.units]) {
        if (other !== unit && other.hp > 0 && manhattan(unit, other) === 1) damageUnit(other, 4, unit);
      }
    }
    if (state.mode === 'skirmish' && unit.side === 'enemy') state.score += unit.boss ? 50 : 10;
  }
  checkEnd();
}

function shoveWithHazards(unit, dx, dy, steps) {
  const result = shoveUnit(state.map, state.units, unit, dx, dy, steps);
  const hazard = hazardDamage(state, result.landing, result.stoppedBy);
  if (hazard.damage > 0 && unit.hp > 0) {
    addLog(unit.name + ' is shoved into ' + hazard.notes.join(' + ') + ' (-' + hazard.damage + ').');
    if (result.landing === 'e') unit.burning = Math.max(unit.burning, 2);
    damageUnit(unit, hazard.damage, null);
  }
  return result;
}

function doAttack(attacker, defender, isCounter = false) {
  const result = rollAttack(state, attacker, defender);
  if (!result.hit) {
    addLog(attacker.name + ' misses ' + defender.name + ' — ' + result.why +
      ' (needed ≤' + result.preview.hit + ', rolled ' + result.roll + ').');
    addFloater(defender, 'MISS', '#ced4da');
    cue('miss');
    return;
  }
  const damage = isCounter ? Math.ceil(result.damage / 2) : result.damage;
  addLog(attacker.name + (isCounter ? ' counters ' : ' hits ') + defender.name +
    ' for ' + damage + (result.crit ? ' (critical!)' : '') + '.');
  cue(attacker.side === 'hero' ? 'hit' : 'hurt');
  damageUnit(defender, damage, attacker);
  if (defender.hp > 0 && attacker.kind === 'brute' && !isCounter) {
    const dx = Math.sign(defender.x - attacker.x);
    const dy = Math.sign(defender.y - attacker.y);
    if (Math.abs(defender.x - attacker.x) >= Math.abs(defender.y - attacker.y)) shoveWithHazards(defender, dx || 1, 0, 1);
    else shoveWithHazards(defender, 0, dy || 1, 1);
    addLog('The Brine Brute shoves ' + defender.name + ' back.');
  }
  if (defender.hp > 0 && attacker.kind === 'cinderking') {
    defender.burning = Math.max(defender.burning, 2);
    addLog(defender.name + ' is set burning by the Cinder King.');
  }
  if (!isCounter && defender.hp > 0 && result.preview.counter && state.phase !== 'victory' && state.phase !== 'defeat') {
    doAttack(defender, attacker, true);
  }
}

function checkEnd() {
  if (state.phase === 'victory' || state.phase === 'defeat') return;
  if (heroesAlive().length === 0) {
    state.phase = 'defeat';
    state.overlay = { kind: 'defeat', text: 'All six keepers have fallen on ' + state.mission.name +
      '. Mark first, drag out of cover, and never end a turn in the open.' };
    cue('defeat');
    return;
  }
  const objective = state.mission.objective;
  const bossDead = enemiesAlive().every((unit) => !unit.boss) &&
    state.units.some((unit) => unit.boss);
  const cleared = objective === 'boss' ? bossDead : enemiesAlive().length === 0;
  if (cleared) onVictory();
}

function onVictory() {
  state.phase = 'victory';
  const standing = heroesAlive().length;
  const stars = standing >= 6 ? 3 : standing >= 4 ? 2 : 1;
  const hasNext = state.mode === 'skirmish' || state.queueIndex < state.queue.length - 1;
  const draft = hasNext && state.mode !== 'puzzle' ? draftChoices(state.relics, state.rng) : [];
  state.overlay = {
    kind: 'victory', stars, draft,
    text: '<b>' + state.mission.name + '</b> cleared in ' + state.round +
      (state.round === 1 ? ' round' : ' rounds') + ' with ' + standing + '/6 keepers standing.' +
      (state.mode === 'skirmish' ? ' Score ' + state.score + '.' : ''),
    nextLabel: hasNext ? 'Next mission →' : 'Play again — new run',
  };
  addLog('Victory in round ' + state.round + ' with ' + standing + '/6 keepers standing.');
  cue('victory');
}

function advanceAfterVictory() {
  if (state.mode === 'skirmish') {
    state.queue.push(skirmishMission(state.rng, state.queue.length + 1));
  }
  if (state.queueIndex < state.queue.length - 1) {
    state.queueIndex++;
    startMission();
  } else {
    startMode(state.mode);
  }
}

function tickBurning(units) {
  for (const unit of units) {
    if (unit.hp > 0 && unit.burning > 0) {
      const amount = 3 + (unit.side === 'enemy' && state.relics.includes('ember') ? 2 : 0);
      addLog(unit.name + ' burns for ' + amount + '.');
      addFloater(unit, 'BURN -' + amount, '#ff922b');
      damageUnit(unit, amount, null);
    }
    if (unit.hp > 0 && state.map[unit.y][unit.x] === 'D') {
      addLog(unit.name + ' struggles in deep water (-2).');
      damageUnit(unit, 2, null);
    }
  }
}

function endHeroTurn() {
  if (state.phase !== 'hero') return;
  if (state.mission.objective === 'puzzle' && enemiesAlive().length > 0) {
    state.phase = 'defeat';
    state.overlay = { kind: 'puzzle-fail', text: enemiesAlive().length +
      ' storm-things still stand. Chain mark → drag → surge → burn, and count every point of damage.' };
    render();
    return;
  }
  state.phase = 'enemy';
  state.pending = null;
  state.preview = null;
  state.bannerNote = 'THE STORM MOVES';
  addLog('— Enemy turn, round ' + state.round + ' —');
  tickBurning(enemiesAlive());
  const bellmother = enemiesAlive().find((unit) => unit.kind === 'bellmother');
  if (bellmother) {
    const shielded = bellmotherShield(state, bellmother);
    if (shielded.length) addLog('Bellmother tolls: ' + shielded.join(', ') + ' gain +4 shield.');
  }
  const herald = enemiesAlive().find((unit) => unit.kind === 'herald');
  if (herald && state.round % 3 === 0) {
    const tile = freeSpawnTile(state, herald);
    if (tile) {
      const hound = makeEnemy('hound', tile.x, tile.y);
      state.units.push(hound);
      addLog('The Tempest Herald calls a Storm Hound!');
      addFloater(hound, 'SUMMONED', '#ff7a93');
    }
  }
  render();
  if (state.phase === 'enemy') runEnemyPhase();
}

async function runEnemyPhase() {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  for (const enemy of enemiesAlive().sort((a, b) => b.speed - a.speed)) {
    if (state.phase !== 'enemy') return;
    if (enemy.hp <= 0) continue;
    state.bannerNote = enemy.name.toUpperCase() + ' MOVES';
    state.selectedId = enemy.id;
    render();
    await wait(420);
    const plan = planEnemyTurn(state, enemy);
    if (plan.moveTo) {
      enemy.x = plan.moveTo.x;
      enemy.y = plan.moveTo.y;
      cue('move');
      render();
      await wait(300);
    } else if (plan.rooted) {
      addLog(enemy.name + ' strains against the gull net — rooted.');
    }
    if (plan.target && plan.target.hp > 0 && state.phase === 'enemy') {
      doAttack(enemy, plan.target);
      render();
      await wait(460);
    }
    if (state.phase !== 'enemy') { render(); return; }
  }
  startHeroRound();
}

function startHeroRound() {
  state.round++;
  for (const unit of state.units) {
    if (unit.marked > 0) unit.marked--;
    if (unit.rooted > 0) unit.rooted--;
    if (unit.veiled > 0) unit.veiled--;
    if (unit.burning > 0) unit.burning--;
  }
  if (state.mission.objective === 'defend' && state.round > 5) { onVictory(); render(); return; }
  state.phase = 'hero';
  for (const hero of heroesAlive()) {
    hero.moved = false;
    hero.acted = false;
    hero.bonusMove = 0;
    for (const id of Object.keys(hero.cooldowns)) {
      if (hero.cooldowns[id] > 0) hero.cooldowns[id]--;
    }
  }
  state.undo = null;
  tickBurning(heroesAlive());
  addLog('— Your turn, round ' + state.round + ' —');
  cue('turn');
  const first = heroesAlive()[0];
  if (first) selectUnit(first.id, true);
  render();
}

function afterHeroActs(hero) {
  refreshHighlights();
  if (hero.acted && hero.moved) {
    const next = heroesAlive().find((unit) => !(unit.acted && unit.moved));
    if (next) selectUnit(next.id, true);
  }
  render();
}

function onTileClick(x, y) {
  if (state.overlay) return;
  const unit = unitAt(state.units, x, y);
  const hero = selectedUnit();
  if (state.phase === 'hero' && hero && hero.side === 'hero' && state.pending) {
    if (state.pending === 'attack') {
      if (unit && unit.side === 'enemy' && state.attackTargets.has(unit.id)) {
        state.preview = previewFor(hero, unit);
        doAttack(hero, unit);
        hero.acted = true;
        state.pending = null;
        afterHeroActs(hero);
        return;
      }
    } else if (state.targetTiles.has(key(x, y))) {
      const ability = hero.abilities.find((item) => item.id === state.pending);
      const line = executeAbility(state, hero, ability, { x, y }, hooks);
      addLog(line);
      cue('ability');
      hero.acted = true;
      hero.cooldowns[ability.id] = Math.max(0, ability.cooldown - (state.relics.includes('bell') ? 1 : 0));
      state.pending = null;
      state.crossTiles = new Set();
      state.preview = null;
      checkEnd();
      afterHeroActs(hero);
      return;
    }
    state.pending = null;
    state.crossTiles = new Set();
    refreshHighlights();
    render();
    return;
  }
  if (unit && unit.side === 'hero' && state.phase === 'hero') { selectUnit(unit.id); render(); return; }
  if (unit && unit.side === 'enemy') {
    if (hero && hero.side === 'hero' && !hero.acted && state.attackTargets.has(unit.id)) {
      state.preview = previewFor(hero, unit);
      doAttack(hero, unit);
      hero.acted = true;
      afterHeroActs(hero);
      return;
    }
    state.selectedId = unit.id;
    state.preview = hero && hero.side === 'hero' ? previewFor(hero, unit) : null;
    state.hint = '<b>' + unit.name + '</b> — ' + unit.blurb;
    refreshHighlights();
    render();
    return;
  }
  if (state.phase === 'hero' && hero && hero.side === 'hero' && !hero.moved &&
      state.moveTiles.has(key(x, y))) {
    state.undo = { heroId: hero.id, x: hero.x, y: hero.y };
    hero.x = x;
    hero.y = y;
    hero.moved = true;
    addLog(hero.name + ' repositions on the causeway.');
    cue('move');
    refreshHighlights();
    render();
  }
}

function onTileHover(x, y) {
  if (state.phase !== 'hero' || state.overlay) return;
  const hero = selectedUnit();
  if (!hero || hero.side !== 'hero') return;
  const unit = unitAt(state.units, x, y);
  let changed = false;
  if (unit && unit.side === 'enemy' && !hero.acted) {
    state.preview = previewFor(hero, unit);
    changed = true;
  }
  if (state.pending && state.pending !== 'attack') {
    const ability = hero.abilities.find((item) => item.id === state.pending);
    if (ability && ability.target === 'tile' && state.targetTiles.has(key(x, y))) {
      state.crossTiles = new Set(crossTiles(x, y).map((tile) => key(tile.x, tile.y)));
      const victims = [...state.crossTiles]
        .map((tileKey) => tileKey.split(',').map(Number))
        .map(([cx, cy]) => unitAt(state.units, cx, cy))
        .filter((victim) => victim && victim.side === 'enemy');
      state.preview = {
        title: '✳ ' + ability.name,
        big: victims.length ? 'Hits ' + victims.map((v) => v.name).join(', ') : 'Hits empty water',
        lines: [ability.text, 'The pale cross is the blast. Click to unleash.'],
      };
      changed = true;
    }
  }
  if (changed) render();
}

function render() {
  document.getElementById('topbar').innerHTML = renderTopbar(state);
  document.getElementById('feature-strip').innerHTML = renderFeatureStrip(state);
  document.getElementById('left').innerHTML = renderLeft(state);
  document.getElementById('banner').innerHTML = renderBanner(state);
  document.getElementById('board').innerHTML = renderBoard(state);
  document.getElementById('overlay').innerHTML = renderOverlay(state);
  document.getElementById('right').innerHTML = renderRight(state);
  document.getElementById('bottom').innerHTML = renderBottom(state);
  document.getElementById('status').textContent =
    state.mission.name + ', round ' + state.round + ', ' + state.phase + ' phase. ' +
    heroesAlive().length + ' keepers and ' + enemiesAlive().length + ' storm-things standing.';
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  const hero = selectedUnit();
  if (action === 'tile') onTileClick(Number(button.dataset.x), Number(button.dataset.y));
  else if (action === 'mode') { startMode(button.dataset.id); }
  else if (action === 'end-turn') endHeroTurn();
  else if (action === 'attack' && hero) {
    state.pending = state.pending === 'attack' ? null : 'attack';
    state.hint = '<b>Attack armed.</b> Click a red-ringed enemy — the preview shows damage, hit chance and counter.';
    refreshHighlights(); render();
  } else if (action === 'ability' && hero) {
    const ability = hero.abilities.find((item) => item.id === button.dataset.id);
    if (ability.target === 'self') {
      addLog(executeAbility(state, hero, ability, { x: hero.x, y: hero.y }, hooks));
      cue('ability');
      hero.acted = true;
      hero.cooldowns[ability.id] = Math.max(0, ability.cooldown - (state.relics.includes('bell') ? 1 : 0));
      afterHeroActs(hero);
    } else {
      state.pending = state.pending === ability.id ? null : ability.id;
      state.hint = '<b>' + ability.name + ' armed.</b> ' + ability.text + ' Click a purple target.';
      refreshHighlights(); render();
    }
  } else if (action === 'wait' && hero && hero.side === 'hero') {
    hero.acted = true; hero.moved = true;
    addLog(hero.name + ' waits, lantern raised.');
    afterHeroActs(hero);
  } else if (action === 'undo' && state.undo) {
    const unit = state.units.find((item) => item.id === state.undo.heroId);
    if (unit) { unit.x = state.undo.x; unit.y = state.undo.y; unit.moved = false; selectUnit(unit.id, true); }
    state.undo = null;
    render();
  } else if (action === 'help') { state.overlay = { kind: 'help' }; render(); }
  else if (action === 'close-overlay') { state.overlay = null; render(); }
  else if (action === 'mute') { setMuted(!isMuted()); state.muted = isMuted(); render(); }
  else if (action === 'restart') { state.overlay = null; startMission(); }
  else if (action === 'relic') {
    state.relics.push(button.dataset.id);
    advanceAfterVictory();
  } else if (action === 'next-mission') advanceAfterVictory();
});

document.addEventListener('mouseover', (event) => {
  const tile = event.target.closest('[data-action="tile"]');
  if (tile) onTileHover(Number(tile.dataset.x), Number(tile.dataset.y));
});

document.addEventListener('keydown', (event) => {
  if (event.key >= '1' && event.key <= '6') {
    const hero = heroesAlive()[Number(event.key) - 1];
    if (hero) { selectUnit(hero.id); render(); }
  } else if (event.key === 'e' || event.key === 'E') endHeroTurn();
  else if (event.key === ' ') {
    event.preventDefault();
    const hero = selectedUnit();
    if (hero && hero.side === 'hero' && state.phase === 'hero') {
      hero.acted = true; hero.moved = true; afterHeroActs(hero);
    }
  } else if (event.key === 'Escape') {
    state.pending = null; state.overlay = null; state.crossTiles = new Set();
    refreshHighlights(); render();
  } else if (event.key === 'h' || event.key === 'H') { state.overlay = { kind: 'help' }; render(); }
  else if (event.key === 'm' || event.key === 'M') { setMuted(!isMuted()); state.muted = isMuted(); render(); }
});

// Hooks for deterministic screenshot states and the self-test.
const api = {
  state, render, selectUnit, startMode, startMission, previewFor,
  addLog, addFloater, damageUnit, doAttack, endHeroTurn,
  jumpTo(mode, index) {
    startMode(mode);
    state.queueIndex = index;
    startMission();
  },
  unit(kindOrId) {
    return state.units.find((unit) => unit.kind === kindOrId || unit.id === kindOrId);
  },
};
window.__lanternTide = api;

startMode('campaign');
if (params.get('shot')) applyShot(params.get('shot'), api);
if (params.get('autotest')) runAutotest(api);
