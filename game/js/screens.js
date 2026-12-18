// screens.js — title, campaign ladder, draft, codex, how-to-play, reward,
// shop and the Hall of Duels (win + loss record). Every screen is painted
// over the same sunken-court table so the game feels like one place.
'use strict';
var GT = window.GT;

function fanOfCards(G, cx, cy, ids, scale) {
  const ctx = G.ctx;
  ids.forEach((id, i) => {
    const angle = (i - (ids.length - 1) / 2) * 0.13;
    ctx.save();
    ctx.translate(cx + (i - (ids.length - 1) / 2) * 108 * scale, cy + Math.abs(i - (ids.length - 1) / 2) * 14 * scale);
    ctx.rotate(angle);
    GT.paintCard(ctx, -64 * scale, -89 * scale, 128 * scale, 178 * scale, GT.CARD_BY_ID[id], {});
    ctx.restore();
  });
}

// ---- Title -------------------------------------------------------------------
GT.drawTitle = function (G, t) {
  const ctx = G.ctx;
  // hero fan behind the title
  fanOfCards(G, 640, 310, ['ashen-duchess', 'mother-of-pearls', 'queen-of-hedges', 'seraph-of-embers', 'grand-arbiter'], 1.06);
  ctx.save();
  ctx.fillStyle = 'rgba(4,20,32,0.45)'; ctx.fillRect(0, 0, GT.W, 236);
  GT.text(ctx, '✦  THE SUNKEN COURT PRESENTS  ✦', 640, 44, 17, '#a8d4e8', 'center', 800, 'Arial, sans-serif');
  ctx.shadowColor = 'rgba(255,190,40,0.55)'; ctx.shadowBlur = 30;
  GT.text(ctx, 'GILDED TIDE', 640, 108, 92, '#ffd94d', 'center', 900);
  ctx.shadowBlur = 0;
  GT.text(ctx, '— Duels of the Sunken Court —', 640, 172, 34, '#fff7dd', 'center', 700);
  GT.text(ctx, '112 cards · 12 rivals · 12 districts · 24 relics — Ember 🔥 Tide 🌊 Thorn 🌿 Star ✦ Court 👑', 640, 208, 19, '#ffe9a0', 'center', 900, 'Arial, sans-serif');
  ctx.restore();

  const bx = 440, bw = 400;
  GT.button(G, bx, 424, bw, 52, '⚔️  CAMPAIGN — Climb the Ladder', 'goto-campaign', { primary: true, size: 21 });
  GT.button(G, bx, 484, bw, 48, '🏛️  ASCENSION TRIALS — 12 Districts', 'goto-trials', { primary: true, size: 19 });
  GT.button(G, 440, 540, 194, 46, '🃏 QUICK DUEL', 'goto-quick', { size: 17 });
  GT.button(G, 646, 540, 194, 46, '🎲 DRAFT', 'goto-draft', { size: 17 });
  GT.button(G, 440, 594, 194, 46, '📖 CODEX · 112', 'goto-codex', { size: 17 });
  GT.button(G, 646, 594, 194, 46, '🏆 HALL OF DUELS', 'goto-hall', { size: 16 });
  GT.button(G, 440, 646, 400, 34, '❓ HOW TO PLAY — Resonance ♪ · Pierce · Thorns · Ward · Echo', 'open-help', { size: 14 });

  // ladder preview strip (right) + record (left)
  const save = G.save;
  GT.panel(ctx, 36, 424, 356, 256);
  GT.text(ctx, 'YOUR LEGEND', 214, 458, 20, '#ffe9a0', 'center', 900, 'Arial, sans-serif');
  GT.text(ctx, '🏆 ' + save.stats.wins + ' wins    💀 ' + save.stats.losses + ' losses', 214, 500, 19, '#fff7dd', 'center', 800, 'Arial, sans-serif');
  GT.text(ctx, '🔥 Best streak ' + save.stats.bestStreak + '   🪙 ' + save.campaign.gold + ' gold', 214, 532, 17, '#bfe3f2', 'center', 700, 'Arial, sans-serif');
  GT.text(ctx, 'Campaign: ' + Math.min(save.campaign.unlocked + 1, 8) + ' / 8 duelists reached', 214, 564, 16, '#bfe3f2', 'center', 700, 'Arial, sans-serif');
  GT.text(ctx, 'Daily Duel seed: ' + G.dailySeedLabel, 214, 596, 15, '#a8d4e8', 'center', 600, 'Arial, sans-serif');
  GT.button(G, 116, 616, 196, 38, '🌅 DAILY DUEL', 'goto-daily', { size: 16 });

  GT.panel(ctx, 888, 424, 356, 256);
  GT.text(ctx, 'THE 12 RIVALS OF THE COURT', 1066, 450, 18, '#ffe9a0', 'center', 900, 'Arial, sans-serif');
  GT.RIVALS.forEach((foe, i) => {
    const y = 476 + i * 16.5;
    const unlocked = i <= save.campaign.unlocked || i >= 8;
    const stars = save.campaign.stars[foe.id] || 0;
    GT.drawPortrait(ctx, 918, y, 8, foe.face, foe.hue);
    GT.text(ctx, (i + 1) + '. ' + foe.name, 934, y, 13.5, unlocked ? '#fff7dd' : 'rgba(190,225,245,0.45)', 'left', 700, 'Arial, sans-serif');
    GT.text(ctx, stars ? '⭐'.repeat(stars) : (i >= 8 ? '🏛️ ♥ ' + foe.hp : (unlocked ? '♥ ' + foe.hp : '🔒')), 1224, y, 12, '#ffd94d', 'right', 700, 'Arial, sans-serif');
  });
  GT.text(ctx, 'Keyboard + mouse · M mute · H help · progress saves automatically', 640, 700, 13, 'rgba(190,225,245,0.8)', 'center', 600, 'Arial, sans-serif');
};

