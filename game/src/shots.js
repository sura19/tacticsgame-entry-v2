// Deterministic screenshot states (?shot=cover|draft|boss|surge) and a
// DOM-click self-test (?autotest=1). Shots stage real game states —
// positions, wounds, marks, logs — through the same state the player
// sees; nothing is composited or drawn outside the game's own render.

function place(api, kind, x, y, hp) {
  const unit = api.unit(kind);
  if (!unit) return null;
  unit.x = x;
  unit.y = y;
  if (hp) unit.hp = hp;
  return unit;
}

function coverShot(api) {
  const { state } = api;
  state.relics = ['oil'];
  state.round = 2;
  place(api, 'warden', 3, 3, 21);
  place(api, 'scout', 4, 2, 11);
  place(api, 'tidecaller', 3, 5, 16);
  place(api, 'mender', 2, 4, 16);
  place(api, 'alchemist', 4, 5, 13);
  const harpooner = place(api, 'harpooner', 5, 4, 17);
  const brute = place(api, 'brute', 7, 4, 19);
  brute.marked = 2;
  place(api, 'wraith', 6, 1, 12);
  place(api, 'spitter', 8, 2, 13);
  const hounds = state.units.filter((unit) => unit.kind === 'hound');
  hounds[0].x = 8; hounds[0].y = 5; hounds[0].hp = 13;
  hounds[1].x = 9; hounds[1].y = 3; hounds[1].hp = 9;
  api.unit('warden').shield = 7;
  state.log = [
    'Scout marks Brine Brute — allies +20% hit, +2 damage.',
    'Warden raises a Beacon Aegis on Warden (+7 shield).',
    'Mist Wraith hits Scout for 4. Counter misses.',
    'Harpooner wades into range, harpoon ready.',
  ];
  api.selectUnit(harpooner.id, true);
  state.preview = api.previewFor(harpooner, brute);
  state.hint = '<b>Harpooner</b> can move on <b class="blue">blue tiles</b> or strike the ' +
    '<b>marked Brute</b> now — preview shows damage, hit chance and counter before you commit.';
  api.render();
}

function draftShot(api) {
  const { state } = api;
  api.jumpTo('campaign', 1);
  state.relics = ['oil'];
  state.round = 4;
  place(api, 'warden', 4, 2, 18);
  place(api, 'scout', 5, 3, 12);
  place(api, 'tidecaller', 3, 4, 14);
  place(api, 'harpooner', 4, 4, 15);
  place(api, 'mender', 2, 3, 16);
  place(api, 'alchemist', 5, 5, 11);
  for (const enemy of state.units.filter((unit) => unit.side === 'enemy')) enemy.hp = 0;
  state.phase = 'victory';
  state.log = [
    'Tidecaller surges Brute into deep water (-6). Defeated!',
    'Alchemist bursts an ember flask over the bridge.',
    'Victory in round 4 with 6/6 keepers standing.',
  ];
  state.overlay = {
    kind: 'victory', stars: 3,
    text: '<b>Sunken Bell Bridges</b> cleared in 4 rounds with 6/6 keepers standing. ' +
      'Next: The Tempest Herald, first of 3 bosses.',
    draft: [
      { id: 'hooks', name: 'Barbed Hooks', text: '+1 damage on ranged attacks (range 2+).' },
      { id: 'undertow', name: 'Undertow Charm', text: 'Push and pull hazards deal +3 damage.' },
      { id: 'bell', name: 'Second Bell', text: 'Ability cooldowns are 1 round shorter.' },
    ],
    nextLabel: 'Next mission →',
  };
  api.selectUnit(api.unit('tidecaller').id, true);
  state.hint = '<b>Relic draft:</b> pick 1 of 3 — your build carries through all 6 missions and 3 bosses.';
  api.render();
}

function bossShot(api) {
  const { state } = api;
  api.jumpTo('campaign', 5);
  state.relics = ['oil', 'hooks', 'undertow'];
  state.round = 4;
  state.phase = 'enemy';
  state.bannerNote = 'CINDER KING MOVES';
  place(api, 'warden', 4, 3, 15);
  place(api, 'scout', 5, 5, 9);
  place(api, 'tidecaller', 3, 5, 12);
  place(api, 'harpooner', 3, 2, 10);
  place(api, 'mender', 2, 3, 16);
  const alchemist = place(api, 'alchemist', 4, 4, 8);
  alchemist.burning = 2;
  const king = place(api, 'cinderking', 6, 3, 34);
  place(api, 'archer', 8, 1, 12);
  place(api, 'brute', 7, 4, 18);
  place(api, 'eel', 8, 5, 14);
  const imps = state.units.filter((unit) => unit.kind === 'imp');
  imps[0].x = 7; imps[0].y = 2;
  imps[1].x = 8; imps[1].y = 3; imps[1].hp = 5;
  api.unit('archer').marked = 1;
  state.log = [
    'Ash Archer shoots Scout — MISS (reed cover -25%, rolled 71).',
    'Brine Brute hits Warden for 8 (6 absorbed by shield).',
    'Cinder King lashes Warden for 7. Counter -3.',
    'Alchemist is burning. Mender can cleanse with Salt Ward.',
  ];
  state.selectedId = king.id;
  state.moveTiles = new Map();
  state.attackTargets = new Set();
  state.preview = {
    title: '♛ Cinder King — final boss',
    big: '34/52 HP · range 1–2 · 8 damage',
    lines: [
      'His hits set keepers burning for 3 a round.',
      'Mark him, drag his guards into deep water, shield whoever he faces.',
    ],
  };
  state.hint = 'The <b>Cinder King</b> (52 HP boss) burns whoever he hits. ' +
    'Salt Ward cleanses, Smoke Veil hides, deep water still deals 6.';
  api.addFloater(api.unit('scout'), 'MISS — reed cover', '#ffffff');
  api.addFloater(api.unit('warden'), 'COUNTER -3', '#ffd43b');
  api.render();
}

