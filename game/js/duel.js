// duel.js — the duel screen: both heroes, both hands, both boards, the
// combat log, targeting glows, mulligan and the victory/defeat overlay.
'use strict';
var GT = window.GT;

const BOARD_W = GT.BOARD.w, BOARD_H = GT.BOARD.h;
function boardCardXY(duel, side, creature) {
  const pos = GT.creaturePos(duel, side, creature);
  return { x: pos.x - BOARD_W / 2, y: pos.y - BOARD_H / 2 };
}
GT.boardCardXY = boardCardXY;

// Where the player's hand cards sit (also used for hit-testing in main.js).
// v2: bigger cards (128×182), fully inside the frame — top edge 502, bottom
// badges end ~693, clear of the key hints at 710 and the log panel at 1024.
GT.handLayout = function (count) {
  const w = 128, h = 182;
  const maxSpan = 722;
  const spacing = count <= 1 ? 0 : Math.min(w + 8, (maxSpan - w) / (count - 1));
  const total = w + spacing * (count - 1);
  const x0 = 656 - total / 2;
  return { w, h, y: 502, xs: Array.from({ length: count }, (_, i) => x0 + i * spacing) };
};

GT.drawDuel = function (G, t) {
  const ctx = G.ctx, duel = G.duel;
  const P = duel.player, E = duel.enemy;
  const myTurn = duel.active === 'player' && duel.phase === 'play' && !duel.over;

  // --- enemy hero + hand (card backs, one revealed in staged shots) ---
  // v2 geometry: hero plate 18..318, enemy backs centred over the board
  // (ending well above the enemy row), revealed card fully in frame at
  // 928..1014 — nothing clipped, nothing under the combat log.
  const heroTargetable = myTurn && duel.selected && duel.selected.kind === 'board' && GT.canHitHero(duel, P);
  GT.drawHeroPlate(G, E, 18, 12, { targetable: !!heroTargetable });
  const backs = Math.min(E.hand.length, 8);
  const backW = 54, backGap = 46;
  const backsX0 = 640 - (backW + backGap * Math.max(0, backs - 1)) / 2;
  for (let i = 0; i < backs; i++) {
    GT.paintCard(ctx, backsX0 + i * backGap, 10, backW, 76, GT.CARD_BY_ID['court-spy'], { faceDown: true });
  }
  if (backs) GT.text(ctx, 'Enemy hand ×' + E.hand.length, 640, 100, 13.5, '#a8d4e8', 'center', 800, 'Arial, sans-serif');
  if (duel.revealedEnemyCard) {
    GT.paintCard(ctx, 928, 8, 86, 112, GT.CARD_BY_ID[duel.revealedEnemyCard], { board: true });
    ctx.save();
    ctx.fillStyle = 'rgba(6,30,44,0.92)';
    GT.rr(ctx, 924, 134, 94, 20, 9); ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = '#ffd94d'; ctx.stroke();
    GT.text(ctx, 'REVEALED!', 971, 144.5, 12, '#ffd94d', 'center', 900, 'Arial, sans-serif');
    ctx.restore();
  }

  // --- boards ---
  drawBoardRow(G, E, t);
  drawBoardRow(G, P, t);
  if (!E.board.length) GT.text(ctx, '— no creatures —', GT.BOARD.cx, GT.BOARD.enemyY, 16, 'rgba(190,225,245,0.55)', 'center', 600, 'Arial, sans-serif');
  if (!P.board.length && duel.phase === 'play') GT.text(ctx, 'Play a creature card from your hand ↓', GT.BOARD.cx, GT.BOARD.playerY, 17, 'rgba(255,233,160,0.8)', 'center', 700, 'Arial, sans-serif');

  // --- Resonance panel (left column, between the hero plates) ---
  drawResonancePanel(G);

  // --- middle strip: turn state + hint + small buttons ---
  ctx.save();
  GT.rr(ctx, 330, 266, 660, 44, 12);
  ctx.fillStyle = 'rgba(6,30,44,0.88)'; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = myTurn ? '#7dff8a' : 'rgba(212,175,55,0.7)'; ctx.stroke();
  let hint;
  if (duel.phase === 'mulligan') hint = '🃏 MULLIGAN — click cards to replace them, then press Begin Duel';
  else if (duel.over) hint = duel.winner === 'player' ? '🏆 VICTORY — the court is yours!' : '💀 DEFEAT — the court keeps its secrets…';
  else if (duel.targeting) hint = '🎯 Choose a glowing target for ' + duel.targeting.name + '  (Esc to cancel)';
  else if (duel.selected && duel.selected.kind === 'board') hint = '⚔️ Choose a glowing enemy to attack' + (GT.canHitHero(duel, P) ? ', or strike the hero!' : ' (Guard must fall first)');
  else if (myTurn) hint = '▶ YOUR TURN ' + duel.turn + ' — play cards (1–8) · ♪ same suit = Resonance · Space ends turn';
  else hint = '⏳ ' + E.name + ' is duelling…';
  GT.text(ctx, hint, 660, 289, 16, '#fff7dd', 'center', 800, 'Arial, sans-serif');
  ctx.restore();
  GT.button(G, 18, 266, 92, 44, '☰ Menu', 'duel-menu', { size: 16 });
  GT.button(G, 118, 266, 92, 44, G.save.muted ? '🔇 Mute' : '🔊 Sound', 'toggle-mute', { size: 16 });
  GT.button(G, 218, 266, 92, 44, '❓ Help', 'open-help', { size: 16 });

  // --- player hero plate + hand ---
  GT.drawHeroPlate(G, P, 18, 548, {});
  GT.text(ctx, 'YOUR HAND — click a glowing card to play it', 656, 488, 13.5, 'rgba(255,233,160,0.9)', 'center', 800, 'Arial, sans-serif');
  const layout = GT.handLayout(P.hand.length);
  // Paint right-to-left so each card's name + cost gem stay visible where
  // neighbours overlap; buttons register in the same order, so the visually
  // topmost card also wins the click in the overlap.
  P.hand.map((card, i) => [card, i]).reverse().forEach(([card, i]) => {
    const x = layout.xs[i];
    const hover = G.mouse.x >= x && G.mouse.x <= x + layout.w && G.mouse.y >= layout.y && G.mouse.y <= layout.y + layout.h;
    const playable = myTurn && !GT.canPlay(duel, P, card);
    const selected = duel.selected && duel.selected.kind === 'hand' && duel.selected.uid === card.uid;
    GT.paintCard(ctx, x, layout.y, layout.w, layout.h, card, {
      playable, selected, hover: hover && myTurn,
      resonance: playable && GT.wouldResonate(P, card),
      dim: duel.phase === 'play' && myTurn && !playable,
      mulliganMark: duel.phase === 'mulligan' && G.mulligan.has(card.uid),
    });
    GT.text(ctx, String(i + 1), x + layout.w - 12, layout.y + layout.h - 14, 14, 'rgba(255,255,255,0.85)', 'center', 900, 'Arial, sans-serif');
    G.buttons.push({ x, y: layout.y - (hover ? 10 : 0), w: layout.w, h: layout.h, action: 'hand-card', data: card.uid });
  });

  // --- right column: combat log, decks, relics, End Turn ---
  drawLogPanel(G);
  const endLabel = duel.phase === 'mulligan' ? '⚔️ BEGIN DUEL' : 'END TURN ▶';
  GT.button(G, 1024, 502, 242, 92, endLabel, duel.phase === 'mulligan' ? 'begin-duel' : 'end-turn', {
    primary: myTurn || duel.phase === 'mulligan', size: 26,
    sub: duel.phase === 'mulligan' ? 'Enter — keep this hand' : 'Space / Enter',
  });
  GT.text(ctx, 'Your deck ' + P.deck.length + ' · discard ' + P.discard.length, 1145, 618, 15, '#bfe3f2', 'center', 700, 'Arial, sans-serif');
  GT.text(ctx, 'Enemy deck ' + E.deck.length + ' · discard ' + E.discard.length, 1145, 642, 15, '#bfe3f2', 'center', 700, 'Arial, sans-serif');
  GT.text(ctx, '♪ Resonance ×' + (duel.stats.resonance || 0) + ' this duel', 1145, 668, 14, '#ffe9a0', 'center', 800, 'Arial, sans-serif');
  GT.text(ctx, 'Keys: 1–8 hand · Tab target · Esc cancel · H help · M mute', 656, 710, 12, 'rgba(190,225,245,0.75)', 'center', 600, 'Arial, sans-serif');

  if (duel.over && !G.shotMode) drawEndOverlay(G);
  if (duel.over && G.shotMode === 'cover') { /* cover is mid-duel, never over */ }
};

