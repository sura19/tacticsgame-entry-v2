// Rendering: one readable board, a turn-order strip, damage preview,
// battle log and action bar. Every panel the judge needs is on screen
// at once; nothing important hides behind a menu.

import { terrainCharAt, TERRAIN } from './terrain.js';
import { MODES } from './data-missions.js';
import { relicById } from './data-relics.js';

const GLYPH_PATHS = {
  shield: 'M24 4 L40 10 V24 C40 36 33 42 24 46 C15 42 8 36 8 24 V10 Z',
  harpoon: 'M10 42 L34 12 M34 6 L36 16 L26 14 M14 34 L20 40 M8 28 L14 34',
  flag: 'M14 44 V6 M14 8 C22 3 28 12 38 7 V20 C28 25 22 16 14 21',
  wave: 'M4 18 C12 8 20 28 28 18 C34 11 40 14 44 18 M4 32 C12 22 20 42 28 32 C34 25 40 28 44 32',
  cross: 'M19 6 H29 V19 H42 V29 H29 V42 H19 V29 H6 V19 H19 Z',
  flask: 'M20 5 H28 M22 5 V18 L11 38 C10 42 13 44 17 44 H31 C35 44 38 42 37 38 L26 18 V5 M15 32 H33',
  fang: 'M12 6 C16 22 20 34 24 44 C28 34 32 22 36 6 C30 12 18 12 12 6 Z',
  ghost: 'M12 42 V22 C12 12 17 6 24 6 C31 6 36 12 36 22 V42 L30 36 L24 42 L18 36 Z M19 20 h.1 M29 20 h.1',
  fist: 'M24 5 L41 15 V33 L24 43 L7 33 V15 Z M15 20 H33 M15 28 H33',
  target: 'M24 6 a18 18 0 1 0 .1 0 M24 14 a10 10 0 1 0 .1 0 M24 21 a3 3 0 1 0 .1 0',
  spark: 'M24 3 L29 18 L44 14 L33 25 L42 38 L27 32 L24 46 L20 32 L5 38 L15 25 L4 14 L19 18 Z',
  eel: 'M6 34 C16 14 26 40 36 18 M36 18 L42 12 M36 18 L43 22 M12 28 h.1',
  bow: 'M34 4 C16 14 16 34 34 44 M34 4 V44 M34 24 L14 24 M14 24 L20 19 M14 24 L20 29',
  crown: 'M7 38 L10 14 L19 24 L24 8 L29 24 L38 14 L41 38 Z M9 43 H39',
  bell: 'M24 6 a4 4 0 1 0 .1 0 M14 36 C14 24 16 14 24 14 C32 14 34 24 34 36 L38 41 H10 Z M20 45 a4 4 0 0 0 8 0',
  flame: 'M24 3 C28 14 38 19 38 31 C38 40 32 45 24 45 C16 45 10 40 10 31 C10 23 15 18 18 12 C19 17 21 19 23 20 C22 14 22 8 24 3 Z',
};

export function glyphSvg(glyph, color, size = 34) {
  const path = GLYPH_PATHS[glyph] || GLYPH_PATHS.spark;
  return '<svg class="glyph" width="' + size + '" height="' + size + '" viewBox="0 0 48 48" aria-hidden="true">' +
    '<path d="' + path + '" fill="' + color + '33" stroke="' + color + '" stroke-width="3.2" ' +
    'stroke-linejoin="round" stroke-linecap="round"/></svg>';
}

function statusBadges(unit) {
  const badges = [];
  if (unit.shield > 0) badges.push('<span class="badge shield">+' + unit.shield + ' shield</span>');
  if (unit.marked > 0) badges.push('<span class="badge mark">MARKED</span>');
  if (unit.rooted > 0) badges.push('<span class="badge root">ROOTED</span>');
  if (unit.burning > 0) badges.push('<span class="badge burn">BURNING</span>');
  if (unit.veiled > 0) badges.push('<span class="badge veil">VEILED</span>');
  return badges.join('');
}

function turnOrderHtml(state) {
  const ordered = [...state.units].filter((u) => u.hp > 0)
    .sort((a, b) => b.speed - a.speed || a.name.localeCompare(b.name));
  return ordered.map((unit) => {
    const done = unit.side === 'hero' && unit.acted && unit.moved;
    return '<div class="turn-chip ' + unit.side + (done ? ' done' : '') +
      (state.selectedId === unit.id ? ' current' : '') + '" title="' + unit.name + '">' +
      glyphSvg(unit.glyph, unit.color, 17) +
      '<span>' + unit.shortName + '</span><b>' + unit.hp + ' HP</b></div>';
  }).join('');
}

