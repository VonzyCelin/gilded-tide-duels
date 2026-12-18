// engine.js — the rules of a duel: turns, energy, playing cards, combat,
// keywords, spell effects, hero damage, death and victory checks.
// The renderer and AI both drive the duel through these functions only.
'use strict';
var GT = window.GT;

// ---- floating combat text / particles (visual state, engine-fed) --------
GT.floater = function (duel, x, y, text, color, big) {
  duel.floaters.push({ x, y, text, color: color || '#fff', t: 0, big: !!big });
};
GT.burst = function (duel, x, y, color, n) {
  for (let i = 0; i < (n || 14); i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 160;
    duel.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, t: 0, life: 0.5 + Math.random() * 0.5, color, r: 2 + Math.random() * 3 });
  }
};

// ---- hero damage / healing ----------------------------------------------
GT.damageHero = function (duel, side, amount, source) {
  if (amount <= 0 || duel.over) return 0;
  let dmg = amount;
  if ((side.relics.includes('relic-star') || side.relics.includes('aegis')) && source !== 'fatigue') dmg = Math.max(0, dmg - 1);
  const absorbed = Math.min(side.shield, dmg);
  side.shield -= absorbed; dmg -= absorbed;
  side.hp -= dmg;
  const pos = side === duel.player ? GT.POS.playerHero : GT.POS.enemyHero;
  GT.floater(duel, pos.x, pos.y - 46, '-' + (dmg + absorbed), '#ff5a5a', true);
  GT.burst(duel, pos.x, pos.y, '#ff7a3c', 16);
  duel.shake = Math.max(duel.shake, dmg >= 5 ? 9 : 5);
  if (side === duel.enemy) duel.stats.damageDealt += dmg + absorbed;
  // Serpent Fang / Thornmail Crown: a struck hero bites back.
  if (source === 'attack' && (side.relics.includes('relic-fang') || side.relics.includes('relic-thornmail'))) {
    const foe = GT.other(duel, side);
    const bite = side.relics.includes('relic-thornmail') ? 2 : 1;
    foe.hp -= bite;
    GT.log(duel, '🐍', (bite === 2 ? 'Thornmail Crown' : 'Serpent Fang') + ' bites ' + foe.name.split(' —')[0] + ' for ' + bite + '.');
  }
  GT.checkEnd(duel);
  return dmg + absorbed;
};
GT.healHero = function (duel, side, amount) {
  const healed = Math.min(amount, side.maxHp - side.hp);
  side.hp += healed;
  if (healed > 0) {
    const pos = side === duel.player ? GT.POS.playerHero : GT.POS.enemyHero;
    GT.floater(duel, pos.x, pos.y - 46, '+' + healed, '#7dff8a', true);
    GT.burst(duel, pos.x, pos.y, '#7dff8a', 12);
  }
  return healed;
};

// ---- creature damage / death ---------------------------------------------
// Returns true if the creature died. Shield eats the first wound entirely.
GT.damageCreature = function (duel, owner, creature, amount, opts) {
  opts = opts || {};
  if (amount <= 0) return false;
  const pos = GT.creaturePos(duel, owner, creature);
  if (creature.shieldUp && !opts.pierce) {
    creature.shieldUp = false;
    GT.floater(duel, pos.x, pos.y - 30, 'SHIELD!', '#9fd8ff');
    GT.burst(duel, pos.x, pos.y, '#9fd8ff', 10);
    GT.log(duel, '🛡️', creature.def.name + '’s Shield breaks.');
    return false;
  }
  creature.hp -= amount;
  GT.floater(duel, pos.x, pos.y - 30, '-' + amount, '#ffd94d', amount >= 4);
  GT.burst(duel, pos.x, pos.y, GT.SUITS[creature.def.suit].color, 10);
  if (opts.venom && creature.hp > 0) {
    creature.hp = 0;
    GT.floater(duel, pos.x, pos.y - 58, 'VENOM!', '#5fce62', true);
  }
  if (creature.hp <= 0) { GT.killCreature(duel, owner, creature); return true; }
  return false;
};
GT.killCreature = function (duel, owner, creature) {
  const i = owner.board.indexOf(creature);
  if (i < 0) return;
  const pos = GT.creaturePos(duel, owner, creature);
  owner.board.splice(i, 1);
  // Echo: the first death returns the creature to hand instead of discard.
  if (creature.kw.includes('Echo') && !creature.echoUsed && owner.hand.length < 8) {
    const back = GT.instantiate(creature.id);
    back.echoUsed = true;
    owner.hand.push(back);
    GT.log(duel, '🔁', creature.def.name + ' echoes back to hand!');
  } else owner.discard.push(creature.id);
  GT.burst(duel, pos.x, pos.y, '#ffffff', 22);
  GT.floater(duel, pos.x, pos.y - 20, '💀', '#fff', true);
  GT.log(duel, '💀', creature.def.name + ' is destroyed.');
  if (owner === duel.enemy) duel.stats.creaturesSlain++;
  if (duel.selected && duel.selected.uid === creature.uid) duel.selected = null;
};

