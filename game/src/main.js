// Bannerfall Tactics — battle flow, input, abilities, enemy activations.
import { COLS, ROWS, TILE, OX, OY, CLASSES, createBattle, makeRng, terrainAt, tileAt } from './board.js';
import { reachableTiles, attackTargets, forecast, key, unitAt, dist, threatTiles, damageOf, hitChance } from './rules.js';
import { planEnemyTurn } from './ai.js';
import { drawScene } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const rng = makeRng(parseInt(params.get('seed') || '7', 10));
const wait = ms => new Promise(r => setTimeout(r, ms));

const st = {
  units: [], order: [], orderIdx: 0, round: 1, current: null, inspect: null,
  moveTiles: null, attackTiles: null, abilityTiles: null, danger: null, showDanger: false,
  hover: null, pathPreview: null, forecast: null, floaters: [], log: [], buttons: [],
  banner: '', hint: '', busy: false, over: null, time: 0,
  moved: false, bonusMove: 0, abilityMode: false, pendingTarget: null,
  terrainName: u => terrainAt(u.x, u.y).name + (terrainAt(u.x, u.y).def ? ` (+${terrainAt(u.x, u.y).def} DEF)` : ''),
};
const log = s => { st.log.push(s); if (st.log.length > 30) st.log.shift(); };
const floater = (x, y, text, color = '#ffd98a') => st.floaters.push({ x, y, text, color, age: 0 });

// Tiny WebAudio blips; created on first user gesture.
let audio = null;
function beep(freq, dur = .09, type = 'triangle', gain = .05) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* silent */ }
}

function newBattle() {
  st.units = createBattle(); st.round = 1; st.over = null; st.log = [];
  st.floaters = []; st.showDanger = false; st.danger = null;
  log('Two banners meet at the river ford.');
  log('Rout the Ashen host — lose no one if you can.');
  startRound();
}
function startRound() {
  st.order = st.units.filter(u => u.alive).sort((a, b) => b.spd - a.spd || a.id - b.id);
  st.orderIdx = -1;
  nextActivation();
}
async function nextActivation() {
  clearSelection();
  st.orderIdx++;
  while (st.orderIdx < st.order.length && !st.order[st.orderIdx].alive) st.orderIdx++;
  if (checkOver()) return;
  if (st.orderIdx >= st.order.length) { st.round++; log(`— Round ${st.round} —`); startRound(); return; }
  const u = st.order[st.orderIdx];
  st.current = u; st.inspect = u; st.moved = false; st.bonusMove = 0; st.abilityMode = false;
  if (u.cooldown > 0) u.cooldown--;
  if (tileAt(u.x, u.y) === 'T' && u.hp < u.maxHp) {
    u.hp = Math.min(u.maxHp, u.hp + 3); floater(u.x, u.y, '+3 fort', '#8ae08a');
  }
  if (u.stunned) {
    u.stunned = false; log(`${u.name} is stunned and loses the activation!`);
    floater(u.x, u.y, 'STUNNED', '#e8a0e8'); await wait(650); nextActivation(); return;
  }
  if (u.side === 'enemy') {
    st.banner = `${u.name} (${CLASSES[u.cls].label}) moves…`;
    st.hint = 'The Ashen host acts. Watch the red ring.';
    st.busy = true; await wait(620);
    await enemyAct(u);
    st.busy = false;
    if (!checkOver()) nextActivation();
  } else {
    st.banner = `${u.name}'s activation`;
    st.hint = `${u.name} the ${CLASSES[u.cls].label}: click a blue tile to move, a red foe to strike, ★ for ${CLASSES[u.cls].ability}, or Wait.`;
    refreshOverlays();
  }
}
function clearSelection() {
  st.moveTiles = st.attackTiles = st.abilityTiles = null;
  st.forecast = null; st.pathPreview = null; st.pendingTarget = null; st.abilityMode = false;
}
function refreshOverlays() {
  const u = st.current;
  st.moveTiles = st.attackTiles = st.abilityTiles = null;
  if (!u || u.side !== 'player' || st.busy || st.over) return;
  if (st.abilityMode) {
    st.abilityTiles = new Set();
    const R = u.cls === 'knight' || u.cls === 'brute' ? 1 : u.cls === 'archer' ? 3 : 2;
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
      const d = Math.abs(x - u.x) + Math.abs(y - u.y);
      if (d >= (u.cls === 'archer' ? 2 : 1) && d <= R) st.abilityTiles.add(key(x, y));
    }
    return;
  }
  if (!st.moved) st.moveTiles = new Set(reachableTiles(u, st.units, st.bonusMove).keys());
  st.attackTiles = new Set(attackTargets(u, st.units).map(t => key(t.x, t.y)));
  if (st.showDanger) {
    st.danger = new Set();
    for (const e of st.units.filter(e => e.alive && e.side === 'enemy'))
      for (const k of threatTiles(e, st.units)) st.danger.add(k);
  } else st.danger = null;
}
function checkOver() {
  const mine = st.units.some(u => u.alive && u.side === 'player');
  const foes = st.units.some(u => u.alive && u.side === 'enemy');
  if (!foes) { st.over = 'win'; st.banner = 'Victory!'; log('The Ashen host is routed!'); beep(660, .3); }
  if (!mine) { st.over = 'lose'; st.banner = 'Defeat'; log('Your banner has fallen.'); beep(160, .4, 'sawtooth'); }
  return !!st.over;
}

