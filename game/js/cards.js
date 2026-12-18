// Gilded Tide — Duels of the Sunken Court
// cards.js — the full card pool, suits, opponents, relics and starter decks.
//
// The Sunken Court sank with its four guilds still arguing over the throne.
// Every duelist fights with a deck sworn to the four suits:
//   Ember (fire, aggression, burn)   Tide (water, draw, control)
//   Thorn (nature, guard, venom)     Star  (light, shield, lifedrain)
// Cards are plain data. `fx` is a small effect script the engine interprets:
//   dmg:N[:target|all|hero]  heal:N  draw:N  buff:A/H  summon:id  freeze
//   destroy  drain:N  shield:N  energy:N  splash:N  discard:N  revive
// Keywords: Guard (must be attacked first), Swift (attacks at once),
// Venom (destroys any creature it wounds), Lifedrain (heals your hero),
// Shield (ignores the first wound), Splash (wounds neighbours too).
'use strict';

window.GT = window.GT || {};
var GT = window.GT;

GT.SUITS = {
  ember: { name: 'Ember', icon: '🔥', glyph: '▲', color: '#ff7a3c', deep: '#7a2410', pale: '#ffd9b0', motto: 'Burn first, apologise never.' },
  tide:  { name: 'Tide',  icon: '🌊', glyph: '≈', color: '#38b6e8', deep: '#0d3d63', pale: '#c4ecff', motto: 'The sea always collects.' },
  thorn: { name: 'Thorn', icon: '🌿', glyph: '✿', color: '#5fce62', deep: '#1d4d1e', pale: '#d2f5c8', motto: 'Every rose keeps a knife.' },
  star:  { name: 'Star',  icon: '✦',  glyph: '✦', color: '#ffd94d', deep: '#6b4d08', pale: '#fff3c0', motto: 'Light is just fire that waited.' },
  court: { name: 'Court', icon: '👑', glyph: '♛', color: '#d8b4fe', deep: '#3b1d63', pale: '#efe0ff', motto: 'The throne remembers.' },
};

// id, name, suit, type, cost, atk, hp, keywords, fx, rarity, text, flavour
function C(id, name, suit, type, cost, atk, hp, kw, fx, rarity, text, flavour) {
  return { id, name, suit, type, cost, atk: atk || 0, hp: hp || 0, kw: kw || [], fx: fx || '', rarity, text, flavour: flavour || '' };
}