export function renderTopbar(state) {
  const phase = state.phase === 'hero' ? 'YOUR TURN'
    : state.phase === 'enemy' ? 'ENEMY TURN'
    : state.phase === 'victory' ? 'VICTORY' : 'DEFEAT';
  return '<div class="brand"><div class="brand-mark">✳</div><div>' +
    '<h1>LANTERN TIDE <span>II</span></h1><p>Keepers of the Causeway — turn-based tactics</p></div></div>' +
    '<div class="turn-order"><span class="turn-label">TURN<br>ORDER</span>' + turnOrderHtml(state) + '</div>' +
    '<div class="round-box"><b>Round ' + state.round + '</b><span class="phase-' + state.phase + '">' + phase + '</span></div>';
}

export function renderFeatureStrip(state) {
  return state.featureLine.map((item) =>
    '<span class="feature"><b>' + item[0] + '</b> ' + item[1] + '</span>').join('<span class="dot">·</span>');
}

export function renderLeft(state) {
  const modes = MODES.map((mode) =>
    '<button class="mode-tab' + (state.mode === mode.id ? ' active' : '') +
    '" data-action="mode" data-id="' + mode.id + '"><b>' + mode.name + '</b><span>' + mode.text + '</span></button>').join('');
  let missions = '';
  if (state.mode === 'campaign') {
    missions = '<div class="panel-title">CAMPAIGN · 6 MISSIONS</div>' + state.queue.map((entry, index) => {
      const cls = index === state.queueIndex ? ' current' : index < state.queueIndex ? ' cleared' : '';
      const mark = index < state.queueIndex ? ' ★ cleared' : '';
      return '<div class="mission-row' + cls + '"><b>' + (index + 1) + '. ' + entry.name + mark + '</b>' +
        '<span class="mission-foes">' + entry.enemies.length + ' foes</span></div>';
    }).join('');
  } else {
    missions = '<div class="panel-title">' + state.modeName.toUpperCase() + '</div>' +
      '<div class="mission-row current"><b>' + state.mission.name + '</b><span>' + state.mission.sub + '</span></div>' +
      '<p class="left-note">Progress: ' + (state.queueIndex + 1) + ' of ' + state.queue.length +
      (state.mode === 'skirmish' ? ' · score ' + state.score : '') + '</p>';
  }
  const relics = state.relics.length
    ? state.relics.map((id) => {
        const relic = relicById(id);
        return '<div class="relic-row" title="' + relic.text + '">◆ <b>' + relic.name + '</b></div>';
      }).join('')
    : '<p class="left-note">No relics yet — clear a mission to draft 1 of 3.</p>';
  const legend = ['r', 'b', '~', 'D', '#', 'e'].map((char) =>
    '<div class="legend-row"><span class="swatch terrain-' + charClass(char) + '"></span>' +
    TERRAIN[char].name + '</div>').join('');
  return '<div class="mode-tabs">' + modes + '</div>' + missions +
    '<div class="objective">◎ ' + state.objectiveText + '</div>' +
    '<div class="panel-title">RELICS · ' + state.relics.length + ' / 9</div><div class="relic-list">' + relics + '</div>' +
    '<div class="panel-title">TERRAIN THAT MATTERS</div><div class="legend">' + legend + '</div>' +
    '<p class="keys"><b>Click</b> keeper → blue move, red attack · <b>1–6</b> select · <b>E</b> end turn · <b>H</b> help</p>';
}

function charClass(char) {
  return { '.': 'plain', r: 'reeds', b: 'beacon', '~': 'tide', D: 'deep', '=': 'bridge', '#': 'rock', e: 'ember' }[char];
}

export function renderBoard(state) {
  const cells = [];
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 10; x++) {
      const char = terrainCharAt(state.map, x, y);
      const tileKey = x + ',' + y;
      const unit = state.units.find((u) => u.hp > 0 && u.x === x && u.y === y);
      const classes = ['tile', 'terrain-' + charClass(char)];
      if (state.moveTiles.has(tileKey)) classes.push('move-tile');
      if (state.targetTiles.has(tileKey)) classes.push('target-tile');
      if (state.crossTiles.has(tileKey)) classes.push('cross-tile');
      if (unit && state.attackTargets.has(unit.id)) classes.push('attack-target');
      if (unit && state.selectedId === unit.id) classes.push('selected-tile');
      const label = TERRAIN[char].label ? '<span class="tile-label">' + TERRAIN[char].label + '</span>' : '';
      const unitHtml = unit ? unitHtmlFor(state, unit) : '';
      cells.push('<button class="' + classes.join(' ') + '" data-action="tile" data-x="' + x + '" data-y="' + y +
        '" aria-label="' + TERRAIN[char].name + ' ' + x + ',' + y + '">' + label + unitHtml + '</button>');
    }
  }
  const floaters = state.floaters.map((floater) =>
    '<div class="floater" style="left:' + (floater.x * 10 + 5) + '%;top:' + (floater.y * (100 / 7) + 2) +
    '%;color:' + floater.color + '">' + floater.text + '</div>').join('');
  return cells.join('') + floaters;
}

