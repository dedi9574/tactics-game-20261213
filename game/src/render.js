// Bannerfall Tactics — all drawing: battlefield, unit silhouettes, panels.
import { COLS, ROWS, TILE, OX, OY, MAP, CLASSES } from './board.js';
import { key } from './rules.js';

export const px = x => OX + x * TILE, py = y => OY + y * TILE;
const INK = '#2b1d12', PARCH = '#e8d9b0', GOLD = '#d9a441';

function tileBase(ctx, x, y) {
  const t = MAP[y][x], X = px(x), Y = py(y);
  const shades = { '.': (x + y) % 2 ? '#7d9b52' : '#86a65a', 'F': '#5d7f42', 'H': '#a08b57',
                   'W': '#3d6e8f', 'T': '#9a8a72' };
  ctx.fillStyle = shades[t]; ctx.fillRect(X, Y, TILE, TILE);
  ctx.strokeStyle = 'rgba(43,29,18,.25)'; ctx.strokeRect(X + .5, Y + .5, TILE - 1, TILE - 1);
  ctx.save(); ctx.translate(X, Y);
  if (x === 6 && (y === 3 || y === 4)) { // the ford: plank bridge over the river
    ctx.fillStyle = '#3d6e8f'; ctx.fillRect(0, 0, TILE, TILE);
    ctx.fillStyle = '#8a6a42';
    for (let i = 0; i < 5; i++) ctx.fillRect(2, 6 + i * 14, TILE - 4, 10);
    ctx.fillStyle = '#6b4f2e'; ctx.fillRect(0, 0, 6, TILE); ctx.fillRect(TILE - 6, 0, 6, TILE);
  }
  if (t === 'F') for (const [tx, ty, s] of [[18, 44, 1], [44, 30, 1.25], [30, 56, .8]]) {
    ctx.fillStyle = '#4a341f'; ctx.fillRect(tx - 2, ty, 5, 12);
    ctx.fillStyle = '#2f5d33';
    ctx.beginPath(); ctx.moveTo(tx, ty - 26 * s); ctx.lineTo(tx - 13 * s, ty + 2); ctx.lineTo(tx + 13 * s, ty + 2); ctx.fill();
    ctx.fillStyle = '#3a7040';
    ctx.beginPath(); ctx.moveTo(tx, ty - 34 * s); ctx.lineTo(tx - 9 * s, ty - 12 * s); ctx.lineTo(tx + 9 * s, ty - 12 * s); ctx.fill();
  }
  if (t === 'H') {
    ctx.fillStyle = '#8a7444';
    ctx.beginPath(); ctx.moveTo(8, 58); ctx.lineTo(36, 18); ctx.lineTo(64, 58); ctx.fill();
    ctx.fillStyle = '#c9b483';
    ctx.beginPath(); ctx.moveTo(36, 18); ctx.lineTo(46, 34); ctx.lineTo(36, 40); ctx.lineTo(27, 33); ctx.fill();
  }
  if (t === 'W') {
    ctx.strokeStyle = 'rgba(220,240,255,.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const wy of [20, 38, 56]) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) ctx.lineTo(8 + i * 14, wy + (i % 2 ? -4 : 4));
      ctx.stroke();
    }
  }
  if (t === 'T') {
    ctx.fillStyle = '#7c6c55'; ctx.fillRect(14, 26, 44, 34);
    ctx.fillStyle = '#66573f';
    for (const bx of [14, 28, 42]) ctx.fillRect(bx, 16, 10, 12);
    ctx.fillStyle = '#3d2f1e'; ctx.fillRect(30, 40, 12, 20);
    ctx.fillStyle = '#b03a2e'; ctx.beginPath(); ctx.moveTo(36, 16); ctx.lineTo(36, 4); ctx.lineTo(50, 8); ctx.lineTo(36, 12); ctx.fill();
  }
  ctx.restore();
}