function drawBoardRow(G, side, t) {
  const ctx = G.ctx, duel = G.duel, P = duel.player;
  const myTurn = duel.active === 'player' && duel.phase === 'play' && !duel.over;
  // slot outlines
  for (let i = 0; i < 5; i++) {
    const total = 5 * BOARD_W + 4 * GT.BOARD.gap;
    const x = GT.BOARD.cx - total / 2 + i * (BOARD_W + GT.BOARD.gap);
    const y = (side === duel.enemy ? GT.BOARD.enemyY : GT.BOARD.playerY) - BOARD_H / 2;
    ctx.save();
    GT.rr(ctx, x, y, BOARD_W, BOARD_H, 10);
    ctx.fillStyle = 'rgba(10,44,62,0.35)'; ctx.fill();
    ctx.setLineDash([6, 6]); ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(160,210,235,0.35)'; ctx.stroke();
    ctx.restore();
  }
  for (const creature of side.board) {
    const { x, y } = boardCardXY(duel, side, creature);
    const isPlayerSide = side === P;
    let glow = false, selected = false;
    if (myTurn && duel.targeting && duel.targeting.targets.includes(creature)) glow = true;
    if (myTurn && duel.selected && duel.selected.kind === 'board' && !isPlayerSide) {
      glow = GT.attackTargets(duel, P).includes(creature);
    }
    if (duel.selected && duel.selected.uid === creature.uid) selected = true;
    const ready = isPlayerSide && myTurn && GT.canAttack(duel, P, creature);
    const bob = ready ? Math.sin(t * 0.006 + creature.uid) * 3 : 0;
    GT.paintCard(ctx, x, y + bob, BOARD_W, BOARD_H, creature, {
      board: true, glow, selected, playable: ready,
      resonant: GT.isResonant(side, creature),
      atk: GT.effAtk(duel, side, creature),
    });
    if (glow || selected) {
      ctx.save();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = selected ? '#ffe97a' : '#ff5a5a';
      ctx.shadowColor = selected ? 'rgba(255,233,122,0.95)' : 'rgba(255,90,90,0.95)';
      ctx.shadowBlur = 18;
      GT.rr(ctx, x - 3, y + bob - 3, BOARD_W + 6, BOARD_H + 6, 12);
      ctx.stroke();
      ctx.shadowBlur = 0;
      if (glow && !selected) {
        // TARGET pill sits on the card's top edge — never over the enemy hand.
        ctx.fillStyle = '#a81f1f';
        GT.rr(ctx, x + BOARD_W / 2 - 42, y + bob - 12, 84, 21, 10); ctx.fill();
        ctx.lineWidth = 1.6; ctx.strokeStyle = '#ffb3a0'; ctx.stroke();
        GT.text(ctx, '🎯 TARGET', x + BOARD_W / 2, y + bob - 1, 12.5, '#ffffff', 'center', 900, 'Arial, sans-serif');
      }
      if (selected) {
        // Bottom edge: the turn banner owns the strip above the player row.
        ctx.fillStyle = '#8a6a10';
        GT.rr(ctx, x + BOARD_W / 2 - 46, y + bob + BOARD_H - 9, 92, 21, 10); ctx.fill();
        ctx.lineWidth = 1.6; ctx.strokeStyle = '#ffe97a'; ctx.stroke();
        GT.text(ctx, 'ATTACKING', x + BOARD_W / 2, y + bob + BOARD_H + 2, 12.5, '#fff7dd', 'center', 900, 'Arial, sans-serif');
      }
      ctx.restore();
    }
    if (ready && !selected) GT.text(ctx, '» READY', x + BOARD_W / 2, y + BOARD_H + 13, 12.5, '#7dff8a', 'center', 900, 'Arial, sans-serif');
    G.buttons.push({ x, y, w: BOARD_W, h: BOARD_H, action: isPlayerSide ? 'board-card' : 'enemy-card', data: creature.uid });
  }
}