// ---- turn structure --------------------------------------------------------
GT.beginDuel = function (duel) {
  duel.phase = 'play';
  duel.turn = 1;
  GT.startTurn(duel, duel.player, true);
  GT.banner(duel, 'YOUR TURN', 'Play cards, attack, then End Turn (Space)');
};
GT.banner = function (duel, title, sub) {
  duel.banner = { title, sub: sub || '', t: 0 };
};

GT.startTurn = function (duel, side, first) {
  duel.active = side === duel.player ? 'player' : 'enemy';
  if (side === duel.player && !first) duel.turn++;
  side.resonance = { suit: null, count: 0, triggers: side.resonance ? side.resonance.triggers : 0 };
  side.maxEnergy = Math.min(10, side.maxEnergy + 1 + (first && side.relics.includes('relic-vault') ? 1 : 0));
  side.energy = side.maxEnergy;
  for (const c of side.board) { c.sick = false; c.attacked = false; }
  if (!first) {
    GT.drawCard(duel, side);
    if (side.relics.includes('relic-tide') || side.relics.includes('tide-pearl')) GT.drawCard(duel, side);
    if (side.relics.includes('relic-ledger')) GT.drawCard(duel, side);
    // District turn-start rules (Ascension Trials).
    if (duel.districtRule === 'arcade') GT.drawCard(duel, side);
    if (duel.districtRule === 'library' && side === duel.player) GT.drawCard(duel, side);
    if (duel.districtRule === 'ember-rain') GT.damageHero(duel, side, 1, 'district');
    if (duel.districtRule === 'dawn') GT.healHero(duel, side, 1);
    if (duel.districtRule === 'gardens' && side === duel.player)
      for (const c of side.board) c.hp = Math.min(GT.effMaxHp(side, c), c.hp + 1);
    // Relic turn-start passives (v3 relics).
    if (side.relics.includes('relic-dawnbell')) GT.healHero(duel, side, 2);
    if (side.relics.includes('relic-mirror')) side.shield += 2;
    if (side.relics.includes('relic-emberheart')) GT.damageHero(duel, GT.other(duel, side), 1, 'relic');
    if (side.relics.includes('relic-treasury')) side.energy += 1;
    if (side.relics.includes('relic-choirbell'))
      for (const c of side.board) c.hp = Math.min(GT.effMaxHp(side, c), c.hp + 1);
    // Regen: creatures mend at the start of their owner's turn.
    for (const c of side.board)
      if (c.kw.includes('Regen') && c.hp < GT.effMaxHp(side, c)) {
        c.hp = Math.min(GT.effMaxHp(side, c), c.hp + 2);
        const pos = GT.creaturePos(duel, side, c);
        GT.floater(duel, pos.x, pos.y - 30, '🌿 +2', '#7dff8a');
      }
  }
  // Boss phase: King Aurel enrages below half life, once.
  if (side.isAI && duel.foe.boss && side.hp <= side.maxHp / 2 && side.bossPhase === 0) {
    side.bossPhase = 1;
    side.shield += 8;
    for (const c of side.board) c.buffAtk += 2;
    GT.banner(duel, '👑 THE USURPER ENRAGES!', 'His court gains +2 Attack; he gains 8 Shield.');
    GT.log(duel, '👑', 'King Aurel enrages! His creatures gain +2 Attack.');
    if (GT.audio) GT.audio.play('boss');
  }
};