async function animateMove(u, path) {
  for (const step of path) { u.x = step.x; u.y = step.y; beep(220 + rng() * 60, .04, 'sine', .02); await wait(120); }
}
async function strike(attacker, defender, opts = {}) {
  const f = forecast(attacker, defender, opts.bonus || 0, opts.ignoreTerrain);
  log(`${attacker.name} strikes ${defender.name} — ${f.hit}% to hit.`);
  await wait(280);
  if (rng() * 100 < f.hit) {
    defender.hp -= f.dmg; floater(defender.x, defender.y, `-${f.dmg}`, '#ff8a7a'); beep(140, .12, 'square', .05);
    log(`Hit for ${f.dmg}. ${defender.name} at ${Math.max(0, defender.hp)} HP.`);
    if (opts.stun && defender.hp > 0) { defender.stunned = true; log(`${defender.name} is stunned!`); }
  } else {
    floater(defender.x, defender.y, 'MISS', '#d8d8d8'); beep(520, .08, 'sine', .03);
    log(`Miss — ${defender.name} slips aside${tileAt(defender.x, defender.y) === 'F' ? ' in the forest cover' : ''}.`);
  }
  await wait(420);
  if (defender.hp <= 0) { kill(defender); return; }
  if (!opts.noCounter && f.counter && attacker.alive) {
    log(`${defender.name} counters!`);
    await wait(300);
    if (rng() * 100 < f.counter.hit) {
      attacker.hp -= f.counter.dmg; floater(attacker.x, attacker.y, `-${f.counter.dmg}`, '#ff8a7a');
      log(`Counter hits for ${f.counter.dmg}.`);
      if (attacker.hp <= 0) kill(attacker);
    } else { floater(attacker.x, attacker.y, 'MISS', '#d8d8d8'); log('The counter misses.'); }
    await wait(380);
  }
}
function kill(u) {
  u.alive = false; u.hp = 0; floater(u.x, u.y, '☠ FALLEN', '#ffffff');
  log(`${u.name} the ${CLASSES[u.cls].label} has fallen!`); beep(90, .35, 'sawtooth', .06);
}
async function nova(caster, tx, ty) {
  log(`${caster.name} calls an Ember Nova on (${tx + 1},${ty + 1})!`);
  beep(90, .4, 'sawtooth', .07);
  for (const u of st.units.filter(u => u.alive && u.side !== caster.side)) {
    const d = Math.abs(u.x - tx) + Math.abs(u.y - ty);
    if (d === 0 || d === 1) {
      const dmg = d === 0 ? damageOf(caster, u, 2) : Math.ceil(damageOf(caster, u, 2) / 2);
      u.hp -= dmg; floater(u.x, u.y, `-${dmg} 🔥`, '#ffb03a');
      log(`${u.name} burns for ${dmg}.`);
      if (u.hp <= 0) kill(u);
    }
  }
  floater(tx, ty, '🔥 NOVA 🔥', '#ffb03a');
  await wait(650);
}
async function enemyAct(u) {
  const plan = planEnemyTurn(u, st.units);
  if (!plan) return;
  if (plan.moveTo && (plan.moveTo.x !== u.x || plan.moveTo.y !== u.y)) await animateMove(u, plan.moveTo.path);
  if (plan.heal && plan.heal.alive) {
    const amt = Math.min(12, plan.heal.maxHp - plan.heal.hp);
    plan.heal.hp += amt; floater(plan.heal.x, plan.heal.y, `+${amt} mend`, '#8ae08a');
    log(`${u.name} mends ${plan.heal.name} for ${amt}.`); beep(740, .15);
    await wait(500);
  } else if (plan.target && plan.target.alive) {
    if ((u.cls === 'hexer') && !u.cooldown && rng() < .6) { u.cooldown = 3; await nova(u, plan.target.x, plan.target.y); }
    else await strike(u, plan.target);
  } else log(`${u.name} advances and holds.`);
}