function surgeShot(api) {
  const { state } = api;
  api.jumpTo('campaign', 1);
  state.relics = ['oil', 'undertow'];
  state.round = 3;
  place(api, 'warden', 4, 3, 20);
  place(api, 'scout', 3, 6, 11);
  const tidecaller = place(api, 'tidecaller', 3, 3, 15);
  place(api, 'harpooner', 2, 5, 14);
  place(api, 'mender', 2, 4, 15);
  place(api, 'alchemist', 4, 5, 13);
  const brute = place(api, 'brute', 5, 2, 19);
  brute.marked = 2;
  place(api, 'spitter', 6, 2, 9);
  place(api, 'wraith', 5, 3, 12);
  place(api, 'hound', 7, 5, 14);
  place(api, 'imp', 7, 4, 9);
  const spitters = state.units.filter((unit) => unit.kind === 'spitter');
  if (spitters[1]) { spitters[1].x = 8; spitters[1].y = 4; }
  state.log = [
    'Scout marks Brute on the bridge.',
    'Harpooner drags Spitter onto the planks — no cover here.',
    'Three storm-things bunch on the bridge chokepoint.',
    'Tidecaller raises both hands. The tide answers.',
  ];
  api.selectUnit(tidecaller.id, true);
  api.render();
  const button = document.querySelector('[data-action="ability"][data-id="surge"]');
  if (button) button.click();
  const tile = document.querySelector('[data-action="tile"][data-x="5"][data-y="2"]');
  if (tile) tile.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
  state.hint = '<b>Tide Surge</b> preview: the pale cross hits Brute, Spitter and Wraith ' +
    'for 3 and shoves each away — toward deep water.';
  api.render();
}

export function applyShot(name, api) {
  if (name === 'cover') coverShot(api);
  else if (name === 'draft') draftShot(api);
  else if (name === 'boss') bossShot(api);
  else if (name === 'surge') surgeShot(api);
}

export async function runAutotest(api) {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const checks = [];
  const check = (name, ok) => checks.push(name + ':' + (ok ? 'ok' : 'FAIL'));
  try {
    check('six-heroes', api.state.units.filter((u) => u.side === 'hero').length === 6);
    check('feature-strip', document.getElementById('feature-strip').textContent.includes('12 ABILITIES'));
    // Select the scout by clicking its tile, then move on a blue tile.
    const scout = api.unit('scout');
    document.querySelector('[data-action="tile"][data-x="' + scout.x + '"][data-y="' + scout.y + '"]').click();
    check('select', api.state.selectedId === scout.id);
    const moveTile = document.querySelector('.tile.move-tile');
    check('move-tiles', Boolean(moveTile));
    moveTile.click();
    check('moved', scout.moved === true);
    document.querySelector('[data-action="undo"]').click();
    check('undo', scout.moved === false);
    // Arm an ability and cancel with Escape.
    document.querySelector('[data-action="ability"]').click();
    check('ability-armed', api.state.pending !== null);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    check('escape-cancels', api.state.pending === null);
    // End the turn and wait for the enemy phase to hand back.
    document.querySelector('[data-action="end-turn"]').click();
    check('enemy-phase', api.state.phase === 'enemy');
    for (let i = 0; i < 60 && api.state.phase === 'enemy'; i++) await wait(500);
    check('round-2', api.state.phase === 'hero' && api.state.round === 2);
    // Help overlay opens and closes; puzzle mode loads one-round lethals.
    document.querySelector('[data-action="help"]').click();
    check('help', Boolean(document.querySelector('.help-card')));
    document.querySelector('[data-action="close-overlay"]').click();
    document.querySelector('[data-action="mode"][data-id="puzzle"]').click();
    check('puzzle-mode', api.state.mode === 'puzzle' && api.state.mission.objective === 'puzzle');
    document.querySelector('[data-action="mode"][data-id="campaign"]').click();
    check('campaign-mode', api.state.mode === 'campaign' && api.state.queue.length === 6);
  } catch (err) {
    checks.push('exception:' + err.message);
  }
  const passed = checks.every((entry) => entry.endsWith(':ok'));
  document.title = 'AUTOTEST ' + (passed ? 'PASS' : 'FAIL') + ' ' + checks.join(' ');
  console.log(document.title);
}