GT.endTurn = function (duel) {
  if (duel.over || duel.phase !== 'play') return;
  duel.selected = null; duel.targeting = null;
  const next = duel.active === 'player' ? duel.enemy : duel.player;
  // Frozen creatures thaw at the end of their owner's turn.
  const ending = GT.sideOf(duel, duel.active);
  for (const c of ending.board) if (c.frozen) { c.frozen = false; }
  GT.startTurn(duel, next, false);
  if (next === duel.player) GT.banner(duel, 'YOUR TURN', 'Turn ' + duel.turn + ' — Energy ' + next.energy + '/' + next.maxEnergy);
  else GT.banner(duel, duel.foe.name.toUpperCase() + '’S TURN', duel.foe.taunt);
};

// ---- playing cards ---------------------------------------------------------
// Which targets does this card need before it can be played? null = none.
GT.targetNeed = function (card) {
  const fx = card.def.fx;
  if (card.def.type === 'creature') {
    if (/dmg:\d+:target/.test(fx)) return 'enemy-creature';
    if (fx.includes('freeze') && !fx.includes('dmg')) return 'enemy-creature';
    return null;
  }
  if (fx.includes('bounce') || fx.includes('destroy')) return 'enemy-creature';
  if (/dmg:\d+:target/.test(fx)) return 'any-creature';
  if (fx.startsWith('buff:')) return 'friendly-creature';
  return null;
};
GT.legalTargets = function (duel, side, need) {
  const foe = GT.other(duel, side);
  if (need === 'enemy-creature') {
    // Ward: enemy spells cannot choose a warded creature while any other
    // enemy creature can be chosen instead.
    const unwarded = foe.board.filter(c => !c.kw.includes('Ward'));
    return unwarded.length ? unwarded : foe.board.slice();
  }
  if (need === 'friendly-creature') return side.board.slice();
  if (need === 'any-creature') return side.board.concat(foe.board);
  return [];
};
GT.canPlay = function (duel, side, card) {
  if (card.def.cost > side.energy) return 'Not enough Energy';
  if (card.def.type === 'creature' && side.board.length >= 5) return 'Board is full (5)';
  const need = GT.targetNeed(card);
  if (need && GT.legalTargets(duel, side, need).length === 0 && card.def.type !== 'creature') return 'No legal target';
  return null;
};

// Play a card from hand. `target` is a creature instance or null.
GT.playCard = function (duel, side, card, target) {
  const err = GT.canPlay(duel, side, card);
  if (err) return err;
  side.energy -= card.def.cost;
  side.hand.splice(side.hand.indexOf(card), 1);
  if (side === duel.player) duel.stats.cardsPlayed++;
  const foe = GT.other(duel, side);
  GT.log(duel, GT.SUITS[card.def.suit].icon, side.name.split(' —')[0] + ' plays ' + card.def.name + ' (' + card.def.cost + '⚡).');
  if (GT.audio) GT.audio.play(card.def.type === 'creature' ? 'summon' : 'spell');

  if (card.def.type === 'creature') {
    card.sick = !card.kw.includes('Swift');
    card.attacked = false;
    side.board.push(card);
    const pos = GT.creaturePos(duel, side, card);
    GT.burst(duel, pos.x, pos.y, GT.SUITS[card.def.suit].color, 18);
    GT.floater(duel, pos.x, pos.y - 44, card.def.name, '#fff');
  } else if (card.def.type === 'relic') {
    const relicId = card.def.fx.replace('relic:', 'relic-');
    if (!side.relics.includes(relicId)) side.relics.push(relicId);
    side.discard.push(card.id);
    const pos = side === duel.player ? GT.POS.playerHero : GT.POS.enemyHero;
    GT.floater(duel, pos.x, pos.y - 70, '✨ ' + card.def.name, '#ffd94d', true);
  } else {
    side.discard.push(card.id);
    const pos = target ? GT.creaturePos(duel, foe.board.includes(target) ? foe : side, target)
                       : (side === duel.player ? GT.POS.enemyHero : GT.POS.playerHero);
    GT.burst(duel, pos.x, pos.y, GT.SUITS[card.def.suit].color, 20);
  }
  if (card.def.fx && card.def.type !== 'relic') GT.applyFx(duel, side, card, target);
  GT.applyResonance(duel, side, card);
  GT.checkEnd(duel);
  return null;
};

