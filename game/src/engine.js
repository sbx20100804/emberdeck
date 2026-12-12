// engine.js — EMBERDECK run state and rules: seeded RNG, the branching
// spire map, turn-based card combat, rewards, shops, rests and events.
// The UI renders from S and drains S.events for animation and sound.

import { CARDS, CARD_BY_ID, STARTER_DECK, REWARD_POOL, RELICS, RELIC_BY_ID, POTION_BY_ID } from './cards.js';
import { FOE_BY_ID, ENCOUNTERS, ELITES, BOSS, EVENTS } from './foes.js';

export const FLOORS = 15;          // rows 0..14, the boss waits on row 14
export const COLS = 7;
export const ASCENSIONS = [
  { name: 'Ember I', desc: 'The climb as it was meant to be.', hpMul: 1, dmgAdd: 0, startHp: 84, scoreMul: 1 },
  { name: 'Ember II', desc: 'Foes are hardier and hit harder. +25% score.', hpMul: 1.14, dmgAdd: 1, startHp: 84, scoreMul: 1.25 },
  { name: 'Ember III', desc: 'The spire is cruel. Start hurt, foes brutal. +60% score.', hpMul: 1.28, dmgAdd: 2, startHp: 72, scoreMul: 1.6 },
];

export const S = {
  screen: 'title', seed: 1, ascension: 0, rng: Math.random,
  hp: 75, maxHp: 75, gold: 75, deck: [], relics: [], potions: [null, null, null],
  map: [], pos: null, currentNode: null, combat: null, reward: null,
  shop: null, event: null, events: [], log: [], over: null,
  stats: { kills: 0, elites: 0, floors: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
  removeCost: 75, featherUsed: false,
};

let uidCounter = 1;
const uid = () => uidCounter++;

// ---------- seeded RNG (mulberry32) ----------
export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const ri = (lo, hi) => lo + Math.floor(S.rng() * (hi - lo + 1));       // inclusive int
const pick = arr => arr[Math.floor(S.rng() * arr.length)];
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(S.rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
export const hasRelic = id => S.relics.includes(id);
export const actOf = floor => Math.min(2, Math.floor(floor / 5));
const emit = ev => S.events.push(ev);
function log(text) { S.log.unshift(text); S.log = S.log.slice(0, 5); emit({ t: 'log', text }); }

// ---------- run setup ----------
export function newRun(seed, ascension) {
  const asc = ASCENSIONS[ascension] || ASCENSIONS[0];
  S.seed = seed; S.ascension = ascension; S.rng = makeRng(seed);
  S.maxHp = 84; S.hp = asc.startHp; S.gold = 99;
  S.deck = STARTER_DECK.map(id => ({ id, up: false, uid: uid() }));
  S.relics = ['ember-charm'];
  S.potions = ['fire', 'block', null];
  S.pos = null; S.currentNode = null; S.combat = null; S.reward = null;
  S.shop = null; S.event = null; S.over = null; S.log = []; S.events = [];
  S.stats = { kills: 0, elites: 0, floors: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 };
  S.removeCost = 75; S.featherUsed = false;
  S.map = genMap();
  S.screen = 'map';
}

// ---------- the spire map ----------
function genMap() {
  let rows;
  do {
    rows = Array.from({ length: FLOORS }, () => new Map());
    for (let path = 0; path < 6; path++) {
      let c = ri(0, COLS - 1);
      for (let r = 0; r < FLOORS - 1; r++) {
        if (!rows[r].has(c)) rows[r].set(c, { r, c, type: 'battle', edges: new Set(), visited: false });
        const nc = Math.max(0, Math.min(COLS - 1, c + ri(-1, 1)));
        rows[r].get(c).edges.add(nc);
        c = nc;
      }
      rows[FLOORS - 2].forEach(n => n.edges = new Set([3]));
    }
    rows[FLOORS - 1].set(3, { r: FLOORS - 1, c: 3, type: 'boss', edges: new Set(), visited: false });
  } while (rows[0].size < 3 || rows.slice(1, FLOORS - 1).some(r => r.size < 2));

  const out = rows.map(m => [...m.values()].sort((a, b) => a.c - b.c)
    .map(n => ({ ...n, edges: [...n.edges].sort((a, b) => a - b) })));

  for (const row of out) for (const n of row) {
    if (n.r === 0) n.type = 'battle';
    else if (n.r === FLOORS - 1) n.type = 'boss';
    else if (n.r === FLOORS - 2) n.type = S.rng() < 0.65 ? 'rest' : 'shop';
    else {
      const roll = S.rng();
      if (n.r >= 3 && roll < 0.12) n.type = 'elite';
      else if (roll < 0.27) n.type = 'event';
      else if (n.r >= 2 && roll < 0.38) n.type = 'rest';
      else if (n.r >= 2 && roll < 0.47) n.type = 'shop';
      else n.type = 'battle';
    }
  }
  // No two rests stacked in one column; guarantee a fair spread of services.
  for (let r = 2; r < FLOORS - 2; r++) for (const n of out[r]) {
    if (n.type === 'rest' && out[r - 1].some(p => p.c === n.c && p.type === 'rest')) n.type = 'battle';
  }
  const flat = out.flat().filter(n => n.r > 0 && n.r < FLOORS - 2);
  const ensure = (type, count, minRow) => {
    let have = flat.filter(n => n.type === type).length;
    const cands = shuffle(flat.filter(n => n.type === 'battle' && n.r >= minRow));
    while (have < count && cands.length) { cands.pop().type = type; have++; }
  };
  ensure('shop', 2, 2); ensure('rest', 4, 2); ensure('elite', 2, 3); ensure('event', 3, 1);
  return out;
}

export function reachable() {
  if (!S.pos) return S.map[0];
  const cur = S.map[S.pos.r].find(n => n.c === S.pos.c);
  if (!cur || S.pos.r >= FLOORS - 1) return [];
  return S.map[S.pos.r + 1].filter(n => cur.edges.includes(n.c));
}

export function enterNode(node) {
  S.pos = { r: node.r, c: node.c };
  S.currentNode = node;
  node.visited = true;
  S.stats.floors = Math.max(S.stats.floors, node.r + 1);
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(node.type);
  else if (node.type === 'rest') S.screen = 'rest';
  else if (node.type === 'shop') { S.shop = genShop(); S.screen = 'shop'; }
  else if (node.type === 'event') { S.event = { def: pick(EVENTS), result: null }; S.screen = 'event'; }
}
export function backToMap() { S.screen = 'map'; S.combat = null; S.reward = null; }

// ---------- combat ----------
function makeFoe(id) {
  const def = FOE_BY_ID[id];
  const asc = ASCENSIONS[S.ascension];
  const floorScale = 1 + (S.currentNode ? S.currentNode.r : 0) * 0.004;
  const hp = Math.round(ri(def.hp[0], def.hp[1]) * asc.hpMul * floorScale);
  return {
    uid: uid(), defId: id, name: def.name, art: def.art, hue: def.hue,
    hp, maxHp: hp, block: 0, status: {}, intent: null, lastMove: null, charged: false, turnCount: 0,
  };
}

export function startCombat(kind) {
  const act = actOf(S.currentNode ? S.currentNode.r : 0);
  const ids = kind === 'boss' ? BOSS : kind === 'elite' ? pick(ELITES) : pick(ENCOUNTERS[act]);
  const drawPile = shuffle(S.deck.map(c => ({ ...c })));
  S.combat = {
    kind, foes: ids.map(makeFoe), hand: [], drawPile, discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, pBlock: 0, pStatus: {}, turn: 0, playedThisTurn: 0, busy: false,
  };
  if (hasRelic('whetstone')) S.combat.pStatus.strength = 1;
  if (hasRelic('stone-heart')) S.combat.pStatus.dexterity = 1;
  if (hasRelic('spiked-pauldron')) S.combat.pStatus.thorns = 2;
  if (hasRelic('ashen-idol')) S.combat.pBlock = 8;
  if (hasRelic('vial-of-sparks')) for (const f of S.combat.foes) f.status.burn = 3;
  S.log = [];
  log(kind === 'boss' ? 'The Mother of Cinders rises.' :
      kind === 'elite' ? 'A dreadful presence blocks the stair.' : 'Enemies approach!');
  S.screen = 'combat';
  for (const f of S.combat.foes) chooseIntent(f);
  startPlayerTurn(true);
}

function chooseIntent(foe) {
  const def = FOE_BY_ID[foe.defId];
  let moves = def.moves;
  if (foe.charged) {
    const big = moves.find(m => m.afterCharge);
    if (big) { foe.intent = big; foe.charged = false; return; }
  }
  moves = moves.filter(m => !m.afterCharge);
  if (foe.turnCount === 0) {
    const first = moves.find(m => m.first);
    if (first) { foe.intent = first; return; }
  }
  moves = moves.filter(m => !m.first);
  let pool = moves.filter(m => m !== foe.lastMove || S.rng() < 0.35);
  if (!pool.length) pool = moves;
  const total = pool.reduce((s, m) => s + (m.w || 1), 0);
  let roll = S.rng() * total;
  for (const m of pool) { roll -= (m.w || 1); if (roll <= 0) { foe.intent = m; return; } }
  foe.intent = pool[pool.length - 1];
}

// Effective damage one hit of an intent will deal right now (for display).
export function intentDamage(foe) {
  const m = foe.intent;
  if (!m || (m.kind !== 'attack' && m.kind !== 'attackDebuff')) return 0;
  let dmg = m.dmg + (foe.status.strength || 0) + ASCENSIONS[S.ascension].dmgAdd;
  if (foe.status.weak) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}

function drawCards(n) {
  const cb = S.combat;
  for (let i = 0; i < n; i++) {
    if (cb.hand.length >= 10) return;
    if (!cb.drawPile.length) {
      if (!cb.discard.length) return;
      cb.drawPile = shuffle(cb.discard); cb.discard = [];
      log('Discard shuffled into draw pile.');
    }
    cb.hand.push(cb.drawPile.pop());
  }
}

function startPlayerTurn(first = false) {
  const cb = S.combat;
  cb.turn++;
  cb.playedThisTurn = 0;
  cb.pBlock = 0;
  // Burn bites before anything else.
  if (cb.pStatus.burn) {
    hurtPlayer(cb.pStatus.burn, true);
    cb.pStatus.burn--;
    if (S.hp <= 0) return;
  }
  if (cb.pStatus.veil) cb.pBlock += cb.pStatus.veil;
  if (cb.pStatus.regen) healPlayer(cb.pStatus.regen);
  cb.energy = cb.maxEnergy + (cb.pStatus.kindling || 0);
  if (first && hasRelic('ember-charm')) cb.energy += 1;
  let draw = 5 + (cb.pStatus.rhythm || 0);
  if (first && hasRelic('lantern-oil')) draw += 2;
  drawCards(draw);
  emit({ t: 'banner', text: first ? 'FIGHT!' : 'YOUR TURN' });
  emit({ t: 'sound', name: 'turn' });
}

// --- damage plumbing ---
function hurtFoe(foe, raw, fromCard = true) {
  if (!foe || foe.hp <= 0) return 0;
  let dmg = raw;
  if (fromCard) {
    dmg += S.combat.pStatus.strength || 0;
    if (S.combat.pStatus.weak) dmg = Math.floor(dmg * 0.75);
  }
  if (foe.status.vulnerable) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(foe.block, dmg);
  foe.block -= blocked;
  const dealt = dmg - blocked;
  foe.hp -= dealt;
  S.stats.damageDealt += dealt;
  emit({ t: 'dmg', who: foe.uid, amt: dealt, blocked });
  emit({ t: 'sound', name: dealt >= 14 ? 'hitBig' : 'hit' });
  if (foe.hp <= 0) {
    S.stats.kills++;
    emit({ t: 'die', who: foe.uid });
    emit({ t: 'sound', name: 'death' });
    log(`${foe.name} crumbles to ash.`);
  }
  return dealt;
}

function hurtPlayer(raw, piercing = false) {
  let dmg = raw;
  if (!piercing && S.combat) {
    if (S.combat.pStatus.vulnerable) dmg = Math.floor(dmg * 1.5);
    const blocked = Math.min(S.combat.pBlock, dmg);
    S.combat.pBlock -= blocked;
    dmg -= blocked;
    emit({ t: 'dmg', who: 'hero', amt: dmg, blocked });
  } else {
    emit({ t: 'dmg', who: 'hero', amt: dmg, blocked: 0 });
  }
  S.hp -= dmg;
  if (dmg > 0) emit({ t: 'sound', name: 'hurt' });
  if (S.hp <= 0) {
    if (hasRelic('phoenix-feather') && !S.featherUsed) {
      S.featherUsed = true;
      S.hp = Math.ceil(S.maxHp * 0.4);
      log('The Phoenix Feather burns — you rise again!');
      emit({ t: 'banner', text: 'REBORN!' });
      emit({ t: 'sound', name: 'relic' });
    } else {
      S.hp = 0;
      finishRun(false);
    }
  }
  return dmg;
}

function healPlayer(n) {
  const before = S.hp;
  S.hp = Math.min(S.maxHp, S.hp + n);
  if (S.hp > before) { emit({ t: 'heal', who: 'hero', amt: S.hp - before }); emit({ t: 'sound', name: 'heal' }); }
}

function applyStatus(target, kind, n) {
  const bag = target ? target.status : S.combat.pStatus;
  bag[kind] = (bag[kind] || 0) + n;
  emit({ t: 'status', who: target ? target.uid : 'hero', kind, n });
  log(`${target ? target.name : 'You'} ${n > 0 ? 'gain' : 'lose'} ${Math.abs(n)} ${kind}.`);
}

// Helpers handed to card definitions.
function helpers() {
  const cb = S.combat;
  return {
    dmg: (foe, n) => hurtFoe(foe, n),
    dmgAll: n => { for (const f of [...cb.foes]) hurtFoe(f, n); },
    randomHits: (n, times) => {
      for (let i = 0; i < times; i++) {
        const alive = cb.foes.filter(f => f.hp > 0);
        if (!alive.length) return;
        hurtFoe(pick(alive), n);
      }
    },
    block: n => {
      const amt = n + (cb.pStatus.dexterity || 0);
      cb.pBlock += amt;
      emit({ t: 'block', who: 'hero', amt });
      emit({ t: 'sound', name: 'block' });
    },
    draw: n => { drawCards(n); emit({ t: 'sound', name: 'draw' }); },
    energy: n => { cb.energy += n; emit({ t: 'energy', amt: n }); },
    status: (foe, kind, n) => applyStatus(foe, kind, n),
    statusAll: (kind, n) => { for (const f of cb.foes) if (f.hp > 0) applyStatus(f, kind, n); },
    heal: n => healPlayer(n),
    loseHp: n => hurtPlayer(n, true),
    foeBurning: foe => !!(foe && foe.status.burn > 0),
    handSize: () => cb.hand.length,
  };
}

export function cardCost(inst) {
  const def = CARD_BY_ID[inst.id];
  return inst.up && def.upCost !== undefined ? def.upCost : def.cost;
}

export function playCard(handIdx, targetUid) {
  const cb = S.combat;
  if (!cb || cb.busy || S.over) return false;
  const inst = cb.hand[handIdx];
  if (!inst) return false;
  const def = CARD_BY_ID[inst.id];
  const cost = cardCost(inst);
  if (cost > cb.energy) return false;
  const target = def.target === 'enemy'
    ? cb.foes.find(f => f.uid === targetUid && f.hp > 0) || cb.foes.find(f => f.hp > 0)
    : null;
  if (def.target === 'enemy' && !target) return false;

  cb.energy -= cost;
  cb.hand.splice(handIdx, 1);
  cb.playedThisTurn++;
  S.stats.cardsPlayed++;
  emit({ t: 'sound', name: def.type === 'attack' ? 'slash' : def.type === 'power' ? 'power' : 'card' });
  log(`You play ${def.name}${inst.up ? '+' : ''}.`);
  def.play(helpers(), target, inst.up);
  if (def.type === 'power' && cb.pStatus.lantern) {
    drawCards(cb.pStatus.lantern); cb.energy += 1;
  }
  if (hasRelic('war-drum') && cb.playedThisTurn % 3 === 0) cb.energy += 1;
  if (def.exhaust || def.type === 'power') cb.exhaust.push(inst);
  else cb.discard.push(inst);
  checkCombatEnd();
  return true;
}

export function usePotion(slot, targetUid) {
  const cb = S.combat;
  if (!cb || cb.busy || S.over) return false;
  const id = S.potions[slot];
  if (!id) return false;
  const def = POTION_BY_ID[id];
  const H = helpers();
  emit({ t: 'sound', name: 'potion' });
  log(`You drink ${def.name}.`);
  if (id === 'fire') hurtFoe(cb.foes.find(f => f.uid === targetUid && f.hp > 0) || cb.foes.find(f => f.hp > 0), 20, false);
  else if (id === 'block') H.block(14);
  else if (id === 'energy') H.energy(2);
  else if (id === 'heal') H.heal(16);
  else if (id === 'strength') H.status(null, 'strength', 2);
  else if (id === 'draw') H.draw(3);
  S.potions[slot] = null;
  checkCombatEnd();
  return true;
}

export function endTurn() {
  const cb = S.combat;
  if (!cb || cb.busy || S.over) return;
  cb.busy = true;
  cb.discard.push(...cb.hand);
  cb.hand = [];
  // Your debuffs tick down as your turn ends.
  for (const k of ['vulnerable', 'weak']) if (cb.pStatus[k]) cb.pStatus[k]--;
  emit({ t: 'banner', text: 'ENEMY TURN' });

  for (const foe of cb.foes) {
    if (foe.hp <= 0 || S.over) continue;
    foe.block = 0;
    if (foe.status.burn) {
      const tick = foe.status.burn;
      foe.hp -= tick;
      foe.status.burn--;
      emit({ t: 'burnTick', who: foe.uid, amt: tick });
      emit({ t: 'sound', name: 'burn' });
      log(`${foe.name} burns for ${tick}.`);
      if (foe.hp <= 0) {
        S.stats.kills++;
        emit({ t: 'die', who: foe.uid }); emit({ t: 'sound', name: 'death' });
        log(`${foe.name} crumbles to ash.`);
        continue;
      }
    }
    foe.turnCount++;
    const m = foe.intent;
    foe.lastMove = m;
    if (m.kind === 'attack' || m.kind === 'attackDebuff') {
      const hits = m.hits || 1;
      for (let i = 0; i < hits && !S.over; i++) {
        let dmg = m.dmg + (foe.status.strength || 0) + ASCENSIONS[S.ascension].dmgAdd;
        if (foe.status.weak) dmg = Math.floor(dmg * 0.75);
        emit({ t: 'lunge', who: foe.uid });
        hurtPlayer(Math.max(0, dmg));
        if (cb.pStatus.thorns && foe.hp > 0) {
          foe.hp -= cb.pStatus.thorns;
          emit({ t: 'dmg', who: foe.uid, amt: cb.pStatus.thorns, blocked: 0, thorns: true });
          if (foe.hp <= 0) { S.stats.kills++; emit({ t: 'die', who: foe.uid }); log(`${foe.name} is shredded by thorns.`); }
        }
      }
      if (m.kind === 'attackDebuff' && !S.over) applyStatus(null, m.status, m.n);
    } else if (m.kind === 'block') {
      foe.block += m.n;
      emit({ t: 'block', who: foe.uid, amt: m.n });
      emit({ t: 'sound', name: 'block' });
      log(`${foe.name} braces behind ${m.n} Block.`);
    } else if (m.kind === 'buff') {
      foe.status.strength = (foe.status.strength || 0) + m.strength;
      emit({ t: 'status', who: foe.uid, kind: 'strength', n: m.strength });
      emit({ t: 'sound', name: 'power' });
      log(`${foe.name} grows stronger.`);
    } else if (m.kind === 'debuff') {
      applyStatus(null, m.status, m.n);
      emit({ t: 'sound', name: 'burn' });
    } else if (m.kind === 'charge') {
      foe.charged = true;
      emit({ t: 'banner', text: 'IT IS CHARGING…' });
      emit({ t: 'sound', name: 'power' });
      log(`${foe.name} gathers itself for a devastating blow!`);
    }
    for (const k of ['vulnerable', 'weak']) if (foe.status[k]) foe.status[k]--;
    chooseIntent(foe);
  }
  cb.busy = false;
  if (!S.over && !checkCombatEnd()) startPlayerTurn();
}

function checkCombatEnd() {
  const cb = S.combat;
  if (!cb || S.over) return true;
  if (!cb.foes.some(f => f.hp > 0)) { winCombat(); return true; }
  return false;
}

function winCombat() {
  const kind = S.combat.kind;
  emit({ t: 'sound', name: 'victory' });
  if (kind === 'boss') { finishRun(true); return; }
  if (kind === 'elite') S.stats.elites++;
  if (hasRelic('traveler-cloak')) healPlayer(3);
  let gold = kind === 'elite' ? ri(42, 60) : ri(17, 32);
  if (hasRelic('coin-purse')) gold = Math.round(gold * 1.3);
  S.gold += gold; S.stats.goldEarned += gold;
  const choices = hasRelic('lucky-cinder') ? 4 : 3;
  let potion = null;
  if (S.rng() < 0.45 && S.potions.includes(null)) potion = pick(Object.keys(POTION_BY_ID));
  S.reward = {
    kind, gold, potion,
    cards: rollCardChoices(choices, kind === 'elite' ? 0.16 : 0.05),
    relic: kind === 'elite' ? rollRelic() : null,
  };
  S.screen = 'reward';
}

export function rollCardChoices(n, rareChance = 0.05) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 200) {
    const roll = S.rng();
    const rarity = roll < rareChance ? 'rare' : roll < rareChance + 0.34 ? 'uncommon' : 'common';
    const pool = REWARD_POOL.filter(c => c.rarity === rarity && !out.includes(c.id));
    if (pool.length) out.push(pick(pool).id);
  }
  return out;
}