// ---- Campaign ladder ------------------------------------------------------------
GT.drawCampaign = function (G, t) {
  const ctx = G.ctx, save = G.save;
  GT.text(ctx, '⚔️ THE LADDER OF THE SUNKEN COURT', 640, 52, 40, '#ffd94d', 'center', 900);
  GT.text(ctx, 'Defeat each duelist to climb. Win gold, cards and relics — then dethrone King Aurel.', 640, 88, 17, '#bfe3f2', 'center', 600, 'Arial, sans-serif');
  GT.text(ctx, '🪙 ' + save.campaign.gold + ' gold    🃏 Deck ' + save.campaign.deck.length + ' cards    ✨ Relics ' + save.campaign.relics.length, 640, 116, 17, '#fff7dd', 'center', 800, 'Arial, sans-serif');

  GT.OPPONENTS.forEach((foe, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 56 + col * 300, y = 140 + row * 252, w = 276, h = 232;
    const unlocked = i <= save.campaign.unlocked;
    const stars = save.campaign.stars[foe.id] || 0;
    ctx.save();
    if (!unlocked) ctx.globalAlpha = 0.55;
    GT.panel(ctx, x, y, w, h);
    GT.drawPortrait(ctx, x + w / 2, y + 62, 44, foe.face, foe.hue);
    if (foe.boss) GT.text(ctx, '👑 FINAL BOSS', x + w / 2, y + 16, 14, '#ffb02e', 'center', 900, 'Arial, sans-serif');
    GT.text(ctx, (i + 1) + '. ' + foe.name, x + w / 2, y + 128, 19, '#fff7dd', 'center', 800);
    GT.text(ctx, foe.title, x + w / 2, y + 150, 13.5, '#a8d4e8', 'center', 600, 'Arial, sans-serif');
    GT.text(ctx, GT.SUITS[foe.suit].icon + ' ' + GT.SUITS[foe.suit].name + '   ♥ ' + foe.hp + '   ' + (stars ? '⭐'.repeat(stars) : '☆☆☆'), x + w / 2, y + 174, 15, GT.SUITS[foe.suit].color, 'center', 800, 'Arial, sans-serif');
    ctx.restore();
    if (unlocked) GT.button(G, x + 38, y + h - 48, w - 76, 38, stars ? '↻ REMATCH' : '⚔️ DUEL', 'campaign-duel', { primary: i === save.campaign.unlocked && !stars, size: 17, data: i });
    else GT.text(ctx, '🔒 Defeat the previous duelist', x + w / 2, y + h - 28, 14, '#a8d4e8', 'center', 700, 'Arial, sans-serif');
  });
  GT.button(G, 36, 656, 200, 48, '← Title', 'goto-title', { size: 18 });
  GT.button(G, 1044, 656, 200, 48, '🛒 Court Shop', 'goto-shop', { size: 18 });
};