// Resonance meter + suit-bonus guide in the left column. The meter shows
// each side's current same-suit chain this turn (pips), which suit would
// trigger next, and any 3-of-a-suit board aura currently granting +1 ATK.
function drawResonancePanel(G) {
  const ctx = G.ctx, duel = G.duel;
  const P = duel.player, E = duel.enemy;
  const x = 18, w = 300;
  // --- chain meter ---
  const y = 138, h = 116;
  ctx.save();
  GT.rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = 'rgba(6,28,42,0.92)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#d4af37'; ctx.stroke();
  GT.text(ctx, '♪ RESONANCE', x + w / 2, y + 21, 18, '#ffe9a0', 'center', 900, 'Arial, sans-serif');
  const rows = [['You', P], ['Enemy', E]];
  rows.forEach(([label, side], r) => {
    const ry = y + 52 + r * 34;
    const chain = side.resonance || { suit: null, count: 0 };
    GT.text(ctx, label, x + 16, ry, 14, '#bfe3f2', 'left', 800, 'Arial, sans-serif');
    for (let i = 0; i < 3; i++) {
      const px = x + 92 + i * 34;
      ctx.beginPath(); ctx.arc(px, ry, 12, 0, Math.PI * 2);
      const filled = i < chain.count;
      ctx.fillStyle = filled && chain.suit ? GT.SUITS[chain.suit].color : 'rgba(90,130,150,0.35)';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = filled && chain.suit ? '#fff7dd' : 'rgba(160,200,220,0.5)';
      ctx.stroke();
      if (filled && chain.suit) GT.text(ctx, GT.SUITS[chain.suit].glyph, px, ry + 0.5, 13, '#10222e', 'center', 900, 'Arial, sans-serif');
    }
    let status = 'no chain yet';
    if (chain.count === 1 && chain.suit) status = 'one more ' + GT.SUITS[chain.suit].name + '!';
    else if (chain.count >= 2 && chain.suit) status = GT.SUITS[chain.suit].name + ' ♪ active';
    GT.text(ctx, status, x + 192, ry, 12.5, chain.count >= 1 ? '#ffe9a0' : '#a8d4e8', 'left', 800, 'Arial, sans-serif');
  });
  ctx.restore();

  // --- suit bonus guide ---
  const gy = 324, gh = 168;
  ctx.save();
  GT.rr(ctx, x, gy, w, gh, 14);
  ctx.fillStyle = 'rgba(6,28,42,0.88)'; ctx.fill();
  ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(212,175,55,0.75)'; ctx.stroke();
  GT.text(ctx, '♪ SUIT BONUSES (2ND / 3RD CARD)', x + w / 2, gy + 20, 13.5, '#ffe9a0', 'center', 900, 'Arial, sans-serif');
  const guide = [
    ['ember', '1–2 dmg to enemy hero'],
    ['tide', 'draw · then +2 Shield'],
    ['thorn', 'heal 2 · then team +1/+1'],
    ['star', '+3 Shield · then heal 3'],
  ];
  guide.forEach(([suit, text], i) => {
    const s = GT.SUITS[suit];
    const ry = gy + 48 + i * 25;
    GT.text(ctx, s.icon + ' ' + s.name, x + 18, ry, 14, s.color, 'left', 900, 'Arial, sans-serif');
    GT.text(ctx, text, x + 104, ry, 13.5, '#eaf6ff', 'left', 700, 'Arial, sans-serif');
  });
  const aura = GT.resonantSuits(P).concat(GT.resonantSuits(E));
  GT.text(ctx, aura.length
    ? '♪ Board aura active: ' + [...new Set(aura)].map(s => GT.SUITS[s].icon + ' ' + GT.SUITS[s].name).join(', ') + ' +1 ATK'
    : '3 of a suit on board = ♪ +1 Attack aura',
    x + w / 2, gy + gh - 18, 12.5, aura.length ? '#7dff8a' : '#a8d4e8', 'center', 800, 'Arial, sans-serif');
  ctx.restore();
}

