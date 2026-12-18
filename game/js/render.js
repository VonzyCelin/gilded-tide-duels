// render.js — all canvas painting: the sunken-court table, procedural card
// art for every suit, hero portraits, buttons, banners and combat effects.
// No images are loaded; every pixel is drawn, so the game works offline.
'use strict';
var GT = window.GT;
GT.W = 1280; GT.H = 720;
// Anchor points the engine uses for floating text / bursts.
GT.POS = { enemyHero: { x: 168, y: 56 }, playerHero: { x: 168, y: 594 } };

// Board geometry (v2 layout): rows are centred at x=660 between the hero
// plates (left) and the combat log (right), with clear air above/below so
// TARGET labels, the turn banner and the hand never cover a card.
GT.BOARD = { cx: 660, enemyY: 190, playerY: 386, w: 110, h: 132, gap: 14 };
GT.creaturePos = function (duel, side, creature) {
  const board = side.board;
  const i = Math.max(0, board.indexOf(creature));
  const w = GT.BOARD.w, gap = GT.BOARD.gap;
  const total = board.length * w + (board.length - 1) * gap;
  const x = GT.BOARD.cx - total / 2 + i * (w + gap) + w / 2;
  return { x, y: side === duel.enemy ? GT.BOARD.enemyY : GT.BOARD.playerY };
};

// ---- small drawing helpers -------------------------------------------------
GT.rr = function (ctx, x, y, w, h, r) {
  w = Math.max(0, w); h = Math.max(0, h);
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};
GT.text = function (ctx, str, x, y, size, color, align, weight, font) {
  ctx.font = (weight || 700) + ' ' + size + 'px ' + (font || 'Georgia, "Times New Roman", serif');
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color || '#fff';
  ctx.fillText(str, x, y);
};
GT.wrap = function (ctx, str, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(str).split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++; line = word;
      if (lines >= (maxLines || 4)) return lines;
    } else line = test;
  }
  if (line && lines < (maxLines || 4)) { ctx.fillText(line, x, y + lines * lineHeight); lines++; }
  return lines;
};
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
  r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
GT.shade = shade;