// ---- Quick duel setup --------------------------------------------------------------
GT.drawQuick = function (G) {
  const ctx = G.ctx;
  GT.text(ctx, '🃏 QUICK DUEL', 640, 70, 46, '#ffd94d', 'center', 900);
  GT.text(ctx, 'Pick a rival and a difficulty. Your 26-card court deck against theirs.', 640, 112, 17, '#bfe3f2', 'center', 600, 'Arial, sans-serif');
  GT.OPPONENTS.forEach((foe, i) => {
    const x = 76 + (i % 4) * 292, y = 150 + Math.floor(i / 4) * 196;
    const selected = G.quickFoe === i;
    ctx.save();
    if (selected) { ctx.shadowColor = 'rgba(255,217,77,0.8)'; ctx.shadowBlur = 22; }
    GT.panel(ctx, x, y, 268, 176);
    ctx.restore();
    GT.drawPortrait(ctx, x + 52, y + 58, 40, foe.face, foe.hue);
    GT.text(ctx, foe.name, x + 104, y + 40, 17, '#fff7dd', 'left', 800);
    GT.text(ctx, foe.title, x + 104, y + 64, 12, '#a8d4e8', 'left', 600, 'Arial, sans-serif');
    GT.text(ctx, GT.SUITS[foe.suit].icon + ' ♥ ' + foe.hp, x + 104, y + 88, 15, GT.SUITS[foe.suit].color, 'left', 800, 'Arial, sans-serif');
    GT.text(ctx, '“' + foe.taunt + '”', x + 134, y + 132, 13, '#d8ecf6', 'center', 600);
    G.buttons.push({ x, y, w: 268, h: 176, action: 'quick-foe', data: i });
  });
  ['🌱 Gentle', '⚔️ Courtly', '👑 Ruthless'].forEach((label, i) => {
    GT.button(G, 340 + i * 210, 562, 190, 52, label, 'quick-diff', { primary: G.quickDiff === i, size: 18, data: i });
  });
  GT.button(G, 440, 630, 400, 60, '⚔️ BEGIN THE DUEL', 'start-quick', { primary: true, size: 23 });
  GT.button(G, 36, 630, 180, 60, '← Title', 'goto-title', { size: 18 });
};