function drawLogPanel(G) {
  const ctx = G.ctx, duel = G.duel;
  const x = 1024, y = 12, w = 242, h = 476;
  ctx.save();
  GT.rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = 'rgba(6,28,42,0.92)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#d4af37'; ctx.stroke();
  GT.text(ctx, '📜 COMBAT LOG', x + w / 2, y + 24, 17, '#ffe9a0', 'center', 900, 'Arial, sans-serif');
  ctx.fillStyle = 'rgba(212,175,55,0.6)'; ctx.fillRect(x + 16, y + 40, w - 32, 1.6);
  // relics row
  const relics = duel.player.relics;
  GT.text(ctx, 'Your relics: ' + (relics.length ? '' : 'none yet'), x + 16, y + 58, 13, '#a8d4e8', 'left', 700, 'Arial, sans-serif');
  relics.slice(0, 6).forEach((id, i) => {
    const relic = GT.RELICS.find(r => r.id === id);
    const icon = relic ? relic.icon : '✨';
    GT.text(ctx, icon, x + 118 + i * 26, y + 58, 17, '#fff');
  });
  // entries, newest last, wrapped
  ctx.font = '600 13px Arial, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  const entries = duel.log.slice(-9);
  let ly = y + 76;
  entries.forEach((entry, i) => {
    ctx.fillStyle = i === entries.length - 1 ? '#fff7dd' : 'rgba(210,235,248,0.82)';
    const lines = GT.wrap(ctx, entry.icon + ' ' + entry.text, x + 14, ly, w - 28, 16, 3);
    ly += lines * 16 + 5;
  });
  // suit legend + Resonance reminder at the foot of the panel
  const legendY = y + h - 92;
  ctx.fillStyle = 'rgba(212,175,55,0.6)'; ctx.fillRect(x + 16, legendY - 14, w - 32, 1.6);
  ['ember', 'tide', 'thorn', 'star'].forEach((suit, i) => {
    const s = GT.SUITS[suit];
    GT.text(ctx, s.icon + ' ' + s.name, x + 34 + (i % 2) * 118, legendY + Math.floor(i / 2) * 24, 14, s.color, 'left', 800, 'Arial, sans-serif');
  });
  GT.text(ctx, '♪ 2+ same suit / turn = bonus', x + w / 2, y + h - 20, 12.5, '#ffe9a0', 'center', 800, 'Arial, sans-serif');
  ctx.restore();
}