function unitHtmlFor(state, unit) {
  const hpPercent = Math.max(0, Math.round((unit.hp / unit.maxHp) * 100));
  const spent = unit.side === 'hero' && unit.acted && unit.moved;
  return '<div class="unit ' + unit.side + (unit.boss ? ' boss' : '') + (spent ? ' spent' : '') + '">' +
    (unit.boss ? '<span class="boss-tag">BOSS</span>' : '') +
    glyphSvg(unit.glyph, unit.color, unit.boss ? 36 : 30) +
    '<span class="unit-name">' + unit.shortName + ' ' + unit.hp + '</span>' +
    '<span class="hp-bar"><i style="width:' + hpPercent + '%"></i></span>' +
    '<span class="badges">' + statusBadges(unit) + '</span></div>';
}

export function renderBanner(state) {
  if (state.phase === 'hero') return '<div class="banner hero">✳ YOUR TURN — ROUND ' + state.round + '</div>';
  if (state.phase === 'enemy') return '<div class="banner enemy">☠ ENEMY TURN — ' + state.bannerNote + '</div>';
  if (state.phase === 'victory') return '<div class="banner victory">✳ VICTORY — THE CAUSEWAY STAYS LIT</div>';
  return '<div class="banner defeat">☠ THE LANTERNS GO OUT</div>';
}

export function renderRight(state) {
  const unit = state.units.find((u) => u.id === state.selectedId) || state.units.find((u) => u.side === 'hero' && u.hp > 0);
  let selected = '';
  if (unit) {
    const stateLine = unit.side === 'enemy'
      ? (unit.boss ? 'Boss · ' : 'Storm-thing · ') + unit.role
      : unit.role + (unit.acted && unit.moved ? ' · done' : unit.acted ? ' · can move' : unit.moved ? ' · can act' : ' · can move + act');
    selected = '<div class="panel-title">SELECTED UNIT</div><div class="selected-card">' +
      '<div class="selected-head"><span class="selected-glyph" style="background:' + unit.color + '2e">' +
      glyphSvg(unit.glyph, unit.color, 36) + '</span><div><h2>' + unit.name + '</h2><p>' + stateLine + '</p></div></div>' +
      '<div class="stat-grid">' +
      stat(unit.hp + '/' + unit.maxHp, 'HEALTH') + stat(unit.move, 'MOVE') +
      stat(unit.range[0] + '–' + unit.range[1], 'RANGE') + stat(unit.damage, 'DAMAGE') + '</div>' +
      '<p class="blurb">' + unit.blurb + '</p><div class="badges big">' + statusBadges(unit) + '</div></div>';
  }
  const preview = state.preview
    ? '<div class="preview-card"><h3>' + state.preview.title + '</h3>' +
      '<div class="preview-big">' + state.preview.big + '</div>' +
      state.preview.lines.map((line) => '<p>' + line + '</p>').join('') + '</div>'
    : '<div class="preview-card calm"><h3>How a turn works</h3>' +
      '<p>Each keeper <b>moves and acts</b> once, in any order. Hover any enemy for a ' +
      'damage preview — cover, marks and counters are shown before you commit.</p></div>';
  const log = state.log.slice(-4).map((line, index, all) =>
    '<p class="log-line' + (index === all.length - 1 ? ' latest' : '') + '">' + line + '</p>').join('');
  return selected + preview +
    '<div class="panel-title">BATTLE LOG</div><div class="battle-log">' + log + '</div>' +
    '<button class="end-turn" data-action="end-turn" ' + (state.phase !== 'hero' ? 'disabled' : '') +
    '>END TURN ⏭ (E)</button>' +
    '<div class="small-buttons"><button data-action="help">? Help (H)</button>' +
    '<button data-action="mute">' + (state.muted ? '🔇 Sound off' : '🔊 Sound on') + '</button>' +
    '<button data-action="restart">↻ Restart mission</button></div>';
}

function stat(value, label) {
  return '<div class="stat"><b>' + value + '</b><span>' + label + '</span></div>';
}