// ---- Draft ---------------------------------------------------------------------------
GT.drawDraft = function (G) {
  const ctx = G.ctx, draft = G.draft;
  GT.text(ctx, '🎲 THE DRAFT OF TIDES', 640, 48, 40, '#ffd94d', 'center', 900);
  if (!draft) return;
  GT.text(ctx, 'Pick ' + (draft.picked.length + 1) + ' of 15 — build a deck from the deep, then duel with it.  🪙 ' + G.save.campaign.gold + ' gold', 640, 84, 17, '#bfe3f2', 'center', 700, 'Arial, sans-serif');
  // three big choices
  draft.choices.forEach((id, i) => {
    const x = 150 + i * 260, y = 116;
    const hover = G.mouse.x >= x && G.mouse.x <= x + 200 && G.mouse.y >= y && G.mouse.y <= y + 278;
    GT.paintCard(ctx, x, y, 200, 278, GT.CARD_BY_ID[id], { glow: hover, hover });
    GT.button(G, x + 20, y + 292, 160, 44, '✨ TAKE IT', 'draft-pick', { primary: hover, size: 17, data: i });
    G.buttons.push({ x, y, w: 200, h: 278, action: 'draft-pick', data: i });
  });
  // deck-so-far panel with mana curve
  const px = 950, py = 116, pw = 300, ph = 420;
  GT.panel(ctx, px, py, pw, ph);
  GT.text(ctx, 'YOUR DRAFT DECK (' + draft.picked.length + '/15)', px + pw / 2, py + 30, 16, '#ffe9a0', 'center', 900, 'Arial, sans-serif');
  // mana curve bars 0..7+
  const curve = new Array(8).fill(0);
  for (const id of draft.picked) curve[Math.min(7, GT.CARD_BY_ID[id].cost)]++;
  const maxBar = Math.max(1, ...curve);
  curve.forEach((n, cost) => {
    const bx = px + 26 + cost * 32, bh = 54 * n / maxBar;
    ctx.fillStyle = '#38b6e8'; ctx.fillRect(bx, py + 118 - bh, 22, bh);
    ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 1; ctx.strokeRect(bx, py + 118 - bh, 22, bh);
    GT.text(ctx, cost === 7 ? '7+' : String(cost), bx + 11, py + 132, 13, '#bfe3f2', 'center', 800, 'Arial, sans-serif');
    if (n) GT.text(ctx, String(n), bx + 11, py + 108 - bh, 13, '#fff', 'center', 900, 'Arial, sans-serif');
  });
  const suitCounts = { ember: 0, tide: 0, thorn: 0, star: 0, court: 0 };
  for (const id of draft.picked) suitCounts[GT.CARD_BY_ID[id].suit]++;
  GT.text(ctx, 'Energy curve   ♪ ' + ['ember', 'tide', 'thorn', 'star', 'court']
    .map(s => GT.SUITS[s].icon + suitCounts[s]).join('  '),
    px + pw / 2, py + 154, 14, '#ffe9a0', 'center', 800, 'Arial, sans-serif');
  // picked list (two columns of suit dots + names)
  const sorted = draft.picked.slice().sort((a, b) => GT.CARD_BY_ID[a].cost - GT.CARD_BY_ID[b].cost);
  sorted.slice(0, 15).forEach((id, i) => {
    const def = GT.CARD_BY_ID[id];
    const lx = px + 18 + Math.floor(i / 8) * 148, ly = py + 182 + (i % 8) * 26;
    GT.text(ctx, def.cost + '⚡ ' + GT.SUITS[def.suit].icon + ' ' + def.name, lx, ly, 12.5, '#eaf6ff', 'left', 700, 'Arial, sans-serif');
  });
  // relics + next opponent
  GT.text(ctx, 'Relics: ' + (G.save.campaign.relics.length ? G.save.campaign.relics.map(id => (GT.RELICS.find(r => r.id === id) || {}).icon || '✨').join(' ') : 'none'), px + 18, py + ph - 58, 14, '#bfe3f2', 'left', 700, 'Arial, sans-serif');
  const foe = GT.OPPONENTS[Math.min(G.save.campaign.unlocked, 7)];
  GT.drawPortrait(ctx, px + 40, py + ph - 26, 20, foe.face, foe.hue);
  GT.text(ctx, 'Next rival: ' + foe.name + ' ♥' + foe.hp, px + 70, py + ph - 26, 14, '#fff7dd', 'left', 800, 'Arial, sans-serif');
  GT.button(G, 36, 640, 200, 52, '← Title', 'goto-title', { size: 18 });
  GT.text(ctx, '♪ Resonance tip: draft one suit deep — 2+ same-suit cards a turn trigger bonuses, 3 on board grant +1 ATK.', 612, 668, 15, '#ffe9a0', 'center', 800, 'Arial, sans-serif');
};

// ---- Codex ------------------------------------------------------------------------------
GT.drawCodex = function (G) {
  const ctx = G.ctx;
  GT.text(ctx, '📖 CODEX OF THE FOUR SUITS', 640, 44, 38, '#ffd94d', 'center', 900);
  const filters = [['all', 'All ' + GT.CARDS.length], ['ember', '🔥 Ember'], ['tide', '🌊 Tide'], ['thorn', '🌿 Thorn'], ['star', '✦ Star'], ['court', '👑 Court']];
  filters.forEach(([id, label], i) => {
    GT.button(G, 196 + i * 152, 72, 140, 42, label, 'codex-filter', { primary: G.codexFilter === id, size: 16, data: id });
  });
  const cards = GT.CARDS.filter(c => G.codexFilter === 'all' || c.suit === G.codexFilter);
  const perPage = 12, pages = Math.ceil(cards.length / perPage);
  G.codexPage = Math.min(G.codexPage, pages - 1);
  cards.slice(G.codexPage * perPage, G.codexPage * perPage + perPage).forEach((def, i) => {
    const x = 64 + (i % 6) * 196, y = 132 + Math.floor(i / 6) * 252;
    GT.paintCard(ctx, x, y, 176, 240, def, {});
  });
  GT.button(G, 440, 648, 170, 50, '← Prev', 'codex-prev', { size: 18 });
  GT.text(ctx, 'Page ' + (G.codexPage + 1) + ' / ' + pages, 640, 674, 17, '#fff7dd', 'center', 800, 'Arial, sans-serif');
  GT.button(G, 670, 648, 170, 50, 'Next →', 'codex-next', { size: 18 });
  GT.button(G, 36, 648, 170, 50, '← Title', 'goto-title', { size: 18 });
};