export function rollRelic() {
  const pool = RELICS.filter(r => !hasRelic(r.id));
  return pool.length ? pick(pool).id : null;
}
export function gainRelic(id) {
  if (!id || hasRelic(id)) return;
  S.relics.push(id);
  if (id === 'iron-kettle') { S.maxHp += 12; healPlayer(12); }
  emit({ t: 'sound', name: 'relic' });
}
export function gainCard(id, up = false) { S.deck.push({ id, up, uid: uid() }); }
export function gainPotion(id) {
  const slot = S.potions.indexOf(null);
  if (slot >= 0 && id) { S.potions[slot] = id; return true; }
  return false;
}

// ---------- rest / shop / event ----------
export function restHeal() {
  healPlayer(Math.ceil(S.maxHp * 0.35));
  backToMap();
}
export function upgradeCard(cardUid) {
  const c = S.deck.find(x => x.uid === cardUid);
  if (c && !c.up) { c.up = true; emit({ t: 'sound', name: 'relic' }); return true; }
  return false;
}
export function removeCard(cardUid) {
  const i = S.deck.findIndex(x => x.uid === cardUid);
  if (i >= 0) { S.deck.splice(i, 1); return true; }
  return false;
}

function priceFor(card) {
  const base = card.rarity === 'rare' ? ri(140, 175) : card.rarity === 'uncommon' ? ri(72, 95) : ri(42, 60);
  return hasRelic('merchant-seal') ? Math.round(base * 0.75) : base;
}
function genShop() {
  const cards = rollCardChoices(4, 0.14).map(id => ({ id, price: priceFor(CARD_BY_ID[id]), sold: false }));
  const relicId = rollRelic();
  const seal = hasRelic('merchant-seal') ? 0.75 : 1;
  return {
    cards,
    relic: relicId ? { id: relicId, price: Math.round(ri(145, 190) * seal), sold: false } : null,
    potion: { id: pick(Object.keys(POTION_BY_ID)), price: Math.round(52 * seal), sold: false },
    removePrice: Math.round(S.removeCost * seal), removed: false,
    healPrice: Math.round(42 * seal), healed: false,
  };
}
export function buyShopCard(i) {
  const item = S.shop.cards[i];
  if (!item || item.sold || S.gold < item.price) return false;
  S.gold -= item.price; item.sold = true; gainCard(item.id);
  emit({ t: 'sound', name: 'coin' });
  return true;
}
export function buyShopRelic() {
  const item = S.shop.relic;
  if (!item || item.sold || S.gold < item.price) return false;
  S.gold -= item.price; item.sold = true; gainRelic(item.id);
  emit({ t: 'sound', name: 'coin' });
  return true;
}
export function buyShopPotion() {
  const item = S.shop.potion;
  if (!item || item.sold || S.gold < item.price || !S.potions.includes(null)) return false;
  S.gold -= item.price; item.sold = true; gainPotion(item.id);
  emit({ t: 'sound', name: 'coin' });
  return true;
}
export function buyShopHeal() {
  if (S.shop.healed || S.gold < S.shop.healPrice) return false;
  S.gold -= S.shop.healPrice; S.shop.healed = true;
  healPlayer(Math.ceil(S.maxHp * 0.3));
  return true;
}
export function buyShopRemove(cardUid) {
  if (S.shop.removed || S.gold < S.shop.removePrice) return false;
  if (!removeCard(cardUid)) return false;
  S.gold -= S.shop.removePrice; S.shop.removed = true; S.removeCost += 25;
  emit({ t: 'sound', name: 'coin' });
  return true;
}