// Victory / defeat overlay with rewards summary and next-step buttons.
function drawEndOverlay(G) {
  const ctx = G.ctx, duel = G.duel;
  const won = duel.winner === 'player';
  ctx.save();
  ctx.fillStyle = 'rgba(3,14,22,0.62)'; ctx.fillRect(0, 0, GT.W, GT.H);
  const x = 340, y = 128, w = 600, h = 430;
  GT.panel(ctx, x, y, w, h);
  GT.text(ctx, won ? '🏆' : '💀', 640, y + 74, 64, '#fff');
  GT.text(ctx, won ? 'VICTORY!' : 'DEFEAT', 640, y + 142, 58, won ? '#ffd94d' : '#ff7a6b', 'center', 900);
  GT.text(ctx, won ? duel.foe.winLine : duel.foe.loseLine, 640, y + 188, 18, '#eaf6ff', 'center', 600);
  GT.text(ctx, '“' + (won ? duel.foe.name + ' yields the Sunken Court to you.' : duel.foe.name + ' keeps the court… for now.') + '”', 640, y + 216, 15, '#a8d4e8', 'center', 600, 'Arial, sans-serif');
  // stats strip
  const stats = [
    ['Turns', duel.turn], ['Damage dealt', duel.stats.damageDealt],
    ['Cards played', duel.stats.cardsPlayed], ['Creatures slain', duel.stats.creaturesSlain],
    ['Life left', Math.max(0, duel.player.hp)],
  ];
  stats.forEach(([label, value], i) => {
    const sx = x + 70 + i * 116;
    GT.text(ctx, String(value), sx, y + 262, 30, '#fff7dd', 'center', 900, 'Arial, sans-serif');
    GT.text(ctx, label, sx, y + 290, 12, '#a8d4e8', 'center', 700, 'Arial, sans-serif');
  });
  if (G.pendingReward) {
    GT.text(ctx, '🪙 +' + G.pendingReward.gold + ' gold' + (G.pendingReward.star ? '   ⭐ Star earned!' : ''), 640, y + 326, 20, '#ffd94d', 'center', 900, 'Arial, sans-serif');
  }
  ctx.restore();
  GT.button(G, x + 40, y + h - 76, 250, 56, won ? '🎁 Claim Reward' : '↻ Try Again', 'duel-continue', { primary: true, size: 20 });
  GT.button(G, x + w - 290, y + h - 76, 250, 56, '☰ Title Screen', 'goto-title', { size: 20 });
}
GT.drawEndOverlay = drawEndOverlay;