GT.CARDS = [
  // ---- Ember: aggression and burn -------------------------------------
  C('ember-sprite', 'Ember Sprite', 'ember', 'creature', 1, 2, 1, ['Swift'], '', 'common', 'Swift — attacks the turn it arrives.', 'It giggles while your curtains catch.'),
  C('cinder-imp', 'Cinder Imp', 'ember', 'creature', 2, 3, 2, [], 'dmg:1:hero', 'common', 'Arrival: deal 1 damage to the enemy hero.', 'Small. Warm. Extremely rude.'),
  C('ash-hound', 'Ash Hound', 'ember', 'creature', 3, 4, 3, ['Swift'], '', 'common', 'Swift.', 'It fetches bones. Sometimes still attached.'),
  C('magma-brute', 'Magma Brute', 'ember', 'creature', 5, 6, 5, ['Splash'], '', 'rare', 'Splash — wounds neighbours for 1.', 'A walking argument against wooden floors.'),
  C('pyre-knight', 'Pyre Knight', 'ember', 'creature', 4, 4, 4, ['Guard'], 'dmg:2:target', 'rare', 'Guard. Arrival: deal 2 damage to a creature.', 'His oath is short: “Burn.”'),
  C('phoenix-warden', 'Phoenix Warden', 'ember', 'creature', 7, 7, 6, ['Swift', 'Lifedrain'], 'summon:ember-sprite', 'legendary', 'Swift, Lifedrain. Arrival: summon an Ember Sprite.', 'Death is merely her intermission.'),
  C('spark-bolt', 'Spark Bolt', 'ember', 'spell', 1, 0, 0, [], 'dmg:2:target', 'common', 'Deal 2 damage to a creature.', 'Court etiquette, Ember style.'),
  C('firestorm', 'Sunken Firestorm', 'ember', 'spell', 6, 0, 0, [], 'dmg:4:all', 'epic', 'Deal 4 damage to ALL creatures.', 'Yes, underwater. No, nobody knows how.'),
  C('kindle', 'Kindle the Court', 'ember', 'spell', 2, 0, 0, [], 'buff:2/0', 'common', 'Give a friendly creature +2/+0.', 'Encouragement, at 900 degrees.'),
  C('ember-crown', 'Crown of Cinders', 'ember', 'relic', 3, 0, 0, [], 'relic:ember', 'rare', 'Relic: your creatures have +1 Attack.', 'It fits everyone. Briefly.'),

  // ---- Tide: draw, freeze, control ------------------------------------
  C('reef-scout', 'Reef Scout', 'tide', 'creature', 1, 1, 2, [], 'draw:1', 'common', 'Arrival: draw a card.', 'She has seen the bottom. Twice.'),
  C('tidecaller', 'Tidecaller Adept', 'tide', 'creature', 3, 2, 4, [], 'freeze', 'common', 'Arrival: Freeze an enemy creature.', 'The tide obeys. Mostly.'),
  C('coral-golem', 'Coral Golem', 'tide', 'creature', 4, 3, 7, ['Guard'], '', 'common', 'Guard.', 'Built from a reef and a grudge.'),
  C('abyss-serpent', 'Abyss Serpent', 'tide', 'creature', 6, 6, 7, ['Venom'], '', 'rare', 'Venom — destroys any creature it wounds.', 'The court feeds it diplomats.'),
  C('pearl-oracle', 'Pearl Oracle', 'tide', 'creature', 4, 3, 5, [], 'draw:2', 'rare', 'Arrival: draw 2 cards.', 'She reads futures in oyster shells.'),
  C('leviathan', 'Court Leviathan', 'tide', 'creature', 9, 9, 10, ['Guard', 'Splash'], 'dmg:2:all', 'legendary', 'Guard, Splash. Arrival: deal 2 damage to all other creatures.', 'The throne room is its aquarium now.'),
  C('frost-lance', 'Frost Lance', 'tide', 'spell', 2, 0, 0, [], 'dmg:3:target+freeze', 'common', 'Deal 3 damage to a creature and Freeze it.', 'Cold enough to stop an argument.'),
  C('undertow', 'Undertow', 'tide', 'spell', 3, 0, 0, [], 'bounce', 'rare', 'Return an enemy creature to its owner’s hand.', 'The sea gives back what it owes.'),
  C('deep-insight', 'Deep Insight', 'tide', 'spell', 3, 0, 0, [], 'draw:3', 'rare', 'Draw 3 cards.', 'Stare into the abyss; take notes.'),
  C('tide-pearl', 'Pearl of Tides', 'tide', 'relic', 3, 0, 0, [], 'relic:tide', 'rare', 'Relic: draw an extra card each turn.', 'It hums when the moon is near.'),

  // ---- Thorn: guard, venom, growth ------------------------------------
  C('thorn-sprout', 'Thorn Sprout', 'thorn', 'creature', 1, 1, 3, ['Guard'], '', 'common', 'Guard.', 'Adorable. Armed.'),
  C('briar-wolf', 'Briar Wolf', 'thorn', 'creature', 2, 3, 2, ['Venom'], '', 'common', 'Venom.', 'Its bite is worse than its bark. Both bad.'),
  C('grove-keeper', 'Grove Keeper', 'thorn', 'creature', 3, 2, 5, ['Guard', 'Lifedrain'], '', 'common', 'Guard, Lifedrain.', 'He waters the court with patience.'),
  C('venom-dancer', 'Venom Dancer', 'thorn', 'creature', 4, 4, 3, ['Swift', 'Venom'], '', 'rare', 'Swift, Venom.', 'Every step is a duel. Every duel, a funeral.'),
  C('elder-treant', 'Elder Treant', 'thorn', 'creature', 7, 6, 9, ['Guard'], 'heal:5', 'epic', 'Guard. Arrival: heal your hero for 5.', 'Older than the court. Older than the sea over it.'),
  C('rose-queen', 'The Rose Queen', 'thorn', 'creature', 8, 7, 8, ['Guard', 'Lifedrain'], 'summon:thorn-sprout+summon:thorn-sprout', 'legendary', 'Guard, Lifedrain. Arrival: summon two Thorn Sprouts.', 'She never lost the throne. She planted it.'),
  C('thorn-volley', 'Thorn Volley', 'thorn', 'spell', 3, 0, 0, [], 'dmg:2:all-enemy', 'common', 'Deal 2 damage to all enemy creatures.', 'A bouquet, weaponised.'),
  C('wild-growth', 'Wild Growth', 'thorn', 'spell', 2, 0, 0, [], 'buff:2/3', 'common', 'Give a friendly creature +2/+3.', 'Photosynthesis, but make it fashion.'),
  C('regrowth', 'Regrowth', 'thorn', 'spell', 4, 0, 0, [], 'heal:8+draw:1', 'rare', 'Heal your hero for 8. Draw a card.', 'The garden forgives. Eventually.'),
  C('briar-circlet', 'Briar Circlet', 'thorn', 'relic', 3, 0, 0, [], 'relic:thorn', 'rare', 'Relic: your creatures have +0/+2.', 'Beauty is pain. Literally, here.'),

  // ---- Star: shield, lifedrain, radiance ------------------------------
  C('star-acolyte', 'Star Acolyte', 'star', 'creature', 2, 2, 3, ['Shield'], '', 'common', 'Shield — ignores the first wound.', 'Faith makes excellent armour.'),
  C('dawn-lancer', 'Dawn Lancer', 'star', 'creature', 3, 4, 2, ['Swift', 'Shield'], '', 'common', 'Swift, Shield.', 'Arrives with the sunrise and a spear.'),
  C('gilded-sentinel', 'Gilded Sentinel', 'star', 'creature', 5, 4, 7, ['Guard', 'Shield'], '', 'rare', 'Guard, Shield.', 'Solid gold. Solid opinions.'),
  C('seraph', 'Seraph of the Deep', 'star', 'creature', 8, 8, 8, ['Shield', 'Lifedrain'], 'heal:6', 'legendary', 'Shield, Lifedrain. Arrival: heal your hero for 6.', 'Even angels learned to swim.'),
  C('comet-rider', 'Comet Rider', 'star', 'creature', 5, 5, 4, ['Swift'], 'dmg:2:hero', 'rare', 'Swift. Arrival: deal 2 damage to the enemy hero.', 'Delivery in one turn or it’s free.'),
  C('starlight-mend', 'Starlight Mend', 'star', 'spell', 2, 0, 0, [], 'heal:6', 'common', 'Heal your hero for 6.', 'Bottled moonlight, court vintage.'),
  C('nova', 'Court Nova', 'star', 'spell', 5, 0, 0, [], 'dmg:5:target', 'rare', 'Deal 5 damage to a creature.', 'A star, briefly, indoors.'),
  C('blessing', 'Gilded Blessing', 'star', 'spell', 3, 0, 0, [], 'buff:3/3', 'rare', 'Give a friendly creature +3/+3.', 'The court’s favourite compliment.'),
  C('aegis', 'Aegis of Dawn', 'star', 'relic', 3, 0, 0, [], 'relic:star', 'rare', 'Relic: your hero takes 1 less damage.', 'Sunrise, worn as a shield.'),
  C('fallen-star', 'Fallen Star', 'star', 'spell', 7, 0, 0, [], 'destroy+draw:1', 'epic', 'Destroy a creature. Draw a card.', 'Make a wish. Someone else’s ends.'),

  // ---- Court: neutral intrigue ----------------------------------------
  C('court-spy', 'Court Spy', 'court', 'creature', 2, 2, 2, ['Swift'], 'draw:1', 'common', 'Swift. Arrival: draw a card.', 'She knows where every body is buried. She buried half.'),
  C('gilded-duelist', 'Gilded Duelist', 'court', 'creature', 4, 5, 4, [], '', 'common', 'A plain, honest, terrifying blade.', 'Undefeated. Unbearable.'),
  C('sunken-jester', 'Sunken Jester', 'court', 'creature', 3, 3, 3, [], 'discard:1', 'rare', 'Arrival: the enemy discards a random card.', 'His jokes are lethal. So is he.'),
  C('throne-guard', 'Throne Guard', 'court', 'creature', 6, 5, 8, ['Guard'], '', 'rare', 'Guard.', 'Still guarding. Nobody told him.'),
  C('usurper', 'The Usurper', 'court', 'creature', 8, 8, 7, ['Swift'], 'dmg:3:hero', 'epic', 'Swift. Arrival: deal 3 damage to the enemy hero.', 'Every court has one. Ours has three.'),
  C('royal-decree', 'Royal Decree', 'court', 'spell', 4, 0, 0, [], 'energy:2+draw:1', 'rare', 'Gain 2 Energy this turn. Draw a card.', 'Signed in gold. Enforced in steel.'),
  C('treasure-vault', 'Treasure Vault', 'court', 'spell', 1, 0, 0, [], 'energy:1+shield:4', 'common', 'Gain 1 Energy. Your hero gains 4 Shield.', 'The court’s savings account. Guarded by eels.'),
  C('second-wind', 'Second Wind', 'court', 'spell', 3, 0, 0, [], 'revive', 'epic', 'Revive your strongest fallen creature.', 'The court refuses to stay dead.'),

  // ---- v2 expansion: the Resonance Court (8 new cards, 56 total) -------
  // These eight were added with the Resonance system: same-suit chains in
  // one turn trigger suit bonuses, and three of a suit on board grant +1
  // Attack. The new legendaries anchor Ember and Tide resonance decks.
  C('kiln-golem', 'Kiln Golem', 'ember', 'creature', 4, 3, 6, ['Guard', 'Shield'], '', 'rare', 'Guard, Shield. Its belly is a working furnace.', 'Do not hug. Do not even wave near it.'),
  C('solar-drake', 'Solar Drake of Ashes', 'ember', 'creature', 8, 8, 7, ['Swift', 'Splash'], 'dmg:2:all-enemy', 'legendary', 'Swift, Splash. Arrival: deal 2 damage to all enemy creatures.', 'It nests in the sun. The sun has filed a complaint.'),
  C('moonpool-mirror', 'Moonpool Mirror', 'tide', 'spell', 2, 0, 0, [], 'draw:2+shield:3', 'rare', 'Draw 2 cards. Your hero gains 3 Shield.', 'It shows the moon you deserve, not the one you have.'),
  C('tidal-matriarch', 'Tidal Matriarch', 'tide', 'creature', 8, 7, 9, ['Guard', 'Lifedrain'], 'draw:2+heal:4', 'legendary', 'Guard, Lifedrain. Arrival: draw 2 cards and heal your hero for 4.', 'Every tide in the court asks her permission first.'),
  C('stag-of-the-hollow', 'Stag of the Hollow', 'thorn', 'creature', 5, 5, 6, ['Guard'], 'summon:thorn-sprout', 'epic', 'Guard. Arrival: summon a Thorn Sprout.', 'Its heart is a lantern. Lost duelists follow it home.'),
  C('oracle-of-eclipses', 'Oracle of Eclipses', 'star', 'creature', 4, 3, 5, ['Shield'], 'freeze', 'rare', 'Shield. Arrival: Freeze an enemy creature.', 'She predicted this duel. She is being polite about it.'),
  C('cometfall-salvo', 'Cometfall Salvo', 'star', 'spell', 4, 0, 0, [], 'dmg:3:all-enemy', 'epic', 'Deal 3 damage to all enemy creatures.', 'The court ordered fireworks. The sky over-delivered.'),
  C('masquerade', 'Masquerade of Knives', 'court', 'spell', 3, 0, 0, [], 'discard:1+draw:2', 'epic', 'The enemy discards a random card. Draw 2 cards.', 'Everyone is smiling. Check your pockets.'),
];