// ---- Resonance ---------------------------------------------------------------
// The court's new music (v2): within one turn, playing a 2nd card of the
// same suit triggers Resonance II and a 3rd (or more) Resonance III+, each
// with a suit-flavoured bonus. Court cards are wild: they continue any
// chain without changing its suit, and a Court card played first starts no
// chain. A creature played into Resonance also arrives with +1/+1.
//   Ember  II: 1 damage to the enemy hero      III+: 2 damage
//   Tide   II: draw a card                     III+: draw + 2 Shield
//   Thorn  II: heal your hero for 2            III+: your creatures +1/+1
//   Star   II: gain 3 Shield                   III+: heal 3 + 2 Shield
//   Court (wild, chain suit unset): draw a card at II, +2 Shield at III+
// Separately, 3+ creatures of one suit on board resonate for +1 Attack
// (see GT.effAtk in state.js). The chain resets at the start of your turn.
GT.applyResonance = function (duel, side, card) {
  if (duel.over) return;
  const chain = side.resonance;
  const suit = card.def.suit;
  if (suit === 'court') {
    if (chain.count === 0) return;               // wild with nothing to echo
    chain.count++;
  } else if (chain.suit === suit) {
    chain.count++;
  } else {
    chain.suit = suit; chain.count = 1;         // a new chain begins
    return;
  }
  if (chain.count < 2) return;
  chain.triggers++;
  if (side === duel.player) duel.stats.resonance = (duel.stats.resonance || 0) + 1;
  const tier = chain.count >= 3 ? 3 : 2;
  const echoSuit = chain.suit || 'court';
  const suitDef = GT.SUITS[echoSuit];
  const foe = GT.other(duel, side);
  const who = side.name.split(' —')[0];
  let what = '';
  if (echoSuit === 'ember') {
    const n = tier >= 3 ? 2 : 1;
    what = 'deals ' + n + ' damage to ' + foe.name.split(' —')[0];
    GT.damageHero(duel, foe, n, 'resonance');
  } else if (echoSuit === 'tide') {
    GT.drawCard(duel, side);
    what = 'draws a card';
    if (tier >= 3) { side.shield += 2; what += ' and gains 2 Shield'; }
  } else if (echoSuit === 'thorn') {
    if (tier >= 3) {
      for (const c of side.board) { c.buffAtk += 1; c.buffHp += 1; c.hp += 1; }
      what = 'gives their creatures +1/+1';
    } else {
      GT.healHero(duel, side, 2);
      what = 'heals for 2';
    }
  } else if (echoSuit === 'star') {
    if (tier >= 3) { GT.healHero(duel, side, 3); side.shield += 2; what = 'heals for 3 and gains 2 Shield'; }
    else { side.shield += 3; what = 'gains 3 Shield'; }
  } else { // court wild echo
    if (tier >= 3) { side.shield += 2; what = 'gains 2 Shield'; }
    else { GT.drawCard(duel, side); what = 'draws a card'; }
  }
  // A creature played into Resonance arrives humming: +1/+1.
  if (card.def.type === 'creature' && side.board.includes(card)) {
    card.buffAtk += 1; card.buffHp += 1; card.hp += 1;
    what += '; ' + card.def.name + ' arrives +1/+1';
  }
  GT.log(duel, '♪', 'RESONANCE ' + (tier >= 3 ? 'III' : 'II') + ' ' + suitDef.icon + ' ' + suitDef.name +
    ' — ' + who + ' ' + what + '!');
  const pos = side === duel.player ? GT.POS.playerHero : GT.POS.enemyHero;
  GT.floater(duel, pos.x, pos.y - 84, '♪ RESONANCE ' + suitDef.icon, suitDef.color, true);
  GT.burst(duel, pos.x, pos.y, suitDef.color, 22);
  if (GT.audio) GT.audio.play('spell');
};