// ---- How to play overlay ------------------------------------------------------------------
GT.drawHelp = function (G) {
  const ctx = G.ctx;
  ctx.save();
  ctx.fillStyle = 'rgba(3,14,22,0.72)'; ctx.fillRect(0, 0, GT.W, GT.H);
  GT.panel(ctx, 190, 56, 900, 608, '❓ HOW TO DUEL');
  const lines = [
    ['🎯 Goal', 'Reduce the enemy hero’s ♥ Life to 0 before they do the same to you.'],
    ['⚡ Energy', 'You gain a crystal each turn (up to 10) and refill fully. Cards cost ⚡ shown in the blue gem.'],
    ['🃏 Play', 'Click a glowing hand card (or press 1–8). Creatures join your board (max 5); spells strike at once; relics empower you all duel.'],
    ['⚔️ Attack', 'Click a READY creature, then a glowing enemy — or the enemy hero. Creatures fight back. 🛡️ Guard creatures must be attacked first.'],
    ['💤 Sickness', 'New creatures wait a turn — unless they have Swift. Frozen ❄ creatures skip an attack.'],
    ['♪ Resonance', 'Play 2+ cards of one suit in a turn for a suit bonus (🔥 burn, 🌊 draw, 🌿 heal/grow, ✦ shield); a 3rd is stronger, creatures arrive +1/+1, Court is wild. 3 of a suit on board = +1 Attack aura.'],
    ['🌊 Fatigue', 'Drawing from an empty deck wounds you, worse each time. Finish the duel!'],
    ['🏛️ Trials', 'Ascension Trials: 12 districts, each with a rule (Ember Rain, Mirror Pools…) and a rival guarding it.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 114 + i * 38;
    GT.text(ctx, head, 240, y, 17, '#ffd94d', 'left', 900, 'Arial, sans-serif');
    ctx.font = '600 15px Arial, sans-serif'; ctx.fillStyle = '#eaf6ff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    GT.wrap(ctx, body, 392, y - 8, 660, 18, 2);
  });
  GT.text(ctx, 'KEYWORDS', 640, 432, 20, '#ffe9a0', 'center', 900, 'Arial, sans-serif');
  GT.KEYWORDS.forEach(([kw, desc], i) => {
    const x = 240 + (i % 2) * 440, y = 458 + Math.floor(i / 2) * 27;
    GT.text(ctx, kw, x, y, 15, '#7dff8a', 'left', 900, 'Arial, sans-serif');
    ctx.font = '600 12.5px Arial, sans-serif'; ctx.fillStyle = '#d8ecf6'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    GT.wrap(ctx, desc, x + 104, y - 6, 320, 15, 2);
  });
  ctx.restore();
  GT.button(G, 520, 640 - 34, 240, 52, '✔ Got it!', 'close-help', { primary: true, size: 20 });
};

// ---- Reward (choose 1 of 3) + Shop ---------------------------------------------------------
GT.drawReward = function (G) {
  const ctx = G.ctx, reward = G.reward;
  GT.text(ctx, '🎁 SPOILS OF THE COURT', 640, 62, 42, '#ffd94d', 'center', 900);
  GT.text(ctx, reward ? reward.headline : '', 640, 104, 18, '#bfe3f2', 'center', 700, 'Arial, sans-serif');
  if (!reward) return;
  reward.choices.forEach((choice, i) => {
    const x = 170 + i * 330, y = 150;
    if (choice.kind === 'card') {
      const hover = G.mouse.x >= x && G.mouse.x <= x + 220 && G.mouse.y >= y && G.mouse.y <= y + 306;
      GT.paintCard(ctx, x, y, 220, 306, GT.CARD_BY_ID[choice.id], { glow: hover, hover });
      GT.button(G, x + 25, y + 322, 170, 48, '🃏 Add to deck', 'reward-pick', { primary: hover, size: 17, data: i });
      G.buttons.push({ x, y, w: 220, h: 306, action: 'reward-pick', data: i });
    } else {
      GT.panel(ctx, x, y, 220, 306);
      GT.text(ctx, choice.icon, x + 110, y + 84, 72, '#fff');
      GT.text(ctx, choice.name, x + 110, y + 156, 21, '#fff7dd', 'center', 800);
      ctx.font = '600 16px Arial, sans-serif'; ctx.fillStyle = '#d8ecf6'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      GT.wrap(ctx, choice.text, x + 110, y + 188, 184, 21, 4);
      GT.button(G, x + 25, y + 322, 170, 48, '✨ Take it', 'reward-pick', { size: 17, data: i });
    }
  });
  GT.text(ctx, 'Your deck grows stronger with every victory. The next duelist awaits…', 640, 648, 16, '#a8d4e8', 'center', 600, 'Arial, sans-serif');
};