async function playerAbilityAt(tx, ty) {
  const u = st.current, target = unitAt(st.units, tx, ty);
  st.busy = true; clearSelection();
  if (u.cls === 'scout') { /* handled by button */ }
  else if (u.cls === 'cleric') {
    if (!target || target.side !== 'player') { st.busy = false; st.abilityMode = true; refreshOverlays(); return; }
    const amt = Math.min(12, target.maxHp - target.hp);
    target.hp += amt; floater(target.x, target.y, `+${amt} mend`, '#8ae08a');
    log(`${u.name} mends ${target.name} for ${amt}.`); beep(740, .18); await wait(550);
  } else if (u.cls === 'mage') {
    await nova(u, tx, ty);
  } else if (target && target.side === 'enemy') {
    if (u.cls === 'knight') await strike(u, target, { bonus: 2, stun: true });
    else if (u.cls === 'archer') await strike(u, target, { bonus: 3, ignoreTerrain: true, noCounter: true });
  } else { st.busy = false; st.abilityMode = true; refreshOverlays(); return; }
  u.cooldown = 3; st.busy = false;
  if (!checkOver()) nextActivation();
}

canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * 1280 / r.width, my = (e.clientY - r.top) * 720 / r.height;
  const tx = Math.floor((mx - OX) / TILE), ty = Math.floor((my - OY) / TILE);
  st.hover = (tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS) ? { x: tx, y: ty } : null;
  st.pathPreview = null; st.forecast = null;
  const u = st.current;
  if (!st.hover || !u || u.side !== 'player' || st.busy || st.over) return;
  const occ = unitAt(st.units, tx, ty);
  if (occ) st.inspect = occ;
  if (!st.moved && !st.abilityMode && st.moveTiles && st.moveTiles.has(key(tx, ty))) {
    st.pathPreview = reachableTiles(u, st.units, st.bonusMove).get(key(tx, ty))?.path || null;
  }
  if (occ && occ.side === 'enemy') {
    if (st.abilityMode && st.abilityTiles?.has(key(tx, ty)) && u.cls !== 'mage') {
      const bonus = u.cls === 'knight' ? 2 : 3;
      st.forecast = { attacker: u, defender: occ, ...forecast(u, occ, bonus, u.cls === 'archer'),
                      note: `${CLASSES[u.cls].ability}! Click to unleash.` };
    } else if (!st.abilityMode && st.attackTiles?.has(key(tx, ty))) {
      st.forecast = { attacker: u, defender: occ, ...forecast(u, occ) };
    }
  }
});
canvas.addEventListener('click', async e => {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * 1280 / r.width, my = (e.clientY - r.top) * 720 / r.height;
  for (const b of st.buttons) {
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) { doButton(b.action); return; }
  }
  const tx = Math.floor((mx - OX) / TILE), ty = Math.floor((my - OY) / TILE);
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return;
  const u = st.current, occ = unitAt(st.units, tx, ty);
  if (occ) st.inspect = occ;
  if (!u || u.side !== 'player' || st.busy || st.over) return;
  if (st.abilityMode) {
    if (st.abilityTiles?.has(key(tx, ty))) playerAbilityAt(tx, ty);
    else { st.abilityMode = false; refreshOverlays(); }
    return;
  }
  if (occ && occ.side === 'enemy' && st.attackTiles?.has(key(tx, ty))) {
    st.busy = true; clearSelection();
    await strike(u, occ);
    st.busy = false;
    if (!checkOver()) nextActivation();
    return;
  }
  if (!st.moved && st.moveTiles?.has(key(tx, ty)) && !(tx === u.x && ty === u.y)) {
    const node = reachableTiles(u, st.units, st.bonusMove).get(key(tx, ty));
    st.busy = true; clearSelection();
    await animateMove(u, node.path);
    st.moved = true; st.busy = false;
    st.hint = `${u.name} moved. Strike a red foe, use ★ ${CLASSES[u.cls].ability}, or Wait.`;
    refreshOverlays();
  }
});
function doButton(action) {
  const u = st.current;
  if (action === 'restart') { newBattle(); return; }
  if (action === 'danger') { st.showDanger = !st.showDanger; refreshOverlays(); return; }
  if (!u || u.side !== 'player' || st.busy || st.over) return;
  if (action === 'wait') { log(`${u.name} waits.`); nextActivation(); }
  if (action === 'ability' && !u.cooldown) {
    if (u.cls === 'scout') {
      u.cooldown = 3; st.bonusMove += 3; st.moved = false;
      floater(u.x, u.y, 'SWIFT STEP +3', '#8ae0d8'); log(`${u.name} darts ahead — +3 movement!`);
      beep(880, .12); refreshOverlays();
    } else {
      st.abilityMode = !st.abilityMode;
      st.hint = st.abilityMode
        ? `${CLASSES[u.cls].ability}: ${CLASSES[u.cls].abilityText} Click a gold tile.`
        : `${u.name}'s activation.`;
      refreshOverlays();
    }
  }
}
window.addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); doButton('wait'); }
  else if (e.key === 'd' || e.key === 'D') doButton('danger');
  else if (e.key === 'r' || e.key === 'R') doButton('restart');
  else if (e.key === 'a' || e.key === 'A') doButton('ability');
});