GT.CARD_BY_ID = {};
for (const c of GT.CARDS) GT.CARD_BY_ID[c.id] = c;

// Rarity colours used by every card frame in the game.
GT.RARITY = {
  common:    { name: 'Common',    color: '#b8c4cc', gem: '#dfe9ee' },
  rare:      { name: 'Rare',      color: '#4db2ff', gem: '#9fd8ff' },
  epic:      { name: 'Epic',      color: '#c07bff', gem: '#e0b8ff' },
  legendary: { name: 'Legendary', color: '#ffb02e', gem: '#ffe08a' },
};

// The campaign ladder: eight duelists of the Sunken Court, weakest first.
// `deck` lists card ids; the engine pads/trims to a full deck per difficulty.
GT.OPPONENTS = [
  { id: 'pip', name: 'Pip the Page', title: 'Keeper of Teacups', suit: 'tide', hp: 20, skill: 0,
    hue: '#38b6e8', face: 'page', taunt: 'I-I practised all week! Please be gentle…',
    winLine: 'You duel like the old captains!', loseLine: 'Did… did I actually win?!',
    deck: ['reef-scout','reef-scout','thorn-sprout','thorn-sprout','star-acolyte','star-acolyte','court-spy','court-spy','spark-bolt','spark-bolt','briar-wolf','briar-wolf','tidecaller','grove-keeper','starlight-mend','kindle','treasure-vault','ash-hound','dawn-lancer','coral-golem'] },
  { id: 'marisol', name: 'Marisol Ember', title: 'Duelist of the Hearth', suit: 'ember', hp: 24, skill: 1,
    hue: '#ff7a3c', face: 'flame', taunt: 'Hope you brought water, darling. You’ll need it for the burns.',
    winLine: 'Ha! Finally, someone worth burning.', loseLine: 'Too slow. The fire always wins.',
    deck: ['ember-sprite','ember-sprite','cinder-imp','cinder-imp','ash-hound','ash-hound','spark-bolt','spark-bolt','kindle','kindle','pyre-knight','pyre-knight','magma-brute','kiln-golem','court-spy','gilded-duelist','treasure-vault','royal-decree','firestorm','phoenix-warden','solar-drake'] },
  { id: 'bramble', name: 'Old Bramble', title: 'Gardener of Graves', suit: 'thorn', hp: 26, skill: 1,
    hue: '#5fce62', face: 'elder', taunt: 'Mind the thorns, sprout. They mind you.',
    winLine: 'Hmph. You’d make a fine treant.', loseLine: 'Compost. As expected.',
    deck: ['thorn-sprout','thorn-sprout','briar-wolf','briar-wolf','grove-keeper','grove-keeper','wild-growth','wild-growth','venom-dancer','venom-dancer','thorn-volley','thorn-volley','regrowth','coral-golem','throne-guard','elder-treant','briar-circlet','star-acolyte','gilded-duelist','rose-queen'] },
  { id: 'oriel', name: 'Sister Oriel', title: 'Voice of the Dawn', suit: 'star', hp: 28, skill: 2,
    hue: '#ffd94d', face: 'seraph', taunt: 'The light has already judged you. I merely deliver it.',
    winLine: 'The dawn… dims. For now.', loseLine: 'Kneel. The light is merciful.',
    deck: ['star-acolyte','star-acolyte','dawn-lancer','dawn-lancer','gilded-sentinel','gilded-sentinel','blessing','blessing','starlight-mend','starlight-mend','oracle-of-eclipses','nova','nova','comet-rider','cometfall-salvo','aegis','grove-keeper','throne-guard','fallen-star','seraph','royal-decree'] },
  { id: 'vesk', name: 'Captain Vesk', title: 'Admiral of the Drowned Fleet', suit: 'tide', hp: 30, skill: 2,
    hue: '#38b6e8', face: 'captain', taunt: 'My fleet sank once. It learned. Have you?',
    winLine: 'A fine broadside. The fleet salutes you.', loseLine: 'Another wreck for my collection.',
    deck: ['reef-scout','reef-scout','tidecaller','tidecaller','coral-golem','coral-golem','pearl-oracle','pearl-oracle','frost-lance','frost-lance','undertow','deep-insight','moonpool-mirror','abyss-serpent','abyss-serpent','tide-pearl','sunken-jester','throne-guard','leviathan','tidal-matriarch','royal-decree','second-wind'] },
  { id: 'jester', name: 'The Sunken Jester', title: 'Fool of the Flooded Throne', suit: 'court', hp: 30, skill: 3,
    hue: '#d8b4fe', face: 'jester', taunt: 'Knock knock. Who’s there? Your funeral. Ha!',
    winLine: 'The punchline… was me all along!', loseLine: 'And the crowd goes mild!',
    deck: ['court-spy','court-spy','sunken-jester','sunken-jester','gilded-duelist','gilded-duelist','ember-sprite','venom-dancer','dawn-lancer','spark-bolt','frost-lance','undertow','masquerade','royal-decree','royal-decree','usurper','treasure-vault','treasure-vault','second-wind','fallen-star','comet-rider'] },
  { id: 'rose', name: 'The Rose Queen', title: 'Sovereign of Thorns', suit: 'thorn', hp: 34, skill: 3,
    hue: '#ff6b9d', face: 'queen', taunt: 'You may approach the throne. Bleeding is traditional.',
    winLine: 'Take the crown, then. It bites.', loseLine: 'The garden accepts your tribute.',
    deck: ['thorn-sprout','thorn-sprout','briar-wolf','grove-keeper','grove-keeper','venom-dancer','venom-dancer','wild-growth','thorn-volley','regrowth','stag-of-the-hollow','elder-treant','elder-treant','briar-circlet','gilded-sentinel','throne-guard','rose-queen','blessing','nova','second-wind','starlight-mend'] },
  { id: 'usurper-king', name: 'King Aurel, the Usurper', title: 'Tyrant of the Sunken Court', suit: 'court', hp: 40, skill: 4, boss: true,
    hue: '#ffb02e', face: 'king', taunt: 'I drowned a kingdom to keep this throne. What is one more duelist?',
    winLine: 'The tide… takes… everything…', loseLine: 'The court endures. You do not.',
    deck: ['ember-sprite','court-spy','cinder-imp','dawn-lancer','pyre-knight','gilded-duelist','comet-rider','magma-brute','kiln-golem','gilded-sentinel','throne-guard','usurper','usurper','firestorm','cometfall-salvo','masquerade','nova','fallen-star','phoenix-warden','solar-drake','seraph','leviathan','tidal-matriarch','royal-decree','second-wind'] },
];