GT.drawShop = function (G) {
  const ctx = G.ctx, save = G.save;
  GT.text(ctx, '🛒 THE COURT SHOP', 640, 56, 42, '#ffd94d', 'center', 900);
  GT.text(ctx, '🪙 ' + save.campaign.gold + ' gold — relics empower every campaign duel. Sold by a very polite eel.', 640, 96, 17, '#bfe3f2', 'center', 700, 'Arial, sans-serif');
  GT.text(ctx, '24 relics in stock — every one a working passive for campaign & Trials duels.', 640, 122, 15, '#ffe9a0', 'center', 800, 'Arial, sans-serif');
  GT.RELICS.forEach((relic, i) => {
    const x = 40 + (i % 6) * 204, y = 140 + Math.floor(i / 6) * 122, w = 192, h = 112;
    const owned = save.campaign.relics.includes(relic.id);
    GT.panel(ctx, x, y, w, h);
    GT.text(ctx, relic.icon, x + 30, y + 30, 30, '#fff');
    GT.text(ctx, relic.name, x + 54, y + 22, 14.5, '#fff7dd', 'left', 800);
    GT.text(ctx, GT.SUITS[relic.suit].icon + ' ' + GT.SUITS[relic.suit].name, x + 54, y + 42, 12, GT.SUITS[relic.suit].color, 'left', 700, 'Arial, sans-serif');
    ctx.font = '600 12px Arial, sans-serif'; ctx.fillStyle = '#d8ecf6'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    GT.wrap(ctx, relic.text, x + 12, y + 58, w - 24, 15, 2);
    if (owned) GT.text(ctx, '✔ OWNED', x + w - 10, y + h - 14, 13, '#7dff8a', 'right', 900, 'Arial, sans-serif');
    else GT.button(G, x + w - 92, y + h - 34, 82, 26, '🪙 ' + relic.price, 'shop-buy', { primary: save.campaign.gold >= relic.price, size: 14, data: relic.id });
  });
  GT.button(G, 36, 640, 220, 52, '← Campaign', 'goto-campaign', { size: 18 });
  GT.button(G, 1024, 640, 220, 52, '❤️ Heal +6 · 🪙40', 'shop-heal', { size: 17 });
};

// ---- Hall of Duels: the record, win AND loss panels side by side ---------------------------
GT.drawHall = function (G) {
  const ctx = G.ctx, save = G.save;
  GT.text(ctx, '🏆 HALL OF DUELS', 640, 52, 44, '#ffd94d', 'center', 900);
  GT.text(ctx, 'Every triumph and every drowning, carved in coral for the court to remember.', 640, 90, 17, '#bfe3f2', 'center', 600, 'Arial, sans-serif');

  const lastWin = save.history.find(h => h.won);
  const lastLoss = save.history.find(h => !h.won);
  drawResultPanel(G, 70, 122, 540, 330, true, lastWin);
  drawResultPanel(G, 670, 122, 540, 330, false, lastLoss);

  // lifetime stats strip
  GT.panel(ctx, 70, 472, 1140, 128);
  const s = save.stats;
  const cells = [
    ['🏆 Wins', s.wins], ['💀 Losses', s.losses], ['⚔️ Duels', s.duels],
    ['🔥 Best streak', s.bestStreak], ['💥 Damage dealt', s.damageDealt], ['🃏 Cards played', s.cardsPlayed],
  ];
  cells.forEach(([label, value], i) => {
    const x = 180 + i * 185;
    GT.text(ctx, String(value), x, 522, 36, '#fff7dd', 'center', 900, 'Arial, sans-serif');
    GT.text(ctx, label, x, 560, 15, '#a8d4e8', 'center', 800, 'Arial, sans-serif');
  });
  GT.button(G, 440, 626, 400, 58, '⚔️ DUEL AGAIN', 'goto-campaign', { primary: true, size: 21 });
  GT.button(G, 36, 626, 200, 58, '← Title', 'goto-title', { size: 18 });
};