// Interpret a card's fx script: parts joined with '+'.
GT.applyFx = function (duel, side, card, target) {
  const foe = GT.other(duel, side);
  for (const part of card.def.fx.split('+')) {
    const [verb, arg, scope] = part.split(':');
    const n = parseInt(arg, 10) || 0;
    if (verb === 'dmg') {
      if (scope === 'hero') GT.damageHero(duel, foe, n, 'spell');
      else if (scope === 'all') {
        for (const c of duel.player.board.slice()) if (c !== card) GT.damageCreature(duel, duel.player, c, n);
        for (const c of duel.enemy.board.slice()) if (c !== card) GT.damageCreature(duel, duel.enemy, c, n);
        GT.log(duel, '💥', 'The blast hits every creature for ' + n + '!');
      } else if (scope === 'all-enemy') {
        for (const c of foe.board.slice()) GT.damageCreature(duel, foe, c, n);
      } else if (target) {
        const owner = foe.board.includes(target) ? foe : side;
        GT.damageCreature(duel, owner, target, n);
      }
    } else if (verb === 'freeze' && target) {
      target.frozen = true;
      const pos = GT.creaturePos(duel, foe, target);
      GT.floater(duel, pos.x, pos.y - 44, '❄ FROZEN', '#9fd8ff', true);
      GT.log(duel, '❄️', target.def.name + ' is Frozen and will skip its attack.');
    } else if (verb === 'heal') GT.healHero(duel, side, n);
    else if (verb === 'draw') { for (let i = 0; i < n; i++) GT.drawCard(duel, side); GT.log(duel, '🃏', side.name.split(' —')[0] + ' draws ' + n + '.'); }
    else if (verb === 'buff' && target) {
      const [a, h] = arg.split('/').map(v => parseInt(v, 10) || 0);
      target.buffAtk += a; target.buffHp += h; target.hp += h;
      const pos = GT.creaturePos(duel, side, target);
      GT.floater(duel, pos.x, pos.y - 44, '+' + a + '/+' + h, '#7dff8a', true);
      GT.log(duel, '✨', target.def.name + ' gains +' + a + '/+' + h + '.');
    } else if (verb === 'summon') {
      if (side.board.length < 5) {
        const token = GT.instantiate(arg);
        token.sick = !token.kw.includes('Swift');
        side.board.push(token);
        GT.log(duel, '✨', token.def.name + ' joins the court!');
      }
    } else if (verb === 'destroy' && target) {
      GT.log(duel, '☄️', target.def.name + ' is destroyed outright!');
      GT.killCreature(duel, foe.board.includes(target) ? foe : side, target);
    } else if (verb === 'bounce' && target) {
      const owner = foe.board.includes(target) ? foe : side;
      owner.board.splice(owner.board.indexOf(target), 1);
      const fresh = GT.instantiate(target.id);
      if (owner.hand.length < 8) owner.hand.push(fresh); else owner.discard.push(target.id);
      GT.log(duel, '🌊', target.def.name + ' is swept back to hand!');
    } else if (verb === 'energy') { side.energy += n; GT.log(duel, '⚡', side.name.split(' —')[0] + ' gains ' + n + ' Energy.'); }
    else if (verb === 'shield') { side.shield += n; GT.log(duel, '🛡️', side.name.split(' —')[0] + ' gains ' + n + ' Shield.'); }
    else if (verb === 'discard') {
      if (foe.hand.length) {
        const i = Math.floor(duel.rng() * foe.hand.length);
        const lost = foe.hand.splice(i, 1)[0];
        foe.discard.push(lost.id);
        GT.log(duel, '🃏', foe.name.split(' —')[0] + ' discards ' + lost.def.name + '!');
      }
    } else if (verb === 'rally') {
      // Rally: every friendly creature gains +A/+H at once.
      const [a, h] = arg.split('/').map(v => parseInt(v, 10) || 0);
      for (const c of side.board) { c.buffAtk += a; c.buffHp += h; c.hp += h; }
      GT.log(duel, '🚩', side.name.split(' —')[0] + ' rallies: creatures gain +' + a + '/+' + h + '!');
      if (GT.audio) GT.audio.play('spell');
    } else if (verb === 'siphon') {
      // Siphon: drain Life from the enemy hero into your own.
      GT.damageHero(duel, foe, n, 'spell');
      GT.healHero(duel, side, n);
      GT.log(duel, '🩸', side.name.split(' —')[0] + ' siphons ' + n + ' Life!');
    } else if (verb === 'mendall') {
      for (const c of side.board) c.hp = Math.min(GT.effMaxHp(side, c), c.hp + n);
      GT.log(duel, '🌿', side.name.split(' —')[0] + ' mends every creature for ' + n + '.');
    } else if (verb === 'revive') {
      const fallen = side.discard.filter(id => GT.CARD_BY_ID[id].type === 'creature');
      if (fallen.length && side.board.length < 5) {
        fallen.sort((a, b) => GT.CARD_BY_ID[b].cost - GT.CARD_BY_ID[a].cost);
        const back = GT.instantiate(fallen[0]);
        back.sick = true;
        side.discard.splice(side.discard.indexOf(fallen[0]), 1);
        side.board.push(back);
        GT.log(duel, '🌅', back.def.name + ' returns from the deep!');
      } else GT.log(duel, '🌅', 'No fallen creature answers the call.');
    }
  }
};