// Relics offered as campaign rewards / shop stock (persistent duel effects).
GT.RELICS = [
  { id: 'relic-ember', name: 'Crown of Cinders', suit: 'ember', price: 90, text: 'Your creatures have +1 Attack.', icon: '👑' },
  { id: 'relic-tide', name: 'Pearl of Tides', suit: 'tide', price: 90, text: 'Draw an extra card each turn.', icon: '🔮' },
  { id: 'relic-thorn', name: 'Briar Circlet', suit: 'thorn', price: 80, text: 'Your creatures have +0/+2.', icon: '🌿' },
  { id: 'relic-star', name: 'Aegis of Dawn', suit: 'star', price: 80, text: 'Your hero takes 1 less damage.', icon: '🛡️' },
  { id: 'relic-vault', name: 'Gilded Vault', suit: 'court', price: 70, text: 'Start each duel with +1 Energy crystal.', icon: '💰' },
  { id: 'relic-heart', name: 'Heart of the Court', suit: 'court', price: 70, text: '+6 maximum Life in every duel.', icon: '❤️' },
  { id: 'relic-lens', name: 'Oracle’s Lens', suit: 'tide', price: 60, text: 'Start each duel with an extra card.', icon: '🔭' },
  { id: 'relic-fang', name: 'Serpent Fang', suit: 'thorn', price: 85, text: 'Your hero deals 1 damage when struck.', icon: '🐍' },
];