// ---- the table backdrop ------------------------------------------------------
// A drowned throne room: deep teal water, marble columns, god-rays, rising
// bubbles, a gilded compass rose inlaid in the table, drifting motes.
GT.drawBackdrop = function (ctx, t, variant) {
  const W = GT.W, H = GT.H;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0a2e44'); grad.addColorStop(0.45, '#0d4258');
  grad.addColorStop(0.75, '#08303f'); grad.addColorStop(1, '#051e2a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

  // distant arches / columns
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const x = 40 + i * 200;
    ctx.fillStyle = 'rgba(16,74,96,0.55)';
    ctx.fillRect(x, 60, 54, H - 60);
    ctx.fillStyle = 'rgba(120,200,230,0.10)';
    ctx.fillRect(x, 60, 8, H - 60);
    ctx.fillStyle = 'rgba(212,175,55,0.20)';
    ctx.fillRect(x - 6, 48, 66, 16); ctx.fillRect(x - 6, H - 70, 66, 14);
    ctx.beginPath(); ctx.arc(x + 127, 120, 92, Math.PI, 0); ctx.lineWidth = 16;
    ctx.strokeStyle = 'rgba(16,74,96,0.45)'; ctx.stroke();
  }
  // god rays
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = 180 + i * 240 + Math.sin(t * 0.0002 + i) * 26;
    const ray = ctx.createLinearGradient(x, 0, x + 130, H);
    ray.addColorStop(0, 'rgba(150,225,255,0.13)'); ray.addColorStop(1, 'rgba(150,225,255,0)');
    ctx.fillStyle = ray;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 74, 0); ctx.lineTo(x + 220, H); ctx.lineTo(x + 40, H); ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // the great table: an oval of dark marble with a gold rim
  ctx.save();
  ctx.beginPath(); ctx.ellipse(W / 2 - 40, H / 2 + 26, 560, 322, 0, 0, Math.PI * 2);
  const table = ctx.createRadialGradient(W / 2 - 40, H / 2, 80, W / 2 - 40, H / 2 + 26, 580);
  table.addColorStop(0, variant === 'title' ? '#14506b' : '#11455e');
  table.addColorStop(0.8, '#0a3145'); table.addColorStop(1, '#06222f');
  ctx.fillStyle = table; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(212,175,55,0.75)'; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(W / 2 - 40, H / 2 + 26, 532, 298, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(212,175,55,0.35)'; ctx.stroke();
  // compass rose inlay
  ctx.translate(W / 2 - 40, H / 2 + 26);
  ctx.strokeStyle = 'rgba(212,175,55,0.20)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + t * 0.00002;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
    ctx.lineTo(Math.cos(a) * (i % 2 ? 84 : 116), Math.sin(a) * (i % 2 ? 84 : 116));
    ctx.stroke();
    ctx.fillStyle = 'rgba(212,175,55,0.30)';
    ctx.beginPath(); ctx.arc(Math.cos(a) * 118, Math.sin(a) * 118, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // bubbles + motes
  ctx.save();
  for (let i = 0; i < 42; i++) {
    const seed = i * 137.5;
    const x = (seed * 7.3) % W + Math.sin(t * 0.001 + i) * 9;
    const y = H - ((t * 0.018 * (1 + (i % 5) * 0.22) + seed * 3.1) % (H + 30));
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 4), 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(180,235,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.restore();
  // vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 860);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
};

// ---- procedural card art ------------------------------------------------------
// Each suit paints a scene; a silhouette glyph (creature/spell/relic) is
// chosen by hashing the card id, so every card looks like itself.
function artScene(ctx, x, y, w, h, def) {
  const suit = GT.SUITS[def.suit];
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, shade(suit.deep, 46)); g.addColorStop(0.6, suit.deep); g.addColorStop(1, shade(suit.deep, -26));
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const hash = GT.hashSeed(def.id);
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  // halo moon / sun
  const hx = x + w * (0.3 + (hash % 40) / 100), hy = y + h * 0.34;
  const halo = ctx.createRadialGradient(hx, hy, 2, hx, hy, w * 0.55);
  halo.addColorStop(0, suit.pale); halo.addColorStop(0.35, suit.color + 'cc'); halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(hx, hy, w * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = suit.pale; ctx.beginPath(); ctx.arc(hx, hy, w * 0.13, 0, Math.PI * 2); ctx.fill();

  if (def.suit === 'ember') {           // flames
    for (let i = 0; i < 6; i++) {
      const fx = x + (i + 0.5) * w / 6, fh = h * (0.34 + ((hash >> i) % 30) / 90);
      ctx.fillStyle = i % 2 ? 'rgba(255,122,60,0.85)' : 'rgba(255,176,46,0.9)';
      ctx.beginPath(); ctx.moveTo(fx - w * 0.09, y + h);
      ctx.quadraticCurveTo(fx - w * 0.1, y + h - fh * 0.6, fx, y + h - fh);
      ctx.quadraticCurveTo(fx + w * 0.1, y + h - fh * 0.6, fx + w * 0.09, y + h);
      ctx.closePath(); ctx.fill();
    }
  } else if (def.suit === 'tide') {     // waves
    for (let r = 0; r < 4; r++) {
      ctx.strokeStyle = 'rgba(140,220,255,' + (0.75 - r * 0.15) + ')'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let px = 0; px <= w; px += 6) {
        const py = y + h * (0.52 + r * 0.13) + Math.sin(px / w * 9 + r * 1.7 + hash % 6) * h * 0.045;
        px === 0 ? ctx.moveTo(x + px, py) : ctx.lineTo(x + px, py);
      }
      ctx.stroke();
    }
  } else if (def.suit === 'thorn') {    // vines + leaves
    for (let i = 0; i < 5; i++) {
      const vx = x + (i + 0.5) * w / 5;
      ctx.strokeStyle = 'rgba(95,206,98,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(vx, y + h);
      ctx.quadraticCurveTo(vx + (i % 2 ? 14 : -14), y + h * 0.55, vx, y + h * (0.24 + (i % 3) * 0.1));
      ctx.stroke();
      ctx.fillStyle = 'rgba(140,240,140,0.9)';
      ctx.beginPath(); ctx.ellipse(vx + (i % 2 ? 9 : -9), y + h * 0.5, 8, 4, i, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff8fb5';
      ctx.beginPath(); ctx.arc(vx, y + h * (0.22 + (i % 3) * 0.1), 4.5, 0, Math.PI * 2); ctx.fill();
    }
  } else {                              // star / court: rays + sparkles
    ctx.strokeStyle = suit.color + 'aa'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + (hash % 10) / 20;
      ctx.beginPath(); ctx.moveTo(hx + Math.cos(a) * w * 0.17, hy + Math.sin(a) * w * 0.17);
      ctx.lineTo(hx + Math.cos(a) * w * 0.42, hy + Math.sin(a) * w * 0.42); ctx.stroke();
    }
    for (let i = 0; i < 14; i++) {
      const sx = x + ((hash >> (i % 16)) % 97) / 97 * w, sy = y + ((hash >> ((i + 5) % 16)) % 89) / 89 * h;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(sx, sy, 1.6, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Central motif: every card has its own hand-drawn vector figure in
  // art.js (phoenix, leviathan, wolf, golem, dancer, treant, sentinel…),
  // painted over this suit scene. Fallback keeps the card readable if
  // art.js ever fails to load.
  if (GT.paintCardMotif) GT.paintCardMotif(ctx, x, y, w, h, def);
  else GT.text(ctx, suit.icon, x + w / 2, y + h * 0.56, w * 0.4, '#ffffff');
  ctx.restore();
}

// ---- a full card ---------------------------------------------------------------
// card: instance (with live atk/hp) or bare def. opts: {selected, glow,
// playable, dim, faceDown, board (compact), mulliganMark, hover}
GT.paintCard = function (ctx, x, y, w, h, card, opts) {
  opts = opts || {};
  const def = card.def || card;
  const suit = GT.SUITS[def.suit];
  ctx.save();
  if (opts.hover) { ctx.translate(0, -10); }
  // shadow + glow
  ctx.shadowColor = opts.glow ? 'rgba(255,217,77,0.95)'
    : (opts.resonance ? suit.color : 'rgba(0,0,0,0.55)');
  ctx.shadowBlur = opts.glow ? 26 : (opts.resonance ? 20 : 10); ctx.shadowOffsetY = 5;
  GT.rr(ctx, x, y, w, h, 10);
  const frame = ctx.createLinearGradient(x, y, x, y + h);
  frame.addColorStop(0, shade(suit.deep, 58)); frame.addColorStop(0.5, suit.deep); frame.addColorStop(1, shade(suit.deep, -18));
  ctx.fillStyle = frame; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.selected ? 4 : 2.4;
  ctx.strokeStyle = opts.selected ? '#ffe97a'
    : (opts.resonance ? suit.color : (opts.playable ? '#7dff8a' : '#d4af37'));
  ctx.stroke();
  // Rarity frame: legendaries wear a double gold border with corner gems,
  // epics a violet border — rarity reads before the name does.
  if (!opts.faceDown && def.rarity === 'legendary') {
    GT.rr(ctx, x + 2.5, y + 2.5, w - 5, h - 5, 9);
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffb02e'; ctx.stroke();
    for (const [gx, gy] of [[x + 3, y + 3], [x + w - 3, y + 3], [x + 3, y + h - 3], [x + w - 3, y + h - 3]]) {
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffe08a'; ctx.fillRect(-4, -4, 8, 8);
      ctx.strokeStyle = '#8a6a10'; ctx.lineWidth = 1; ctx.strokeRect(-4, -4, 8, 8);
      ctx.restore();
    }
  } else if (!opts.faceDown && def.rarity === 'epic') {
    GT.rr(ctx, x + 2.5, y + 2.5, w - 5, h - 5, 9);
    ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(192,123,255,0.9)'; ctx.stroke();
  }
  if (opts.resonance) {
    // ♪ badge: playing this card triggers Resonance right now. Inset from
    // the corner so a neighbouring hand card cannot cover it.
    ctx.beginPath(); ctx.arc(x + w - 17, y + 20, 13, 0, Math.PI * 2);
    ctx.fillStyle = suit.color; ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = '#fff7dd'; ctx.stroke();
    GT.text(ctx, '♪', x + w - 17, y + 21, 17, '#10222e', 'center', 900, 'Arial, sans-serif');
  }
  GT.rr(ctx, x + 4, y + 4, w - 8, h - 8, 8);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,233,160,0.5)'; ctx.stroke();

  if (opts.faceDown) {
    artScene(ctx, x + 8, y + 8, w - 16, h - 16, { id: 'card-back', suit: 'court', type: 'relic' });
    GT.text(ctx, '♛', x + w / 2, y + h / 2, w * 0.44, '#ffd94d');
    if (w >= 72) GT.text(ctx, 'GILDED TIDE', x + w / 2, y + h - 16, w * 0.11, '#ffe9a0');
    ctx.restore(); return;
  }

  const compact = opts.board;
  // name banner
  const nameH = compact ? 21 : 25;
  ctx.fillStyle = 'rgba(3,16,26,0.82)';
  GT.rr(ctx, x + 6, y + 6, w - 12, nameH, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(212,175,55,0.65)'; ctx.lineWidth = 1; ctx.stroke();
  let nameSize = compact ? 12.5 : 14.5;
  ctx.font = '800 ' + nameSize + 'px Georgia, serif';
  while (ctx.measureText(def.name).width > w - (compact ? 30 : 40) && nameSize > 8) { nameSize -= 0.5; ctx.font = '800 ' + nameSize + 'px Georgia, serif'; }
  GT.text(ctx, def.name, x + w / 2 + (compact ? 5 : 7), y + 6 + nameH / 2 + 0.5, nameSize, '#fff7dd', 'center', 800);

  // cost gem (top-left, big and readable)
  const gemR = compact ? 14 : 16;
  ctx.beginPath(); ctx.arc(x + 4, y + 4, gemR, 0, Math.PI * 2);
  const gem = ctx.createRadialGradient(x - 2, y - 2, 2, x + 4, y + 4, gemR + 4);
  gem.addColorStop(0, '#bfe9ff'); gem.addColorStop(0.55, '#1e9be0'); gem.addColorStop(1, '#0b4d7a');
  ctx.fillStyle = gem; ctx.fill();
  ctx.lineWidth = 2.4; ctx.strokeStyle = '#ffe9a0'; ctx.stroke();
  GT.text(ctx, String(def.cost), x + 4, y + 5, gemR * 1.25, '#ffffff', 'center', 900, 'Arial, sans-serif');

  // art window
  const artY = y + 6 + nameH + 4, artH = compact ? Math.max(22, h * 0.34) : h * 0.40;
  ctx.save(); GT.rr(ctx, x + 8, artY, w - 16, artH, 6); ctx.clip();
  artScene(ctx, x + 8, artY, w - 16, artH, def);
  ctx.restore();
  GT.rr(ctx, x + 8, artY, w - 16, artH, 6);
  ctx.lineWidth = 1.4; ctx.strokeStyle = suit.color; ctx.stroke();
  // suit ribbon
  ctx.fillStyle = suit.color;
  GT.rr(ctx, x + w / 2 - 34, artY + artH - 9, 68, 17, 8); ctx.fill();
  GT.text(ctx, suit.icon + ' ' + suit.name.toUpperCase(), x + w / 2, artY + artH - 0.5, 10.5, '#10222e', 'center', 900, 'Arial, sans-serif');

  // rules text box
  const textY = artY + artH + 12;
  ctx.fillStyle = 'rgba(250,243,220,0.96)';
  GT.rr(ctx, x + 7, textY, w - 14, y + h - textY - (def.type === 'creature' ? 24 : 12), 6); ctx.fill();
  ctx.fillStyle = '#23303a';
  ctx.font = '600 ' + (compact ? 10.5 : 11.5) + 'px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const ruleLines = GT.wrap(ctx, def.text, x + w / 2, textY + 5, w - 22, compact ? 13 : 14.5, compact ? 3 : 4);
  if (!compact && def.flavour) {
    // Flavour sits below the rules text, only when it fits without
    // colliding with the ATK/HP badges.
    const flavourY = textY + 8 + ruleLines * 14.5;
    if (flavourY + 22 < y + h - 16) {
      ctx.font = 'italic 9.5px Georgia, serif'; ctx.fillStyle = '#7a6a4a';
      GT.wrap(ctx, '“' + def.flavour + '”', x + w / 2, flavourY, w - 22, 11, 2);
    }
  }

  // rarity gem
  ctx.save();
  ctx.translate(x + w / 2, y + h - 7); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = GT.RARITY[def.rarity].gem; ctx.fillRect(-4.5, -4.5, 9, 9);
  ctx.strokeStyle = '#5a4510'; ctx.lineWidth = 1; ctx.strokeRect(-4.5, -4.5, 9, 9);
  ctx.restore();

  if (def.type === 'creature') {
    const atk = card.def ? (opts.atk !== undefined ? opts.atk : card.atk + card.buffAtk) : def.atk;
    const hp = card.def ? card.hp : def.hp;
    const hurt = card.def && hp < (card.maxHp + card.buffHp);
    // attack sword badge (bottom-left), health heart badge (bottom-right)
    badge(ctx, x + 6, y + h - 8, 17, '#e8a13a', '⚔', atk, '#fff');
    badge(ctx, x + w - 6, y + h - 8, 17, hurt ? '#d92b2b' : '#c0392b', '♥', hp, '#fff');
    if (card.def && card.shieldUp) GT.text(ctx, '🛡️', x + w - 18, artY + 14, 17, '#fff');
    if (card.def && card.frozen) {
      ctx.fillStyle = 'rgba(140,220,255,0.4)'; GT.rr(ctx, x, y, w, h, 10); ctx.fill();
      GT.text(ctx, '❄ FROZEN', x + w / 2, y + h / 2, 16, '#eaf9ff', 'center', 900, 'Arial, sans-serif');
    }
    if (card.def && card.sick && opts.board) GT.text(ctx, '💤', x + 18, artY + 14, 15, '#fff');
    if (card.def && card.attacked && opts.board) {
      ctx.fillStyle = 'rgba(6,20,30,0.45)'; GT.rr(ctx, x, y, w, h, 10); ctx.fill();
    }
  }
  if (opts.resonant) {
    // Board Resonance aura (3+ of a suit): suit-coloured ring + ♪ tag.
    ctx.save();
    ctx.lineWidth = 3; ctx.strokeStyle = suit.color;
    ctx.shadowColor = suit.color; ctx.shadowBlur = 12;
    GT.rr(ctx, x - 2, y - 2, w + 4, h + 4, 12); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = suit.color;
    GT.rr(ctx, x + w / 2 - 30, y - 11, 60, 17, 8); ctx.fill();
    GT.text(ctx, '♪ +1 ATK', x + w / 2, y - 2.5, 10.5, '#10222e', 'center', 900, 'Arial, sans-serif');
    ctx.restore();
  }
  if (opts.dim) { ctx.fillStyle = 'rgba(4,14,22,0.55)'; GT.rr(ctx, x, y, w, h, 10); ctx.fill(); }
  if (opts.mulliganMark) {
    ctx.fillStyle = 'rgba(217,43,43,0.35)'; GT.rr(ctx, x, y, w, h, 10); ctx.fill();
    GT.text(ctx, '↻ REPLACE', x + w / 2, y + h / 2, 17, '#fff', 'center', 900, 'Arial, sans-serif');
  }
  ctx.restore();
};
function badge(ctx, x, y, r, color, icon, value, textColor) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(x - 5, y - 6, 2, x, y, r + 3);
  g.addColorStop(0, shade(color, 60)); g.addColorStop(1, shade(color, -40));
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2.4; ctx.strokeStyle = '#ffe9a0'; ctx.stroke();
  if (icon === '⚔') {
    // Crossed swords drawn by hand (the ⚔ glyph is missing in some fonts).
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    const sx = x - r * 0.42, sy = y;
    ctx.beginPath();
    ctx.moveTo(sx - r * 0.28, sy + r * 0.34); ctx.lineTo(sx + r * 0.28, sy - r * 0.38);
    ctx.moveTo(sx + r * 0.28, sy + r * 0.34); ctx.lineTo(sx - r * 0.28, sy - r * 0.38);
    ctx.stroke();
    ctx.restore();
  } else {
    GT.text(ctx, icon, x - r * 0.42, y + 1, r * 0.72, 'rgba(255,255,255,0.9)');
  }
  GT.text(ctx, String(value), x + r * 0.34, y + 1, r * 1.15, textColor, 'center', 900, 'Arial, sans-serif');
  ctx.restore();
}

// ---- hero portrait ---------------------------------------------------------------
// Procedural busts: each face kind gets headgear, hair and an expression.
GT.drawPortrait = function (ctx, x, y, r, face, hue) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  const g = ctx.createLinearGradient(x, y - r, x, y + r);
  g.addColorStop(0, shade(hue, 30)); g.addColorStop(1, shade(hue, -70));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  // rays behind head
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.9 + i * Math.PI * 0.22;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42);
    ctx.lineTo(x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05); ctx.stroke();
  }
  // shoulders / robe
  ctx.fillStyle = shade(hue, -88);
  ctx.beginPath(); ctx.ellipse(x, y + r * 1.02, r * 0.78, r * 0.62, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - r * 0.3, y + r * 0.52); ctx.lineTo(x, y + r * 0.86); ctx.lineTo(x + r * 0.3, y + r * 0.52); ctx.stroke();
  // head
  const skin = face === 'elder' ? '#d9b48f' : '#f0c8a0';
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.ellipse(x, y - r * 0.08, r * 0.40, r * 0.48, 0, 0, Math.PI * 2); ctx.fill();
  // eyes / brows / mouth by temperament
  const stern = ['king', 'queen', 'seraph', 'captain'].includes(face);
  ctx.fillStyle = '#22303a';
  ctx.beginPath(); ctx.arc(x - r * 0.15, y - r * 0.14, r * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + r * 0.15, y - r * 0.14, r * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4a3421'; ctx.lineWidth = Math.max(2, r * 0.05); ctx.lineCap = 'round';
  ctx.beginPath();
  if (stern) { ctx.moveTo(x - r * 0.24, y - r * 0.30); ctx.lineTo(x - r * 0.07, y - r * 0.24); ctx.moveTo(x + r * 0.24, y - r * 0.30); ctx.lineTo(x + r * 0.07, y - r * 0.24); }
  else { ctx.moveTo(x - r * 0.23, y - r * 0.26); ctx.lineTo(x - r * 0.07, y - r * 0.28); ctx.moveTo(x + r * 0.23, y - r * 0.26); ctx.lineTo(x + r * 0.07, y - r * 0.28); }
  ctx.stroke();
  ctx.beginPath();
  if (face === 'jester' || face === 'page') ctx.arc(x, y + r * 0.10, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (stern) { ctx.moveTo(x - r * 0.13, y + r * 0.22); ctx.lineTo(x + r * 0.13, y + r * 0.22); }
  else ctx.arc(x, y + r * 0.08, r * 0.12, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  // headgear / hair
  ctx.fillStyle = '#2c2118';
  if (face === 'king' || face === 'queen') {
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.44, y - r * 0.42); ctx.lineTo(x - r * 0.44, y - r * 0.78);
    ctx.lineTo(x - r * 0.2, y - r * 0.52); ctx.lineTo(x, y - r * 0.9);
    ctx.lineTo(x + r * 0.2, y - r * 0.52); ctx.lineTo(x + r * 0.44, y - r * 0.78);
    ctx.lineTo(x + r * 0.44, y - r * 0.42); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a6a10'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = face === 'queen' ? '#ff6b9d' : '#d92b2b';
    ctx.beginPath(); ctx.arc(x, y - r * 0.52, r * 0.09, 0, Math.PI * 2); ctx.fill();
    if (face === 'queen') { // rose hair
      ctx.fillStyle = '#7a1f3d';
      ctx.beginPath(); ctx.ellipse(x - r * 0.46, y + r * 0.05, r * 0.17, r * 0.52, 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + r * 0.46, y + r * 0.05, r * 0.17, r * 0.52, -0.15, 0, Math.PI * 2); ctx.fill();
    }
  } else if (face === 'jester') {
    ctx.fillStyle = '#7b2d8b';
    for (const s of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.3 - r * 0.16, y - r * 0.4);
      ctx.quadraticCurveTo(x + s * r * 0.52, y - r * 0.95, x + s * r * 0.62, y - r * 0.55);
      ctx.quadraticCurveTo(x + s * r * 0.4, y - r * 0.42, x + s * r * 0.3 + r * 0.16, y - r * 0.4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(x + s * r * 0.62, y - r * 0.52, r * 0.09, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7b2d8b';
    }
  } else if (face === 'captain') {
    ctx.fillStyle = '#123a5c';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.44, r * 0.52, r * 0.2, 0, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - r * 0.52, y - r * 0.48, r * 1.04, r * 0.1);
    GT.text(ctx, '⚓', x, y - r * 0.56, r * 0.34, '#ffd94d');
    ctx.fillStyle = '#5a4632'; // beard
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.3, r * 0.34, r * 0.3, 0, 0, Math.PI); ctx.fill();
  } else if (face === 'elder') {
    ctx.fillStyle = '#e8e4da';
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.34, r * 0.36, r * 0.42, 0, 0, Math.PI); ctx.fill(); // beard
    ctx.beginPath(); ctx.ellipse(x - r * 0.42, y - r * 0.1, r * 0.14, r * 0.4, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + r * 0.42, y - r * 0.1, r * 0.14, r * 0.4, -0.2, 0, Math.PI * 2); ctx.fill();
    GT.text(ctx, '🌿', x + r * 0.4, y - r * 0.52, r * 0.36, '#fff');
  } else if (face === 'flame') {
    ctx.fillStyle = '#c33d12';
    for (let i = 0; i < 5; i++) {
      const fx = x + (i - 2) * r * 0.2;
      ctx.beginPath(); ctx.moveTo(fx - r * 0.13, y - r * 0.34);
      ctx.quadraticCurveTo(fx, y - r * (0.95 - Math.abs(i - 2) * 0.14), fx + r * 0.13, y - r * 0.34);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.ellipse(x - r * 0.46, y + r * 0.1, r * 0.15, r * 0.5, 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + r * 0.46, y + r * 0.1, r * 0.15, r * 0.5, -0.12, 0, Math.PI * 2); ctx.fill();
  } else if (face === 'seraph') {
    ctx.strokeStyle = '#ffe97a'; ctx.lineWidth = r * 0.09;
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.66, r * 0.34, r * 0.12, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f5eeda';
    ctx.beginPath(); ctx.ellipse(x - r * 0.62, y + r * 0.05, r * 0.3, r * 0.55, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + r * 0.62, y + r * 0.05, r * 0.3, r * 0.55, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8d9a8';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.42, r * 0.44, r * 0.24, 0, Math.PI, 0); ctx.fill();
  } else { // page / challenger: neat hair + circlet
    ctx.fillStyle = face === 'challenger' ? '#3a2a1a' : '#6b4a2a';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.4, r * 0.44, r * 0.3, 0, Math.PI, 0); ctx.fill();
    if (face === 'challenger') {
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = r * 0.08;
      ctx.beginPath(); ctx.arc(x, y - r * 0.18, r * 0.42, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.fillStyle = '#38b6e8';
      ctx.beginPath(); ctx.arc(x, y - r * 0.58, r * 0.09, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  // gold ring
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.lineWidth = 4; ctx.strokeStyle = '#d4af37'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2);
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,233,160,0.6)'; ctx.stroke();
};

// ---- buttons (registered for input each frame) ---------------------------------
GT.button = function (G, x, y, w, h, label, action, opts) {
  opts = opts || {};
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  G.buttons.push({ x, y, w, h, action, data: opts.data });
  const ctx = G.ctx;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = hover ? 16 : 8; ctx.shadowOffsetY = 3;
  GT.rr(ctx, x, y, w, h, Math.min(14, h / 2.6));
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.primary) { g.addColorStop(0, '#ffd94d'); g.addColorStop(1, '#d99a16'); }
  else if (opts.danger) { g.addColorStop(0, '#8c2b2b'); g.addColorStop(1, '#5c1717'); }
  else { g.addColorStop(0, hover ? '#1d6a8c' : '#155a78'); g.addColorStop(1, '#0b3a52'); }
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = hover ? 3 : 2;
  ctx.strokeStyle = opts.primary ? '#fff3c0' : '#d4af37';
  ctx.stroke();
  GT.text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.primary ? '#3a2a05' : '#fff7dd', 'center', 800);
  if (opts.sub) GT.text(ctx, opts.sub, x + w / 2, y + h - 13, 12, opts.primary ? '#6b4d08' : '#bfe3f2', 'center', 600, 'Arial, sans-serif');
  ctx.restore();
  return hover;
};