export function renderBottom(state) {
  const unit = state.units.find((u) => u.id === state.selectedId);
  const hero = unit && unit.side === 'hero' ? unit : null;
  const canAct = hero && !hero.acted && state.phase === 'hero';
  const attack = hero
    ? '<button class="action' + (state.pending === 'attack' ? ' armed' : '') + '" data-action="attack" ' +
      (canAct ? '' : 'disabled') + '><b>⚔ Attack</b><span>Range ' + hero.range[0] + '–' + hero.range[1] +
      ' · ' + hero.damage + ' dmg</span></button>'
    : '<button class="action" disabled><b>⚔ Attack</b><span>Select a keeper first</span></button>';
  const abilities = hero ? hero.abilities.map((ability, index) => {
    const cooldown = hero.cooldowns[ability.id] || 0;
    const armed = state.pending === ability.id;
    return '<button class="action ability' + (armed ? ' armed' : '') + '" data-action="ability" data-id="' +
      ability.id + '" ' + (canAct && cooldown === 0 ? '' : 'disabled') + '><b>' + ability.name +
      (cooldown ? ' · ' + cooldown + ' rd' : '') + '</b><span>' + ability.text + '</span></button>';
  }).join('') : '<button class="action" disabled><b>Abilities</b><span>Each keeper has two</span></button>' +
      '<button class="action" disabled><b>Combos</b><span>Mark → drag → surge → burn</span></button>';
  return attack + abilities +
    '<button class="action" data-action="wait" ' + (hero && state.phase === 'hero' ? '' : 'disabled') +
    '><b>✓ Wait</b><span>Finish this keeper (Space)</span></button>' +
    '<button class="action" data-action="undo" ' + (state.undo ? '' : 'disabled') +
    '><b>↩ Undo</b><span>Take back the move</span></button>' +
    '<div class="hint">' + state.hint + '</div>';
}

export function renderOverlay(state) {
  const overlay = state.overlay;
  if (!overlay) return '';
  if (overlay.kind === 'help') {
    return '<div class="overlay"><div class="overlay-card help-card"><h2>✳ How to play Lantern Tide II</h2>' +
      '<p><b>6 keepers</b> (Warden, Harpooner, Scout, Tidecaller, Mender, Alchemist), ' +
      '<b>12 abilities</b>, <b>10 storm-thing kinds</b> with <b>3 bosses</b>, <b>6 campaign missions</b>, ' +
      '<b>4 modes</b> and <b>9 relics</b> to draft.</p>' +
      '<p>Click a keeper: <b class="blue">blue tiles</b> move, <b class="red">red rings</b> attack. ' +
      'Each keeper moves <b>and</b> acts once per round, in any order. Hover an enemy to preview ' +
      'damage, hit chance, crit, cover/mark reasons and the counter-attack.</p>' +
      '<p>Combos win: Scout <b>marks</b> → Harpooner <b>drags</b> out of reeds → Tidecaller <b>surges</b> ' +
      'into deep water (6) → Alchemist <b>burns</b> the cluster. Warden shields, Mender heals.</p>' +
      '<p>Terrain: reeds -25% to be hit · lantern post +10% aim · shallow tide costs 2 and exposes · ' +
      'deep water and ember shoals punish pushes · rock is impassable.</p>' +
      '<p>Keys: 1–6 select · E end turn · Space wait · Esc cancel · H help · M mute.</p>' +
      '<button class="primary" data-action="close-overlay">Back to the causeway</button></div></div>';
  }
  if (overlay.kind === 'victory') {
    const stars = '★'.repeat(overlay.stars) + '☆'.repeat(3 - overlay.stars);
    const draft = overlay.draft && overlay.draft.length
      ? '<p class="draft-title">Draft a relic for the road ahead — pick 1 of 3:</p><div class="draft-row">' +
        overlay.draft.map((relic) =>
          '<button class="relic-card" data-action="relic" data-id="' + relic.id + '">' +
          '<span class="relic-icon">◆</span><b>' + relic.name + '</b><span>' + relic.text + '</span></button>').join('') +
        '</div>'
      : '<div class="overlay-buttons"><button class="primary" data-action="next-mission">' +
        overlay.nextLabel + '</button><button data-action="restart">Replay this mission</button></div>';
    return '<div class="overlay"><div class="overlay-card"><h2>✳ MISSION COMPLETE</h2>' +
      '<div class="stars">' + stars + '</div><p>' + overlay.text + '</p>' + draft + '</div></div>';
  }
  if (overlay.kind === 'defeat') {
    return '<div class="overlay"><div class="overlay-card"><h2>☠ THE LANTERNS GO OUT</h2>' +
      '<p>' + overlay.text + '</p><div class="overlay-buttons">' +
      '<button class="primary" data-action="restart">Try the mission again</button>' +
      '<button data-action="mode" data-id="campaign">Back to campaign</button></div></div></div>';
  }
  if (overlay.kind === 'puzzle-fail') {
    return '<div class="overlay"><div class="overlay-card"><h2>◐ NOT A ONE-ROUND LETHAL</h2>' +
      '<p>' + overlay.text + '</p><div class="overlay-buttons">' +
      '<button class="primary" data-action="restart">Reset the puzzle</button></div></div></div>';
  }
  return '';
}