// Returns a result string, or 'upgradeChoice' when the UI must open the deck.
export function eventChoice(i) {
  const choice = S.event.def.choices[i];
  if (!choice) return '';
  if (choice.needGold && S.gold < choice.needGold) return '';
  switch (choice.do) {
    case 'heal25': healPlayer(Math.ceil(S.maxHp * 0.25)); return 'Warmth spreads through you. The coal dims, content.';
    case 'maxhp': S.maxHp += 8; hurtPlayer(6, true); return S.over ? '' : 'The coal sinks into your chest. It will keep you burning longer.';
    case 'upgradeRandom': {
      const cands = S.deck.filter(c => !c.up);
      if (!cands.length) return 'Every card already gleams. The hammer rests.';
      const c = pick(cands); c.up = true;
      emit({ t: 'sound', name: 'relic' });
      return `The hammer falls. ${CARD_BY_ID[c.id].name} is reforged, brighter than before.`;
    }
    case 'melt': {
      const c = pick(S.deck); removeCard(c.uid); S.gold += 60; S.stats.goldEarned += 60;
      emit({ t: 'sound', name: 'coin' });
      return `${CARD_BY_ID[c.id].name} melts into 60 gold.`;
    }
    case 'pilgrimRelic': {
      S.gold -= 50;
      const r = rollRelic();
      if (r) { gainRelic(r); return `She unwraps a ${RELIC_BY_ID[r].name}. "For the road up, warden."`; }
      S.gold += 90; return 'Her pack held only coin — she insists you take 90 gold.';
    }
    case 'heal10': healPlayer(10); return 'You eat together in silence. It helps more than expected.';
    case 'heal6': healPlayer(6); return '"The Mother waits at the top," he whispers. "Mind her charge."';
    case 'mirrorCard': {
      const rares = REWARD_POOL.filter(c => c.rarity === 'rare');
      const c = pick(rares); gainCard(c.id); hurtPlayer(8, true);
      return S.over ? '' : `Your reflection hands you ${c.name}. The water is colder than death.`;
    }
    case 'upgradeChoice': return 'upgradeChoice';
    case 'spriteGift': {
      S.gold += 30; S.stats.goldEarned += 30;
      const p = pick(Object.keys(POTION_BY_ID));
      const got = gainPotion(p);
      emit({ t: 'sound', name: 'coin' });
      return got ? `It leaves 30 gold and a ${POTION_BY_ID[p].name} in your pack.`
                 : 'It leaves 30 gold. Your potion belt is full, so it drinks the rest itself.';
    }
    case 'spriteCard': {
      const pool = REWARD_POOL.filter(c => c.rarity === 'uncommon');
      const c = pick(pool); gainCard(c.id);
      return `Caught! It dissolves into a card: ${c.name}.`;
    }
    case 'gamble': {
      S.gold -= 40;
      if (S.rng() < 0.55) { S.gold += 90; S.stats.goldEarned += 90; emit({ t: 'sound', name: 'coin' }); return 'The ember was under the middle cup. 90 gold, as promised.'; }
      return 'Empty. The gambler bows, already shuffling for the next fool.';
    }
    default: return 'You move on, lantern held high.';
  }
}

// ---------- run end & score ----------
function finishRun(won) {
  if (S.over) return;
  S.over = { won };
  S.screen = 'end';
  emit({ t: 'sound', name: won ? 'victory' : 'defeat' });
}
export function scoreBreakdown() {
  const rows = [
    ['Floors climbed', S.stats.floors * 100],
    ['Enemies felled', S.stats.kills * 25],
    ['Elites slain', S.stats.elites * 150],
    ['The Mother of Cinders', S.over && S.over.won ? 1000 : 0],
    ['Gold in purse', S.gold],
    ['Health remaining', Math.max(0, S.hp) * 5],
    ['Deck forged', S.deck.length * 10],
  ];
  const subtotal = rows.reduce((s, r) => s + r[1], 0);
  const total = Math.round(subtotal * ASCENSIONS[S.ascension].scoreMul);
  return { rows, subtotal, total };
}
export { CARDS };