function drawResultPanel(G, x, y, w, h, won, record) {
  const ctx = G.ctx;
  ctx.save();
  ctx.shadowColor = won ? 'rgba(255,200,60,0.45)' : 'rgba(120,40,40,0.5)';
  ctx.shadowBlur = 26;
  GT.panel(ctx, x, y, w, h);
  ctx.restore();
  GT.text(ctx, won ? '🏆' : '💀', x + w / 2, y + 62, 58, '#fff');
  GT.text(ctx, won ? 'VICTORY' : 'DEFEAT', x + w / 2, y + 124, 46, won ? '#ffd94d' : '#ff7a6b', 'center', 900);
  if (record) {
    const foe = GT.OPPONENTS.find(o => o.name === record.foe) || GT.OPPONENTS[0];
    GT.drawPortrait(ctx, x + w / 2, y + 188, 36, foe.face, foe.hue);
    GT.text(ctx, (won ? 'You defeated ' : 'You fell to ') + record.foe, x + w / 2, y + 244, 20, '#fff7dd', 'center', 800);
    GT.text(ctx, record.turns + ' turns · ' + record.damage + ' damage dealt · ♥ ' + record.hpLeft + ' left', x + w / 2, y + 274, 16, '#bfe3f2', 'center', 700, 'Arial, sans-serif');
    GT.text(ctx, record.when, x + w / 2, y + 300, 14, '#a8d4e8', 'center', 600, 'Arial, sans-serif');
  } else {
    GT.text(ctx, won ? 'No victory carved yet — go earn one!' : 'No defeats. The court is impressed… so far.', x + w / 2, y + 220, 18, '#d8ecf6', 'center', 700, 'Arial, sans-serif');
  }
}

// ---- Ascension Trials: the 12 Districts -----------------------------------
// Each district card names its arena, its rule and the rival who guards
// it; clicking DUEL starts a real duel under that rule (GT.applyDistrict
// + the district hooks in engine.js), with the 30-card Trials deck and
// whatever relics the campaign has earned.
GT.drawTrials = function (G) {
  const ctx = G.ctx;
  GT.text(ctx, '🏛️ ASCENSION TRIALS — THE 12 DISTRICTS', 640, 46, 38, '#ffd94d', 'center', 900);
  GT.text(ctx, 'Twelve arenas, twelve rules, twelve rivals. Win a district to carve its name in the Hall — 112 cards, 24 relics, one throne.', 640, 82, 16, '#bfe3f2', 'center', 700, 'Arial, sans-serif');
  GT.DISTRICTS.forEach((district, i) => {
    const x = 40 + (i % 4) * 306, y = 104 + Math.floor(i / 4) * 178, w = 290, h = 164;
    const foe = GT.RIVALS[district.rival];
    const suit = GT.SUITS[district.suit];
    const won = (G.save.trialsWon || []).includes(district.id);
    GT.panel(ctx, x, y, w, h);
    ctx.save();
    ctx.fillStyle = suit.color;
    ctx.fillRect(x + 10, y + 10, w - 20, 4);
    ctx.restore();
    GT.text(ctx, suit.icon + ' ' + district.name, x + w / 2, y + 36, 19, '#fff7dd', 'center', 900);
    ctx.font = '600 13.5px Arial, sans-serif'; ctx.fillStyle = '#d8ecf6';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    GT.wrap(ctx, district.text, x + w / 2, y + 52, w - 28, 17, 2);
    GT.drawPortrait(ctx, x + 44, y + 116, 24, foe.face, foe.hue);
    GT.text(ctx, foe.name, x + 78, y + 106, 15, '#ffe9a0', 'left', 800);
    GT.text(ctx, '♥ ' + foe.hp + ' · ' + GT.SUITS[foe.suit].name + ' rival', x + 78, y + 126, 12, '#a8d4e8', 'left', 600, 'Arial, sans-serif');
    if (won) GT.text(ctx, '🏆', x + w - 22, y + 34, 20, '#7dff8a', 'center', 900, 'Arial, sans-serif');
    GT.button(G, x + w - 118, y + h - 44, 104, 34, won ? '↻ REMATCH' : '⚔️ DUEL', 'trial-duel', { primary: !won, size: 15, data: i });
  });
  GT.button(G, 36, 648, 200, 50, '← Title', 'goto-title', { size: 18 });
  GT.text(ctx, 'Trials deck: 30 cards mixing Resonance anchors with Pierce · Thorns · Ward · Echo · Regen — plus your campaign relics.', 700, 673, 15, '#ffe9a0', 'center', 700, 'Arial, sans-serif');
};