GT.panel = function (ctx, x, y, w, h, title) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  GT.rr(ctx, x, y, w, h, 16);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(10,48,68,0.96)'); g.addColorStop(1, 'rgba(6,30,44,0.97)');
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#d4af37'; ctx.stroke();
  GT.rr(ctx, x + 5, y + 5, w - 10, h - 10, 12);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,233,160,0.4)'; ctx.stroke();
  if (title) GT.text(ctx, title, x + w / 2, y + 30, 27, '#ffe9a0', 'center', 800);
  ctx.restore();
};

// Energy pips: filled crystals vs spent.
GT.drawEnergy = function (ctx, x, y, energy, maxEnergy, alignRight) {
  const n = Math.max(maxEnergy, 0);
  for (let i = 0; i < n; i++) {
    const px = alignRight ? x - i * 21 : x + i * 21;
    ctx.save(); ctx.translate(px, y); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i < energy ? '#38b6e8' : 'rgba(90,130,150,0.45)';
    ctx.fillRect(-7, -7, 14, 14);
    ctx.lineWidth = 1.6; ctx.strokeStyle = i < energy ? '#bfe9ff' : 'rgba(160,200,220,0.5)';
    ctx.strokeRect(-7, -7, 14, 14);
    ctx.restore();
  }
  GT.text(ctx, '⚡ ' + energy + '/' + maxEnergy, alignRight ? x + 16 : x + n * 21 + 8, y, 17, '#bfe9ff', alignRight ? 'left' : 'left', 900, 'Arial, sans-serif');
};