// The player's starting collection deck (20 cards, all four suits).
GT.STARTER_DECK = [
  'ember-sprite','cinder-imp','ash-hound','spark-bolt','kindle',
  'reef-scout','tidecaller','coral-golem','frost-lance',
  'thorn-sprout','briar-wolf','grove-keeper','wild-growth',
  'star-acolyte','dawn-lancer','starlight-mend',
  'court-spy','gilded-duelist','treasure-vault','pyre-knight',
];

// A balanced 26-card deck for Quick Duel / Daily Duel (incl. v2 cards).
GT.QUICK_DECK = GT.STARTER_DECK.concat(['pearl-oracle', 'venom-dancer', 'gilded-sentinel', 'nova', 'kiln-golem', 'oracle-of-eclipses']);

// Keyword explanations for the Codex / How to Play.
GT.KEYWORDS = [
  ['Guard', 'Enemies must attack this creature before your hero or other creatures.'],
  ['Swift', 'Can attack the turn it is played.'],
  ['Venom', 'Destroys any creature it wounds, whatever its Health.'],
  ['Lifedrain', 'Damage it deals heals your hero for the same amount.'],
  ['Shield', 'Ignores the first wound it would take, then the Shield breaks.'],
  ['Splash', 'Also wounds the creatures beside its target for 1.'],
  ['Freeze', 'A frozen creature skips its next attack.'],
  ['Fatigue', 'Drawing from an empty deck wounds your hero, worse each time.'],
  ['Resonance', 'Play 2+ cards of one suit in a turn for a suit bonus; 3 of a suit on board grants +1 Attack. Court is wild.'],
];