// Staged scenes for the entry screenshots (?shot=start|battle|nova|victory).
function stageShot(name) {
  const byName = n => st.units.find(u => u.name === n);
  if (name === 'start') {
    // Wren the scout opens: full move range on show.
    return;
  }
  if (name === 'battle' || name === 'nova' || name === 'victory') {
    const put = (n, x, y, hp) => { const u = byName(n); u.x = x; u.y = y; if (hp) u.hp = hp; };
    put('Wren', 4, 4, 16); put('Sella', 3, 2, 20); put('Mira', 3, 5, 19);
    put('Odo', 5, 5, 18); put('Bram', 5, 3, 24);
    put('Skarr', 7, 4, 13); put('Vexa', 8, 2, 20); put('Morvain', 7, 5, 17);
    put('Durgan', 6, 3, 21); put('Ghorza', 6, 4, 26); put('Sister Ash', 8, 5, 22);
    st.round = 3; st.log = ['Bram holds the ford against Durgan and Ghorza.',
                            'Sella sights Vexa across the river.'];
    // Hand the activation to Odo the mage, mid-battle.
    st.order = st.units.filter(u => u.alive).sort((a, b) => b.spd - a.spd || a.id - b.id);
    st.orderIdx = st.order.findIndex(u => u.name === 'Odo');
    st.current = byName('Odo'); st.inspect = st.current; st.moved = false;
    st.banner = "Odo's activation";
    if (name === 'battle') {
      st.hint = 'Odo the Mage: click a blue tile to move, a red foe to strike, ★ for Ember Nova, or Wait.';
      refreshOverlays();
      const foe = byName('Morvain');
      st.forecast = { attacker: st.current, defender: foe, ...forecast(st.current, foe) };
      st.inspect = foe;
    } else if (name === 'nova') {
      st.abilityMode = true; refreshOverlays();
      st.hint = 'Ember Nova: blast a tile within 2 — full damage to it, half to its neighbours. Click a gold tile.';
      floater(6, 4, '-9 🔥', '#ffb03a'); floater(6, 3, '-5 🔥', '#ffb03a');
    } else {
      for (const u of st.units.filter(u => u.side === 'enemy')) { u.alive = false; u.hp = 0; }
      st.over = 'win'; st.banner = 'Victory!';
      st.log.push('The Ashen host is routed!');
    }
  }
}

newBattle();
const shot = params.get('shot');
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  st.time = now;
  const dt = now - last; last = now;
  for (const f of st.floaters) f.age += dt;
  st.floaters = st.floaters.filter(f => f.age < 1150);
  drawScene(ctx, st);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