// Big hero plate: portrait, name, HUGE life total, shield, energy.
GT.drawHeroPlate = function (G, side, x, y, opts) {
  opts = opts || {};
  const ctx = G.ctx;
  const targetable = opts.targetable;
  ctx.save();
  if (targetable) { ctx.shadowColor = 'rgba(255,90,90,0.95)'; ctx.shadowBlur = 24; }
  GT.rr(ctx, x, y, 300, 92, 14);
  const g = ctx.createLinearGradient(x, y, x + 300, y + 92);
  g.addColorStop(0, 'rgba(8,38,54,0.95)'); g.addColorStop(1, 'rgba(6,26,38,0.92)');
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = targetable ? 3.5 : 2;
  ctx.strokeStyle = targetable ? '#ff5a5a' : '#d4af37'; ctx.stroke();
  GT.drawPortrait(ctx, x + 48, y + 46, 40, side.face, side.hue);
  // name + title
  ctx.textAlign = 'left';
  let size = 19; ctx.font = '800 ' + size + 'px Georgia, serif';
  while (ctx.measureText(side.name).width > 196 && size > 12) { size -= 1; ctx.font = '800 ' + size + 'px Georgia, serif'; }
  GT.text(ctx, side.name, x + 98, y + 22, size, '#fff7dd', 'left', 800);
  GT.text(ctx, side.title, x + 98, y + 42, 12.5, '#a8d4e8', 'left', 600, 'Arial, sans-serif');
  // life total — huge, with heart
  GT.text(ctx, '♥', x + 112, y + 70, 30, '#ff5a5a');
  GT.text(ctx, String(side.hp), x + 132, y + 70, 38, side.hp <= 8 ? '#ff7a6b' : '#ffffff', 'left', 900, 'Arial, sans-serif');
  GT.text(ctx, '/ ' + side.maxHp, x + 132 + String(side.hp).length * 23 + 4, y + 76, 15, '#a8d4e8', 'left', 700, 'Arial, sans-serif');
  if (side.shield > 0) GT.text(ctx, '🛡️ ' + side.shield, x + 208, y + 70, 19, '#9fd8ff', 'left', 900, 'Arial, sans-serif');
  // energy pips under the plate
  GT.drawEnergy(ctx, x + 14, y + 108, side.energy, side.maxEnergy, false);
  ctx.restore();
  if (targetable) G.buttons.push({ x, y, w: 300, h: 92, action: 'attack-hero', data: null });
};