// Distinct silhouettes per class, drawn around (cx, cy) at scale s.
export function drawUnitFigure(ctx, u, cx, cy, s = 1) {
  const robe = u.side === 'player' ? '#2e5f8a' : '#8a2e2e';
  const trim = u.side === 'player' ? '#bcd8f0' : '#f0c0b0';
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath(); ctx.ellipse(0, 24, 17, 6, 0, 0, 7); ctx.fill();
  // body
  ctx.fillStyle = robe;
  ctx.beginPath(); ctx.moveTo(-13, 24); ctx.lineTo(-9, -6); ctx.lineTo(9, -6); ctx.lineTo(13, 24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = trim; ctx.fillRect(-9, 6, 18, 4);
  // head
  ctx.fillStyle = '#e8b98a'; ctx.beginPath(); ctx.arc(0, -14, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  if (u.cls === 'knight') {
    ctx.fillStyle = '#c7ccd4'; ctx.beginPath(); ctx.arc(0, -15, 9, Math.PI, 0); ctx.fill();
    ctx.fillRect(-9, -16, 18, 4);
    ctx.fillStyle = u.side === 'player' ? '#d9a441' : '#5a3a8a';
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(14, -22, 15, -12); ctx.quadraticCurveTo(7, -16, 0, -17); ctx.fill();
    ctx.fillStyle = '#aeb6c2'; // shield
    ctx.beginPath(); ctx.moveTo(-20, -4); ctx.lineTo(-8, -4); ctx.lineTo(-8, 12); ctx.lineTo(-14, 20); ctx.lineTo(-20, 12); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.stroke();
    ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 4; // sword
    ctx.beginPath(); ctx.moveTo(13, 8); ctx.lineTo(24, -14); ctx.stroke();
  } else if (u.cls === 'archer') {
    ctx.fillStyle = '#4a6b35'; ctx.beginPath(); ctx.arc(0, -15, 9, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-9, -15); ctx.lineTo(11, -15); ctx.lineTo(0, -26); ctx.fill();
    ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 3.4; // bow
    ctx.beginPath(); ctx.arc(14, 0, 17, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#eee'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(19.5, -16); ctx.lineTo(19.5, 16); ctx.stroke();
  } else if (u.cls === 'mage' || u.cls === 'hexer') {
    ctx.fillStyle = u.cls === 'mage' ? '#3a4a8a' : '#4a2e5f';
    ctx.beginPath(); ctx.moveTo(-13, -16); ctx.lineTo(13, -16); ctx.lineTo(2, -38); ctx.fill();
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(2, -38, 3.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 3.4; // staff
    ctx.beginPath(); ctx.moveTo(16, 22); ctx.lineTo(19, -22); ctx.stroke();
    ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(19, -26, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(19, -26, 2.8, 0, 7); ctx.fill();
  } else if (u.cls === 'cleric') {
    ctx.fillStyle = '#e8e2d0'; ctx.beginPath(); ctx.arc(0, -15, 9.5, Math.PI, 0); ctx.fill();
    ctx.fillRect(-10, -16, 4, 16); ctx.fillRect(6, -16, 4, 16);
    ctx.strokeStyle = '#c7ccd4'; ctx.lineWidth = 3.6; // mace
    ctx.beginPath(); ctx.moveTo(13, 10); ctx.lineTo(20, -8); ctx.stroke();
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(21, -12, 5.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-2.4, -4, 4.8, 14); ctx.fillRect(-6, 0, 12, 4.4);
  } else if (u.cls === 'scout') {
    ctx.fillStyle = '#35503a'; ctx.beginPath(); ctx.arc(0, -14, 9.5, Math.PI * .95, Math.PI * 2.05); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-9, -14); ctx.lineTo(-13, 4); ctx.lineTo(-5, -2); ctx.fill();
    ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 3.4; // twin daggers
    ctx.beginPath(); ctx.moveTo(-13, 10); ctx.lineTo(-22, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(13, 10); ctx.lineTo(22, -2); ctx.stroke();
  } else if (u.cls === 'brute') {
    ctx.fillStyle = '#5f4a33'; ctx.beginPath(); ctx.arc(0, -14, 9, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#d8cdb4'; ctx.lineWidth = 3.6; // horns
    ctx.beginPath(); ctx.moveTo(-8, -18); ctx.quadraticCurveTo(-17, -20, -18, -28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -18); ctx.quadraticCurveTo(17, -20, 18, -28); ctx.stroke();
    ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 4; // axe haft
    ctx.beginPath(); ctx.moveTo(14, 16); ctx.lineTo(22, -16); ctx.stroke();
    ctx.fillStyle = '#aeb6c2';
    ctx.beginPath(); ctx.moveTo(22, -18); ctx.quadraticCurveTo(36, -12, 33, 2); ctx.quadraticCurveTo(27, -4, 21, -4); ctx.fill();
  }
  ctx.restore();
}

function hpBar(ctx, u, X, Y) {
  const w = 52, frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = 'rgba(20,14,8,.75)'; ctx.fillRect(X - w / 2 - 1, Y - 1, w + 2, 9);
  ctx.fillStyle = frac > .5 ? '#5fae4e' : frac > .25 ? '#d9a441' : '#c0392b';
  ctx.fillRect(X - w / 2, Y, w * frac, 7);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(u.hp + '', X, Y + 7);
}

export function drawScene(ctx, st) {
  ctx.fillStyle = '#1d150e'; ctx.fillRect(0, 0, 1280, 720);
  // title bar
  ctx.fillStyle = PARCH; ctx.font = 'bold 30px Georgia'; ctx.textAlign = 'left';
  ctx.fillText('⚑ Bannerfall Tactics', 24, 42);
  ctx.font = '16px Georgia'; ctx.fillStyle = '#cbb98d';
  ctx.fillText(`Round ${st.round} · ${st.banner}`, 24, 66);
  const foes = st.units.filter(u => u.alive && u.side === 'enemy').length;
  const mine = st.units.filter(u => u.alive && u.side === 'player').length;
  ctx.textAlign = 'right'; ctx.font = 'bold 17px Georgia';
  ctx.fillStyle = '#9fc6e8'; ctx.fillText(`Your banner: ${mine}`, 806, 40);
  ctx.fillStyle = '#e8a09a'; ctx.fillText(`Ashen host: ${foes}`, 806, 64);

  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) tileBase(ctx, x, y);
  // overlays
  const overlay = (set, fill, stroke) => {
    if (!set) return;
    for (const k of set) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillStyle = fill; ctx.fillRect(px(x) + 2, py(y) + 2, TILE - 4, TILE - 4);
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.strokeRect(px(x) + 3, py(y) + 3, TILE - 6, TILE - 6); }
    }
  };
  overlay(st.danger, 'rgba(192,57,43,.20)');
  overlay(st.moveTiles, 'rgba(70,140,220,.42)', 'rgba(190,225,255,.9)');
  overlay(st.attackTiles, 'rgba(220,60,40,.45)', 'rgba(255,190,170,.95)');
  overlay(st.abilityTiles, 'rgba(240,170,40,.5)', 'rgba(255,230,160,.95)');
  if (st.hover) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
    ctx.strokeRect(px(st.hover.x) + 2, py(st.hover.y) + 2, TILE - 4, TILE - 4);
  }
  // path preview
  if (st.pathPreview && st.pathPreview.length) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.setLineDash([2, 7]); ctx.lineCap = 'round';
    ctx.beginPath();
    const cur = st.current;
    ctx.moveTo(px(cur.x) + 36, py(cur.y) + 40);
    for (const p of st.pathPreview) ctx.lineTo(px(p.x) + 36, py(p.y) + 40);
    ctx.stroke(); ctx.setLineDash([]);
  }
  // units
  for (const u of st.units.filter(u => u.alive)) {
    const cx = px(u.x) + 36, cy = py(u.y) + 38;
    const isCur = st.current && u.id === st.current.id;
    ctx.strokeStyle = u.side === 'player' ? '#7db8e8' : '#e87d6e';
    ctx.lineWidth = isCur ? 4 : 2.4;
    ctx.beginPath(); ctx.ellipse(cx, cy + 25, 21, 8, 0, 0, 7); ctx.stroke();
    if (isCur) {
      ctx.fillStyle = GOLD; ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('▼', cx, py(u.y) + 13 + Math.sin(st.time / 240) * 3);
    }
    drawUnitFigure(ctx, u, cx, cy, 0.92);
    hpBar(ctx, u, cx, py(u.y) + 60);
    if (u.stunned) { ctx.font = '15px Georgia'; ctx.fillText('💫', cx + 22, py(u.y) + 18); }
  }
  // floating combat text
  for (const f of st.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1100);
    ctx.fillStyle = f.color; ctx.font = 'bold 22px Georgia'; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 3;
    const X = px(f.x) + 36, Y = py(f.y) + 16 - f.age / 28;
    ctx.strokeText(f.text, X, Y); ctx.fillText(f.text, X, Y);
    ctx.globalAlpha = 1;
  }
  drawPanel(ctx, st);
  if (st.over) {
    ctx.fillStyle = 'rgba(16,10,6,.72)'; ctx.fillRect(0, 0, 830, 720);
    ctx.fillStyle = st.over === 'win' ? GOLD : '#e87d6e';
    ctx.font = 'bold 58px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(st.over === 'win' ? '⚑ VICTORY' : 'THE BANNER FALLS', 415, 320);
    ctx.fillStyle = PARCH; ctx.font = '21px Georgia';
    ctx.fillText(st.over === 'win'
      ? `The Ashen host is broken in ${st.round} rounds. The ford is yours.`
      : 'Your company is scattered. The river keeps its secret.', 415, 362);
    ctx.font = '18px Georgia'; ctx.fillText('Press R or click New Battle to play again', 415, 404);
  }
}