// ---- combat ------------------------------------------------------------------
GT.canAttack = function (duel, side, creature) {
  return !duel.over && duel.phase === 'play' && GT.sideOf(duel, duel.active) === side &&
    !creature.sick && !creature.attacked && !creature.frozen && GT.effAtk(duel, side, creature) > 0;
};
// Legal attack targets: Guard creatures must be attacked first.
GT.attackTargets = function (duel, side) {
  const foe = GT.other(duel, side);
  const guards = foe.board.filter(c => c.kw.includes('Guard'));
  return guards.length ? guards.slice() : foe.board.slice();
};
GT.canHitHero = function (duel, side) {
  return !GT.other(duel, side).board.some(c => c.kw.includes('Guard'));
};

// attacker (on `side`) strikes target creature (or null = enemy hero).
GT.attack = function (duel, side, attacker, target) {
  const foe = GT.other(duel, side);
  attacker.attacked = true;
  const atk = GT.effAtk(duel, side, attacker);
  if (GT.audio) GT.audio.play('attack');
  if (!target) {
    GT.log(duel, '⚔️', attacker.def.name + ' strikes ' + foe.name.split(' —')[0] + ' for ' + atk + '!');
    GT.damageHero(duel, foe, atk, 'attack');
    if (attacker.kw.includes('Lifedrain')) GT.healHero(duel, side, atk);
    return;
  }
  const defAtk = GT.effAtk(duel, foe, target);
  GT.log(duel, '⚔️', attacker.def.name + ' (' + atk + ') attacks ' + target.def.name + ' (' + defAtk + '/' + target.hp + ').');
  // Splash wounds the neighbours of the target.
  if (attacker.kw.includes('Splash')) {
    const i = foe.board.indexOf(target);
    for (const j of [i - 1, i + 1]) {
      if (foe.board[j]) GT.damageCreature(duel, foe, foe.board[j], 1);
    }
  }
  const hpBefore = target.hp, shieldBefore = target.shieldUp;
  const venom = attacker.kw.includes('Venom') || side.relics.includes('relic-venomvial');
  const targetDied = GT.damageCreature(duel, foe, target, atk, { venom });
  if (attacker.kw.includes('Lifedrain')) GT.healHero(duel, side, atk);
  // Pierce: damage beyond the defender's Health spills onto its hero.
  if (attacker.kw.includes('Pierce') && targetDied && !shieldBefore && atk > hpBefore) {
    GT.log(duel, '🗡️', attacker.def.name + ' pierces through for ' + (atk - hpBefore) + '!');
    GT.damageHero(duel, foe, atk - hpBefore, 'pierce');
  }
  // Thorns: attacking a thorned creature wounds the attacker for 2.
  if (target.kw.includes('Thorns') && side.board.includes(attacker)) {
    GT.log(duel, '🌵', target.def.name + '’s Thorns wound ' + attacker.def.name + ' for 2.');
    GT.damageCreature(duel, side, attacker, 2);
  }
  // The defender strikes back (even if it died — simultaneous combat).
  if (defAtk > 0 && side.board.includes(attacker)) {
    GT.damageCreature(duel, side, attacker, defAtk, { venom: target.kw.includes('Venom') });
    if (target.kw.includes('Lifedrain') && !targetDied) GT.healHero(duel, foe, defAtk);
  }
  GT.checkEnd(duel);
};

// ---- end of duel ---------------------------------------------------------------
GT.checkEnd = function (duel) {
  if (duel.over) return;
  if (duel.enemy.hp <= 0 && duel.player.hp > 0) GT.finishDuel(duel, true);
  else if (duel.player.hp <= 0) GT.finishDuel(duel, false);
};
GT.finishDuel = function (duel, playerWon) {
  duel.over = true;
  duel.winner = playerWon ? 'player' : 'enemy';
  duel.phase = 'over';
  duel.selected = null; duel.targeting = null;
  GT.log(duel, playerWon ? '🏆' : '💀', playerWon ? 'VICTORY! ' + duel.foe.name + ' yields the court.' : 'DEFEAT. ' + duel.foe.name + ' keeps the court… this time.');
  if (GT.audio) GT.audio.play(playerWon ? 'win' : 'lose');
  const pos = playerWon ? GT.POS.enemyHero : GT.POS.playerHero;
  GT.burst(duel, pos.x, pos.y, playerWon ? '#ffd94d' : '#ff5a5a', 60);
  duel.shake = 12;
};