// Combat effects layer: particles + floating numbers + turn banner.
GT.drawEffects = function (G, dt) {
  const ctx = G.ctx, duel = G.duel;
  if (!duel) return;
  for (const p of duel.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  duel.particles = duel.particles.filter(p => p.t < p.life);
  ctx.globalAlpha = 1;
  for (const f of duel.floaters) {
    f.t += dt;
    const rise = f.t * 46;
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.25);
    ctx.font = '900 ' + (f.big ? 30 : 19) + 'px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(4,16,26,0.85)';
    ctx.strokeText(f.text, f.x, f.y - rise);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - rise);
  }
  duel.floaters = duel.floaters.filter(f => f.t < 1.25);
  ctx.globalAlpha = 1;
  if (duel.banner) {
    duel.banner.t += dt;
    const t = duel.banner.t;
    if (t > 1.9) duel.banner = null;
    else {
      const alpha = t < 0.18 ? t / 0.18 : (t > 1.45 ? (1.9 - t) / 0.45 : 1);
      ctx.save(); ctx.globalAlpha = alpha;
      // Compact banner living in the middle strip between the two board
      // rows (enemy cards end ~256, player cards start ~320): it announces
      // the turn without ever covering a card.
      const y = 288, x0 = 330, bw = 660;
      GT.rr(ctx, x0, y - 27, bw, 54, 14);
      const g = ctx.createLinearGradient(x0, y - 27, x0, y + 27);
      g.addColorStop(0, 'rgba(13,66,88,0.98)'); g.addColorStop(1, 'rgba(6,30,44,0.98)');
      ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#d4af37'; ctx.stroke();
      GT.text(ctx, duel.banner.title, x0 + bw / 2, y - (duel.banner.sub ? 11 : 0), 30, '#ffe9a0', 'center', 900);
      if (duel.banner.sub) GT.text(ctx, duel.banner.sub, x0 + bw / 2, y + 16, 14.5, '#bfe3f2', 'center', 700, 'Arial, sans-serif');
      ctx.restore();
    }
  }
};