function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = '#2a1f14'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#6b5433'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  if (title) {
    ctx.fillStyle = GOLD; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'left';
    ctx.fillText(title, x + 12, y + 22);
  }
}

function drawPanel(ctx, st) {
  const X = 830, W = 426;
  // turn order
  panelBox(ctx, X, 16, W, 92, 'TURN ORDER');
  st.order.slice(0, 11).forEach((u, i) => {
    const cx = X + 30 + i * 37, cy = 66;
    ctx.globalAlpha = u.alive ? (i < st.orderIdx ? .35 : 1) : .15;
    if (i === st.orderIdx) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy - 4, 19, 0, 7); ctx.stroke();
    }
    drawUnitFigure(ctx, u, cx, cy - 2, 0.52);
    ctx.globalAlpha = 1;
  });
  // current / inspected unit card
  const u = st.inspect || st.current;
  panelBox(ctx, X, 118, W, 196, u ? `${u.name} — ${CLASSES[u.cls].label}` : '—');
  if (u) {
    drawUnitFigure(ctx, u, X + 52, 196, 1.25);
    ctx.fillStyle = PARCH; ctx.font = '16px Georgia'; ctx.textAlign = 'left';
    const range = u.rMin === u.rMax ? `${u.rMax}` : `${u.rMin}-${u.rMax}`;
    const lines = [
      `HP ${u.hp}/${u.maxHp}    ATK ${u.atk}    DEF ${u.def}`,
      `Move ${u.move}    Range ${range}    Speed ${u.spd}`,
      `Standing: ${st.terrainName(u)}`,
      u.stunned ? '💫 Stunned — will skip its activation' : '',
    ];
    lines.forEach((l, i) => ctx.fillText(l, X + 104, 162 + i * 24));
    ctx.fillStyle = '#cbb98d'; ctx.font = 'italic 14.5px Georgia';
    wrap(ctx, `★ ${CLASSES[u.cls].ability}: ${CLASSES[u.cls].abilityText}`, X + 14, 272, W - 28, 19);
  }
  // forecast / hint
  panelBox(ctx, X, 324, W, 108, st.forecast ? 'STRIKE FORECAST' : 'ORDERS');
  ctx.fillStyle = PARCH; ctx.font = '16px Georgia'; ctx.textAlign = 'left';
  if (st.forecast) {
    const f = st.forecast;
    ctx.fillText(`${f.attacker.name} → ${f.defender.name}:  ${f.dmg} dmg · ${f.hit}% to hit${f.kills ? ' · LETHAL ☠' : ''}`, X + 14, 362);
    ctx.fillStyle = '#e8a09a';
    ctx.fillText(f.counter ? `Counter: ${f.counter.dmg} dmg · ${f.counter.hit}% to hit` : 'No counterattack possible', X + 14, 388);
    ctx.fillStyle = '#cbb98d'; ctx.font = 'italic 14px Georgia';
    ctx.fillText(f.note || 'Click the target again to strike.', X + 14, 414);
  } else {
    wrap(ctx, st.hint, X + 14, 362, W - 28, 21);
  }
  // buttons
  st.buttons = [];
  const btn = (label, y, enabled, action) => {
    ctx.fillStyle = enabled ? '#4a3820' : '#33271a';
    ctx.fillRect(X, y, W, 44);
    ctx.strokeStyle = enabled ? GOLD : '#55432c'; ctx.lineWidth = 2; ctx.strokeRect(X, y, W, 44);
    ctx.fillStyle = enabled ? PARCH : '#8a7a5c';
    ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(label, X + W / 2, y + 28);
    if (enabled) st.buttons.push({ x: X, y, w: W, h: 44, action });
  };
  const cur = st.current;
  const canAct = cur && cur.side === 'player' && !st.busy && !st.over;
  btn(cur && cur.side === 'player' ? `★ ${CLASSES[cur.cls].ability}${cur.cooldown ? ` (ready in ${cur.cooldown})` : ''}` : '★ Ability',
      442, !!(canAct && !cur.cooldown), 'ability');
  btn('Wait / End Activation  (Space)', 494, !!canAct, 'wait');
  btn(st.showDanger ? 'Hide Enemy Danger Zone  (D)' : 'Show Enemy Danger Zone  (D)', 546, true, 'danger');
  btn('New Battle  (R)', 598, true, 'restart');
  // battle log
  panelBox(ctx, X, 652, W, 56, null);
  ctx.fillStyle = '#cbb98d'; ctx.font = '13.5px Georgia'; ctx.textAlign = 'left';
  st.log.slice(-2).forEach((l, i) => ctx.fillText(l.slice(0, 62), X + 12, 676 + i * 19));
}

function wrap(ctx, text, x, y, maxW, lh) {
  const words = String(text).split(' ');
  let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + ' ' + w).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh; line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}
