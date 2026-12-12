// ui.js — EMBERDECK presentation and input: screens (title, map, combat,
// reward, rest, shop, event, end), overlays (deck, help, pause), tooltips,
// floating combat text, keyboard/mouse controls and ?shot= staging.

import * as E from './engine.js';
import { CARD_BY_ID, RELIC_BY_ID, POTION_BY_ID } from './cards.js';
import { ACTS, EVENTS } from './foes.js';
import { icon, cardArtBg, foeArt, heroArt, paintBackground } from './art.js';
import { initAudio, setMuted, isMuted, sfx } from './audio.js';

const S = E.S;
const $ = sel => document.querySelector(sel);
const stage = $('#stage'), screenEl = $('#screen'), fxEl = $('#fx'), tipEl = $('#tip');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let scale = 1;
let selectedHand = -1;        // hand index awaiting a target
let selectedPotion = -1;      // potion slot awaiting a target
let overlay = null;           // {kind:'deck'|'help'|'pause', mode}
let animating = false;
let display = null;           // hp/block snapshot while events animate
let titleAscension = 0;
let titleSeed = params.get('seed') ? Number(params.get('seed')) : Math.floor(Math.random() * 900000) + 1000;

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, SHOT ? 0 : ms));

// ---------- stage scaling ----------
function fitStage() {
  scale = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);

// ---------- ember particles ----------
const emberCanvas = $('#embers'), ectx = emberCanvas.getContext('2d');
const embers = Array.from({ length: 90 }, () => ({
  x: Math.random() * 1280, y: Math.random() * 720,
  r: 0.8 + Math.random() * 2.4, v: 12 + Math.random() * 34,
  sway: Math.random() * 6.28, hue: 18 + Math.random() * 26,
}));
let lastT = performance.now();
function emberLoop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  ectx.clearRect(0, 0, 1280, 720);
  for (const p of embers) {
    p.y -= p.v * dt; p.sway += dt * 1.6; p.x += Math.sin(p.sway) * 14 * dt;
    if (p.y < -6) { p.y = 726; p.x = Math.random() * 1280; }
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(p.sway * 2.1));
    ectx.fillStyle = `hsla(${p.hue} 95% 62% / ${0.75 * tw})`;
    ectx.beginPath(); ectx.arc(p.x, p.y, p.r, 0, 7); ectx.fill();
  }
  if (!SHOT) requestAnimationFrame(emberLoop);
}

// ---------- shared fragments ----------
function cardHTML(inst, opts = {}) {
  const def = CARD_BY_ID[inst.id];
  const cost = E.cardCost(inst);
  return `<div class="card ${opts.small ? 'small' : ''} type-${def.type} rarity-${def.rarity}" ${opts.attrs || ''}>
    <div class="card-head">
      <div class="card-cost ${cost === 0 ? 'free' : ''}">${cost}</div>
      <div class="card-name">${esc(def.name)}${inst.up ? ' <span class="up">+</span>' : ''}</div>
    </div>
    <div class="card-art" style="${cardArtBg(def.hue)}">${icon(def.glyph, def.hue, opts.small ? 54 : 72)}</div>
    <div class="card-type">${def.type}${def.exhaust ? ' · Exhaust' : ''}</div>
    <div class="card-text"><div>${def.text[inst.up ? 1 : 0]}</div></div>
    <div class="card-rarity">${def.rarity === 'starter' ? 'starter' : def.rarity}</div>
  </div>`;
}

const STATUS_META = {
  vulnerable: ['brand', 350, 'Vulnerable: takes 50% more damage'],
  weak: ['wire', 265, 'Weak: deals 25% less damage'],
  burn: ['flame', 20, 'Burn: takes damage at turn start, then fades'],
  strength: ['fist', 8, 'Strength: attacks deal more damage'],
  dexterity: ['boot', 160, 'Dexterity: Block cards grant more'],
  thorns: ['thorns', 130, 'Thorns: attackers take damage'],
  veil: ['veil', 240, 'Ash Veil: Block each turn'],
  rhythm: ['drum', 300, 'Battle Rhythm: draw extra each turn'],
  kindling: ['kindling', 40, 'Grand Kindling: extra Energy each turn'],
  regen: ['heart', 350, 'Phoenix Pact: heal each turn'],
  lantern: ['lantern', 265, 'Void Lantern: Powers draw and refund'],
};
function statusRow(bag) {
  const items = Object.entries(bag || {}).filter(([, n]) => n > 0);
  if (!items.length) return '<div class="statusrow"></div>';
  return `<div class="statusrow">${items.map(([k, n]) => {
    const [glyph, hue, label] = STATUS_META[k] || ['spark', 40, k];
    const good = ['strength', 'dexterity', 'thorns', 'veil', 'rhythm', 'kindling', 'regen', 'lantern'].includes(k);
    return `<div class="status ${good ? 'good' : 'bad'}" data-tip="${esc(label)}">${icon(glyph, hue, 15)}${n}</div>`;
  }).join('')}</div>`;
}

function topbarHTML() {
  const floor = S.pos ? S.pos.r + 1 : 1;
  const act = ACTS[E.actOf(floor - 1)];
  const hpPct = Math.max(0, S.hp / S.maxHp * 100);
  const relics = S.relics.map(id => {
    const r = RELIC_BY_ID[id];
    return `<div class="relic" data-tip="<b>${esc(r.name)}</b>|Relic|${esc(r.text)}">${icon(r.glyph, r.hue, 24)}</div>`;
  }).join('');
  const potions = S.potions.map((id, i) => {
    if (!id) return '<div class="potion empty"></div>';
    const p = POTION_BY_ID[id];
    const usable = S.screen === 'combat' && !animating;
    return `<div class="potion ${usable ? 'usable' : ''}" data-potion="${i}"
      data-tip="<b>${esc(p.name)}</b>|Potion${usable ? ' — click to drink' : ''}|${esc(p.text)}">${icon(p.glyph, p.hue, 22)}</div>`;
  }).join('');
  return `<div id="topbar">
    <div class="tb-item" data-tip="<b>Health</b>||Reach 0 and the run ends.">${icon('heart', 350, 22)}
      <div class="tb-hpbar"><div class="tb-hpfill" style="width:${hpPct}%"></div></div>${S.hp}/${S.maxHp}</div>
    <div class="tb-item" data-tip="<b>Gold</b>||Spend it at shops.">${icon('coin', 45, 22)}${S.gold}</div>
    <div class="tb-item" data-tip="<b>${act.name} — ${act.title}</b>||Floor ${floor} of ${E.FLOORS}. The Mother waits at the top.">${icon('flame', 24, 22)}Floor ${floor}/${E.FLOORS}</div>
    <div id="relicbar">${relics}</div>
    <div id="potionbar">${potions}</div>
    <div style="flex:1"></div>
    <button class="tb-btn" id="tb-deck">Deck (${S.deck.length})</button>
    <button class="tb-btn" id="tb-help">Help</button>
    <button class="tb-btn" id="tb-mute">${isMuted() ? 'Unmute' : 'Mute'}</button>
  </div>`;
}

function bindTopbar() {
  const deck = $('#tb-deck'), help = $('#tb-help'), mute = $('#tb-mute');
  if (deck) deck.onclick = () => { sfx.click(); overlay = { kind: 'deck', mode: 'view' }; render(); };
  if (help) help.onclick = () => { sfx.click(); overlay = { kind: 'help' }; render(); };
  if (mute) mute.onclick = () => { initAudio(); setMuted(!isMuted()); render(); };
  document.querySelectorAll('[data-potion]').forEach(el => {
    el.onclick = () => onPotionClick(Number(el.dataset.potion));
  });
}

// ---------- title ----------
function titleHTML() {
  const asc = E.ASCENSIONS.map((a, i) =>
    `<button class="asc-btn ${i === titleAscension ? 'on' : ''}" data-asc="${i}" data-tip="<b>${a.name}</b>||${esc(a.desc)}">${a.name}</button>`).join('');
  return `<div class="title-wrap">
    <div class="title-flame">${icon('flame', 26, 74)}</div>
    <div class="game-logo">EMBERDECK</div>
    <div class="game-sub">Climb the Hollow Spire · Burn the Mother of Cinders</div>
    <div class="title-menu">
      <button class="big-btn" id="btn-start">Begin the Climb</button>
      <button class="ghost-btn" id="btn-how">How to Play</button>
      <div class="asc-row"><span>Difficulty</span>${asc}</div>
    </div>
    <div class="title-foot">15 floors &nbsp;·&nbsp; 41 cards &nbsp;·&nbsp; 14 relics &nbsp;·&nbsp; branching paths, elites, shops &amp; shrines<br>
    Seed <b>#${titleSeed}</b> &nbsp;·&nbsp; keyboard + mouse &nbsp;·&nbsp; every run different</div>
  </div>`;
}
function bindTitle() {
  $('#btn-start').onclick = () => { initAudio(); sfx.power(); startRun(titleSeed, titleAscension); };
  $('#btn-how').onclick = () => { initAudio(); sfx.click(); overlay = { kind: 'help' }; render(); };
  document.querySelectorAll('[data-asc]').forEach(el => {
    el.onclick = () => { initAudio(); sfx.click(); titleAscension = Number(el.dataset.asc); render(); };
  });
}
function startRun(seed, ascension) {
  E.newRun(seed, ascension);
  selectedHand = -1; selectedPotion = -1; overlay = null;
  render();
}

// ---------- map ----------
const NODE_META = {
  battle: ['sword', 8, 'Battle'], elite: ['skull', 350, 'Elite — hard fight, relic reward'],
  rest: ['campfire', 36, 'Rest — heal or upgrade a card'], shop: ['shop', 45, 'Shop'],
  event: ['question', 265, 'Unknown — something stirs here'], boss: ['crown', 40, 'The Mother of Cinders'],
};
function mapHTML() {
  const floor = S.pos ? S.pos.r + 1 : 0;
  const act = ACTS[E.actOf(Math.min(floor, E.FLOORS - 1))];
  const open = new Set(E.reachable().map(n => n.r + ':' + n.c));
  const X = c => 96 + c * 128, Y = r => 620 - r * 40;
  let lines = '';
  for (const row of S.map) for (const n of row) for (const ec of n.edges) {
    const lit = S.pos && S.pos.r === n.r && S.pos.c === n.c;
    const walked = n.visited && S.map[n.r + 1] && S.map[n.r + 1].some(m => m.c === ec && m.visited);
    lines += `<line x1="${X(n.c)}" y1="${Y(n.r)}" x2="${X(ec)}" y2="${Y(n.r + 1)}"
      stroke="${lit ? '#ffb066' : walked ? '#7ac98a' : 'rgba(220,180,140,.34)'}"
      stroke-width="${lit ? 4 : 2.5}" stroke-dasharray="${lit || walked ? '' : '5 6'}"/>`;
  }
  let nodes = '';
  for (const row of S.map) for (const n of row) {
    const [glyph, hue, label] = NODE_META[n.type];
    const here = S.pos && S.pos.r === n.r && S.pos.c === n.c;
    const isOpen = open.has(n.r + ':' + n.c);
    nodes += `<div class="map-node ${n.type === 'boss' ? 'boss' : ''} ${n.visited && !here ? 'done' : ''} ${here ? 'here' : ''} ${isOpen ? 'open' : ''}"
      style="left:${X(n.c)}px;top:${Y(n.r)}px" data-node="${n.r}:${n.c}"
      data-tip="<b>${label}</b>|Floor ${n.r + 1}${isOpen ? ' — click to climb' : ''}|">${icon(glyph, hue, n.type === 'boss' ? 38 : 23)}</div>`;
  }
  const legend = ['battle', 'elite', 'rest', 'shop', 'event', 'boss'].map(t => {
    const [glyph, hue, label] = NODE_META[t];
    return `<div><span class="lnode" style="background:radial-gradient(circle at 36% 30%,#4a2c3e,#22101f);border:2px solid #6e4a5a">${icon(glyph, hue, 18)}</span>${label.split(' — ')[0]}</div>`;
  }).join('');
  return `${topbarHTML()}
  <div id="mapwrap">
    <div id="mapside">
      <div class="act-name">${act.name}</div>
      <h2>${act.title}</h2>
      <p>${S.pos ? `You stand on floor ${floor}. Choose the next step up — every path forks, and the Mother of Cinders waits at the crown.` :
        'The stair splits above you. Pick a first step — every path forks, and the Mother of Cinders waits at the crown.'}</p>
      <div class="legend">${legend}</div>
      <p style="margin-top:20px;color:#a98d6e;font-size:14.5px">Deck ${S.deck.length} cards · ${S.relics.length} relics · seed #${S.seed}</p>
    </div>
    <div id="mapfield">
      <svg width="962" height="668" style="position:absolute;inset:0">${lines}</svg>
      ${nodes}
    </div>
  </div>`;
}
function bindMap() {
  bindTopbar();
  document.querySelectorAll('.map-node.open').forEach(el => {
    el.onclick = () => {
      initAudio(); sfx.click();
      const [r, c] = el.dataset.node.split(':').map(Number);
      const node = S.map[r].find(n => n.c === c);
      E.enterNode(node);
      selectedHand = -1; selectedPotion = -1;
      render();
      drainEvents();
    };
  });
}

// ---------- combat ----------
function intentHTML(foe) {
  const m = foe.intent;
  if (!m) return '';
  if (m.kind === 'attack' || m.kind === 'attackDebuff') {
    const dmg = E.intentDamage(foe);
    const hits = m.hits || 1;
    const extra = m.kind === 'attackDebuff' ? ` +${m.n} ${m.status}` : '';
    return `<div class="intent" data-tip="<b>Intent: Attack</b>||${foe.name} will deal ${dmg}${hits > 1 ? ' x ' + hits : ''} damage${extra}.">${icon('sword', 8, 22)}${dmg}${hits > 1 ? '×' + hits : ''}${m.kind === 'attackDebuff' ? icon(STATUS_META[m.status][0], STATUS_META[m.status][1], 18) : ''}</div>`;
  }
  if (m.kind === 'block') return `<div class="intent calm" data-tip="<b>Intent: Defend</b>||${foe.name} will gain ${m.n} Block.">${icon('shield', 210, 22)}${m.n}</div>`;
  if (m.kind === 'buff') return `<div class="intent buff" data-tip="<b>Intent: Empower</b>||${foe.name} will gain ${m.strength} Strength. Kill it soon.">${icon('fist', 40, 22)}+${m.strength}</div>`;
  if (m.kind === 'debuff') return `<div class="intent buff" data-tip="<b>Intent: Hex</b>||${foe.name} will apply ${m.n} ${m.status} to you.">${icon(STATUS_META[m.status][0], STATUS_META[m.status][1], 22)}${m.n}</div>`;
  if (m.kind === 'charge') return `<div class="intent" data-tip="<b>Intent: Charging!</b>||Next turn ${foe.name} unleashes a devastating blow. Block or kill it now.">${icon('spark', 48, 22)}CHARGING</div>`;
  return '';
}

function fighterHTML(foe) {
  const d = display && display.foes[foe.uid];
  const hp = d ? d.hp : foe.hp, block = d ? d.block : foe.block;
  const pct = Math.max(0, hp / foe.maxHp * 100);
  const size = S.combat.foes.length === 1 ? 248 : S.combat.foes.length === 3 ? 172 : 202;
  const targetable = (selectedHand >= 0 || selectedPotion >= 0) && foe.hp > 0;
  return `<div class="fighter ${foe.hp <= 0 ? 'dead' : ''} ${targetable ? 'targetable' : ''}" id="foe-${foe.uid}" data-foe="${foe.uid}">
    ${intentHTML(foe)}
    <div class="art">${foeArt(foe.art, foe.hue, size)}</div>
    <div class="shadow"></div>
    <div class="fname">${esc(foe.name)}</div>
    <div class="hpbar">
      ${block > 0 ? `<div class="blockbadge">${icon('shield', 210, 16)}${block}</div>` : ''}
      <div class="hpfill" style="width:${pct}%"></div>
      <div class="hptext">${Math.max(0, hp)} / ${foe.maxHp}</div>
    </div>
    ${statusRow(foe.status)}
  </div>`;
}

function heroHTML() {
  const cb = S.combat;
  const hp = display ? display.heroHp : S.hp;
  const block = display ? display.heroBlock : cb.pBlock;
  const pct = Math.max(0, hp / S.maxHp * 100);
  return `<div class="fighter" id="hero">
    <div class="art">${heroArt(206)}</div>
    <div class="shadow"></div>
    <div class="fname">The Ashwarden</div>
    <div class="hpbar">
      ${block > 0 ? `<div class="blockbadge">${icon('shield', 210, 16)}${block}</div>` : ''}
      <div class="hpfill" style="width:${pct}%"></div>
      <div class="hptext">${Math.max(0, hp)} / ${S.maxHp}</div>
    </div>
    ${statusRow(cb.pStatus)}
  </div>`;
}

function combatHTML() {
  const cb = S.combat;
  const n = cb.hand.length;
  const hand = cb.hand.map((inst, i) => {
    const def = CARD_BY_ID[inst.id];
    const afford = E.cardCost(inst) <= cb.energy;
    const rot = n > 1 ? (i - (n - 1) / 2) * Math.min(7, 34 / n) : 0;
    const lift = n > 1 ? Math.abs(i - (n - 1) / 2) * 7 : 0;
    return `<div class="hand-card ${afford ? '' : 'unaffordable'} ${i === selectedHand ? 'selected' : ''}"
      data-hand="${i}" style="transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}">
      <div class="hand-key">${i + 1}</div>${cardHTML(inst)}</div>`;
  }).join('');
  const log = S.log.slice(0, 4).map(l => `<div>${esc(l)}</div>`).join('');
  return `${topbarHTML()}
  <div id="combat">
    <div id="combatlog">${log}</div>
    <div id="turnbanner"></div>
    ${heroHTML()}
    <div id="foes" class="count-${cb.foes.length}">${cb.foes.map(fighterHTML).join('')}</div>
    ${selectedHand >= 0 || selectedPotion >= 0 ? '<div id="targethint">Choose a target — Esc to cancel</div>' : ''}
    <div id="energy" data-tip="<b>Energy</b>||Cards cost Energy. It refills each turn.">
      <div class="e-num">${cb.energy}</div><div class="e-lab">Energy</div></div>
    <div class="pile" id="drawpile" data-tip="<b>Draw pile</b>||${cb.drawPile.length} cards. Click to view.">
      ${icon('deck', 210, 34)}<div class="p-num">${cb.drawPile.length}</div><div class="p-lab">Draw</div></div>
    <div class="pile" id="discardpile" data-tip="<b>Discard pile</b>||${cb.discard.length} cards. Click to view.">
      ${icon('deck', 350, 34)}<div class="p-num">${cb.discard.length}</div><div class="p-lab">Discard</div></div>
    <div id="hand">${hand}</div>
    <button id="endturn" ${animating ? 'disabled' : ''}>End Turn ⏎</button>
  </div>`;
}

function bindCombat() {
  bindTopbar();
  document.querySelectorAll('[data-hand]').forEach(el => {
    el.onclick = () => onCardClick(Number(el.dataset.hand), el);
  });
  document.querySelectorAll('[data-foe]').forEach(el => {
    el.onclick = () => onFoeClick(Number(el.dataset.foe));
  });
  const et = $('#endturn');
  if (et) et.onclick = () => doEndTurn();
  const dp = $('#drawpile'), xp = $('#discardpile');
  if (dp) dp.onclick = () => { overlay = { kind: 'pile', title: 'Draw Pile', cards: [...S.combat.drawPile] }; render(); };
  if (xp) xp.onclick = () => { overlay = { kind: 'pile', title: 'Discard Pile', cards: [...S.combat.discard] }; render(); };
}

function snapshotDisplay() {
  if (!S.combat) return null;
  const foes = {};
  for (const f of S.combat.foes) foes[f.uid] = { hp: f.hp, block: f.block };
  return { heroHp: S.hp, heroBlock: S.combat.pBlock, foes };
}

async function runAction(fn) {
  if (animating) return;
  initAudio();
  display = snapshotDisplay();
  fn();
  render();
  await drainEvents();
  display = null;
  render();
}

function onCardClick(i, el) {
  if (animating || S.screen !== 'combat') return;
  initAudio();
  const inst = S.combat.hand[i];
  if (!inst) return;
  const def = CARD_BY_ID[inst.id];
  if (E.cardCost(inst) > S.combat.energy) { sfx.click(); floaterAt(el, 'Not enough Energy', '#ff9a8a', 20); return; }
  selectedPotion = -1;
  if (def.target === 'enemy' && S.combat.foes.filter(f => f.hp > 0).length > 1) {
    selectedHand = selectedHand === i ? -1 : i;
    sfx.click(); render();
    return;
  }
  selectedHand = -1;
  flyCard(el);
  runAction(() => E.playCard(i, null));
}

function onFoeClick(uid) {
  if (animating || S.screen !== 'combat') return;
  if (selectedHand >= 0) {
    const i = selectedHand; selectedHand = -1;
    const el = document.querySelector(`[data-hand="${i}"]`);
    if (el) flyCard(el);
    runAction(() => E.playCard(i, uid));
  } else if (selectedPotion >= 0) {
    const slot = selectedPotion; selectedPotion = -1;
    runAction(() => E.usePotion(slot, uid));
  }
}

function onPotionClick(slot) {
  if (animating || S.screen !== 'combat' || !S.potions[slot]) return;
  initAudio();
  const def = POTION_BY_ID[S.potions[slot]];
  selectedHand = -1;
  if (def.target === 'enemy' && S.combat.foes.filter(f => f.hp > 0).length > 1) {
    selectedPotion = selectedPotion === slot ? -1 : slot;
    sfx.click(); render();
    return;
  }
  selectedPotion = -1;
  runAction(() => E.usePotion(slot, null));
}

function doEndTurn() {
  if (animating || S.screen !== 'combat') return;
  selectedHand = -1; selectedPotion = -1;
  runAction(() => E.endTurn());
}

// ---------- reward / rest / shop / event / end ----------
function rewardHTML() {
  const r = S.reward;
  if (!r.claimed) {
    r.claimed = true;
    if (r.relic) E.gainRelic(r.relic);
    if (r.potion) E.gainPotion(r.potion);
    S.events = [];
  }
  const cards = r.cards.map(id =>
    `<div class="pick-card" data-reward="${id}">${cardHTML({ id, up: false })}</div>`).join('');
  const relicLine = r.relic ? `<div class="reward-gold" style="font-size:20px">${icon(RELIC_BY_ID[r.relic].glyph, RELIC_BY_ID[r.relic].hue, 30)}
    Relic claimed: ${esc(RELIC_BY_ID[r.relic].name)} — ${esc(RELIC_BY_ID[r.relic].text)}</div>` : '';
  const potionLine = r.potion ? `<div class="reward-gold" style="font-size:19px;color:#c9d4ff">${icon(POTION_BY_ID[r.potion].glyph, POTION_BY_ID[r.potion].hue, 26)}
    Found a ${esc(POTION_BY_ID[r.potion].name)}</div>` : '';
  return `${topbarHTML()}
  <div class="veil"></div>
  <div class="panel" style="width:920px">
    <h2>${r.kind === 'elite' ? 'Elite Felled!' : 'Victory!'}</h2>
    <div class="reward-gold">${icon('coin', 45, 30)} +${r.gold} gold</div>
    ${relicLine}${potionLine}
    <p style="margin-top:12px">Choose a card to add to your deck:</p>
    <div class="choice-row">${cards}</div>
    <button class="skip-btn" id="reward-skip">Skip — keep the deck lean</button>
  </div>`;
}
function bindReward() {
  bindTopbar();
  document.querySelectorAll('[data-reward]').forEach(el => {
    el.onclick = () => { initAudio(); sfx.card(); E.gainCard(el.dataset.reward); E.backToMap(); render(); };
  });
  $('#reward-skip').onclick = () => { sfx.click(); E.backToMap(); render(); };
}

function restHTML() {
  const healAmt = Math.ceil(S.maxHp * 0.3);
  const canUpgrade = S.deck.some(c => !c.up);
  return `${topbarHTML()}
  <div class="veil"></div>
  <div class="panel" style="width:720px">
    <div class="event-art">${icon('campfire', 32, 140)}</div>
    <h2>A Quiet Landing</h2>
    <p>Embers drift past a broken shrine. For a moment, the spire lets you breathe.</p>
    <div class="event-choices">
      <button class="event-choice" id="rest-heal"><b>Rest</b> — heal ${healAmt} HP (${S.hp} → ${Math.min(S.maxHp, S.hp + healAmt)})</button>
      <button class="event-choice" id="rest-upgrade" ${canUpgrade ? '' : 'disabled'}><b>Forge</b> — upgrade a card in your deck</button>
      <button class="event-choice" id="rest-leave"><b>Press on</b> — climb without stopping</button>
    </div>
  </div>`;
}
function bindRest() {
  bindTopbar();
  $('#rest-heal').onclick = () => { initAudio(); E.restHeal(); S.events = []; sfx.heal(); render(); };
  $('#rest-upgrade').onclick = () => { sfx.click(); overlay = { kind: 'deck', mode: 'upgrade', after: () => E.backToMap() }; render(); };
  $('#rest-leave').onclick = () => { sfx.click(); E.backToMap(); render(); };
}

function shopHTML() {
  const sh = S.shop;
  const cards = sh.cards.map((item, i) => `
    <div class="shop-item">
      <div class="${item.sold ? '' : 'pick-card'}" style="${item.sold ? 'opacity:.35;filter:grayscale(.8)' : ''}">${cardHTML({ id: item.id, up: false }, { small: true })}</div>
      ${item.sold ? '<div class="sold">Sold</div>' :
        `<button class="price-btn" data-buy="${i}" ${S.gold < item.price ? 'disabled' : ''}>${item.price} gold</button>`}
    </div>`).join('');
  const relic = sh.relic ? `<div class="shop-item">
      <div class="relic" style="width:64px;height:64px;border-radius:14px" data-tip="<b>${esc(RELIC_BY_ID[sh.relic.id].name)}</b>|Relic|${esc(RELIC_BY_ID[sh.relic.id].text)}">${icon(RELIC_BY_ID[sh.relic.id].glyph, RELIC_BY_ID[sh.relic.id].hue, 44)}</div>
      <div style="font-size:15px;max-width:130px">${esc(RELIC_BY_ID[sh.relic.id].name)}</div>
      ${sh.relic.sold ? '<div class="sold">Sold</div>' : `<button class="price-btn" id="buy-relic" ${S.gold < sh.relic.price ? 'disabled' : ''}>${sh.relic.price} gold</button>`}
    </div>` : '';
  const potion = `<div class="shop-item">
      <div class="potion" style="width:64px;height:64px;border-radius:14px" data-tip="<b>${esc(POTION_BY_ID[sh.potion.id].name)}</b>|Potion|${esc(POTION_BY_ID[sh.potion.id].text)}">${icon(POTION_BY_ID[sh.potion.id].glyph, POTION_BY_ID[sh.potion.id].hue, 40)}</div>
      <div style="font-size:15px;max-width:130px">${esc(POTION_BY_ID[sh.potion.id].name)}</div>
      ${sh.potion.sold ? '<div class="sold">Sold</div>' : `<button class="price-btn" id="buy-potion" ${S.gold < sh.potion.price || !S.potions.includes(null) ? 'disabled' : ''}>${sh.potion.price} gold</button>`}
    </div>`;
  return `${topbarHTML()}
  <div class="veil"></div>
  <div class="panel" style="width:1060px">
    <h2>The Ash Merchant</h2>
    <p>"Cards, curios, and mercy — all priced fair, warden." &nbsp;·&nbsp; You carry <b style="color:#ffd98a">${S.gold} gold</b></p>
    <div class="shop-grid">${cards}${relic}${potion}</div>
    <div style="display:flex;gap:14px;justify-content:center;margin-top:18px">
      <button class="skip-btn" id="shop-remove" ${sh.removed || S.gold < sh.removePrice ? 'disabled style="opacity:.45"' : ''}>Remove a card — ${sh.removePrice} gold</button>
      <button class="skip-btn" id="shop-heal" ${sh.healed || S.gold < sh.healPrice ? 'disabled style="opacity:.45"' : ''}>Hot meal, heal 30% — ${sh.healPrice} gold</button>
      <button class="skip-btn" id="shop-leave" style="border-color:#ffb066;color:#ffe2ae">Leave the shop</button>
    </div>
  </div>`;
}
function bindShop() {
  bindTopbar();
  document.querySelectorAll('[data-buy]').forEach(el => {
    el.onclick = () => { initAudio(); if (E.buyShopCard(Number(el.dataset.buy))) { S.events = []; render(); } };
  });
  const br = $('#buy-relic'); if (br) br.onclick = () => { initAudio(); if (E.buyShopRelic()) { S.events = []; render(); } };
  const bp = $('#buy-potion'); if (bp) bp.onclick = () => { initAudio(); if (E.buyShopPotion()) { S.events = []; render(); } };
  $('#shop-heal').onclick = () => { initAudio(); if (E.buyShopHeal()) { S.events = []; render(); } };
  $('#shop-remove').onclick = () => { sfx.click(); overlay = { kind: 'deck', mode: 'remove', after: () => {} }; render(); };
  $('#shop-leave').onclick = () => { sfx.click(); E.backToMap(); render(); };
}

function eventHTML() {
  const ev = S.event, def = ev.def;
  const body = ev.result
    ? `<p style="max-width:620px;margin:0 auto">${esc(ev.result)}</p>
       <button class="skip-btn" id="event-continue" style="border-color:#ffb066;color:#ffe2ae">Climb on</button>`
    : `<p style="max-width:640px;margin:0 auto">${esc(def.text)}</p>
       <div class="event-choices">${def.choices.map((c, i) =>
         `<button class="event-choice" data-choice="${i}" ${c.needGold && S.gold < c.needGold ? 'disabled' : ''}>${c.label}${c.needGold && S.gold < c.needGold ? ' (not enough gold)' : ''}</button>`).join('')}
       </div>`;
  return `${topbarHTML()}
  <div class="veil"></div>
  <div class="panel" style="width:800px">
    <div class="event-art">${icon(def.glyph, def.hue, 140)}</div>
    <h2>${esc(def.name)}</h2>
    ${body}
  </div>`;
}
function bindEvent() {
  bindTopbar();
  document.querySelectorAll('[data-choice]').forEach(el => {
    el.onclick = () => {
      initAudio();
      const result = E.eventChoice(Number(el.dataset.choice));
      S.events = [];
      if (S.over) { render(); return; }
      if (result === 'upgradeChoice') {
        overlay = { kind: 'deck', mode: 'upgrade', after: () => { S.event.result = 'Your reflection nods, satisfied. The card gleams.'; } };
        render(); return;
      }
      S.event.result = result;
      render();
    };
  });
  const cont = $('#event-continue');
  if (cont) cont.onclick = () => { sfx.click(); E.backToMap(); render(); };
}

function endHTML() {
  const won = S.over && S.over.won;
  const score = E.scoreBreakdown();
  const rows = score.rows.map(([label, val]) => `<div><span>${label}</span><b>${val}</b></div>`).join('');
  return `<div class="title-wrap">
    <div class="title-flame">${icon(won ? 'crown' : 'skull', won ? 42 : 250, 74)}</div>
    <div class="end-title ${won ? '' : 'lost'}">${won ? 'THE SPIRE BURNS BRIGHT' : 'ASHES TO ASHES'}</div>
    <div class="game-sub">${won ? 'The Mother of Cinders is dead. Dawn comes to the Hollow Spire.' :
      `You fell on floor ${S.pos ? S.pos.r + 1 : 1}. The spire keeps your lantern.`}</div>
    <div class="score-table">${rows}
      <div class="total"><span>Final Score${S.ascension ? ' (' + E.ASCENSIONS[S.ascension].name + ')' : ''}</span><span>${score.total}</span></div>
    </div>
    <div class="title-foot">Deck of ${S.deck.length} · ${S.relics.length} relics · seed #${S.seed}</div>
    <div class="title-menu" style="margin-top:22px">
      <button class="big-btn" id="btn-again">Climb Again</button>
      <button class="ghost-btn" id="btn-title">Back to Title</button>
    </div>
  </div>`;
}
function bindEnd() {
  $('#btn-again').onclick = () => { initAudio(); sfx.power(); titleSeed = Math.floor(Math.random() * 900000) + 1000; startRun(titleSeed, titleAscension); };
  $('#btn-title').onclick = () => { sfx.click(); S.screen = 'title'; S.over = null; render(); };
}

// ---------- overlays ----------
function overlayHTML() {
  if (!overlay) return '';
  if (overlay.kind === 'help') {
    return `<div class="veil" data-close="1"></div>
    <div class="panel" style="width:920px;text-align:left">
      <h2 style="text-align:center">How to Play</h2>
      <div class="help-cols">
        <div style="flex:1.25">
          <h3>The Climb</h3>
          <p>You are the <b>Ashwarden</b>. Climb <b>15 floors</b> of the Hollow Spire, forging your deck as you go, and slay the <b>Mother of Cinders</b> at the crown. Death ends the run — every climb shuffles a new map, new cards, new relics.</p>
          <h3 style="margin-top:14px">Combat</h3>
          <p>Each turn you draw <b>5 cards</b> and gain <b>3 Energy</b>. Click a card to play it; attacks ask for a target. Enemies telegraph their <b>intent</b> above their heads — block the big hits, race the buffers, mind the charge. <b>Block</b> absorbs damage and fades each turn.</p>
          <p style="margin-top:8px"><b>Vulnerable</b> +50% damage taken · <b>Weak</b> −25% damage dealt · <b>Burn</b> ticks at turn start · <b>Strength / Dexterity</b> empower attacks and Block · <b>Thorns</b> punish attackers.</p>
        </div>
        <div style="flex:1">
          <h3>Build Your Deck</h3>
          <p>Win fights to draft <b>1 of 3 cards</b> (or skip — a lean deck is a strong deck). <b>Elites</b> guard relics. <b>Rest</b> to heal or upgrade. <b>Shops</b> sell cards and remove dead weight. Powers stay in play all combat; Exhaust cards burn away after one use.</p>
          <h3 style="margin-top:14px">Controls</h3>
          <ul>
            <li><span class="kbd">1</span>–<span class="kbd">9</span> play a card</li>
            <li><span class="kbd">Enter</span> end turn</li>
            <li><span class="kbd">D</span> view deck &nbsp; <span class="kbd">H</span> help</li>
            <li><span class="kbd">M</span> mute &nbsp; <span class="kbd">Esc</span> pause / cancel</li>
          </ul>
        </div>
      </div>
      <div style="text-align:center"><button class="skip-btn" data-close="1">Close</button></div>
    </div>`;
  }
  if (overlay.kind === 'pause') {
    return `<div class="veil" data-close="1"></div>
    <div class="panel" style="width:460px">
      <h2>Paused</h2>
      <p>The embers hold their breath.</p>
      <div class="event-choices">
        <button class="event-choice" data-close="1"><b>Resume</b> the climb</button>
        <button class="event-choice" id="pause-help"><b>How to Play</b></button>
        <button class="event-choice" id="pause-mute"><b>${isMuted() ? 'Unmute' : 'Mute'}</b> sound</button>
        <button class="event-choice" id="pause-restart"><b>Abandon run</b> — start over, new seed</button>
        <button class="event-choice" id="pause-title"><b>Quit</b> to title</button>
      </div>
    </div>`;
  }
  // deck / pile grids
  const isDeck = overlay.kind === 'deck';
  const cards = (isDeck ? [...S.deck] : overlay.cards)
    .sort((a, b) => CARD_BY_ID[a.id].name.localeCompare(CARD_BY_ID[b.id].name));
  const mode = overlay.mode || 'view';
  const title = isDeck
    ? (mode === 'upgrade' ? 'Choose a card to upgrade' : mode === 'remove' ? 'Choose a card to remove' : `Your Deck — ${S.deck.length} cards`)
    : `${overlay.title} — ${cards.length} cards`;
  const grid = cards.map(inst => {
    const clickable = isDeck && ((mode === 'upgrade' && !inst.up) || mode === 'remove');
    return `<div class="${clickable ? 'pick-card' : ''}" ${clickable ? `data-deckcard="${inst.uid}" style="cursor:pointer"` : ''}
      ${mode === 'upgrade' && inst.up ? 'style="opacity:.45"' : ''}>${cardHTML(inst, { small: true })}</div>`;
  }).join('') || '<p style="color:#a98d6e">Empty.</p>';
  return `<div class="veil" data-close="1"></div>
  <div class="panel" style="width:1080px">
    <h2>${title}</h2>
    ${isDeck && mode === 'view' ? `<p>${S.deck.filter(c => CARD_BY_ID[c.id].type === 'attack').length} attacks ·
      ${S.deck.filter(c => CARD_BY_ID[c.id].type === 'skill').length} skills ·
      ${S.deck.filter(c => CARD_BY_ID[c.id].type === 'power').length} powers ·
      ${S.deck.filter(c => c.up).length} upgraded</p>` : ''}
    <div class="deck-grid">${grid}</div>
    <button class="skip-btn" data-close="1">${mode === 'view' ? 'Close' : 'Cancel'}</button>
  </div>`;
}
function bindOverlay() {
  document.querySelectorAll('[data-close]').forEach(el => {
    el.onclick = () => { sfx.click(); overlay = null; render(); };
  });
  const ph = $('#pause-help'); if (ph) ph.onclick = () => { overlay = { kind: 'help' }; render(); };
  const pm = $('#pause-mute'); if (pm) pm.onclick = () => { initAudio(); setMuted(!isMuted()); render(); };
  const pr = $('#pause-restart'); if (pr) pr.onclick = () => { titleSeed = Math.floor(Math.random() * 900000) + 1000; startRun(titleSeed, titleAscension); };
  const pt = $('#pause-title'); if (pt) pt.onclick = () => { overlay = null; S.screen = 'title'; render(); };
  document.querySelectorAll('[data-deckcard]').forEach(el => {
    el.onclick = () => {
      initAudio();
      const cardUid = Number(el.dataset.deckcard);
      if (overlay.mode === 'upgrade') { E.upgradeCard(cardUid); S.events = []; }
      else if (overlay.mode === 'remove') {
        if (S.screen === 'shop') { if (!E.buyShopRemove(cardUid)) return; }
        else E.removeCard(cardUid);
        S.events = [];
      }
      const after = overlay.after;
      overlay = null;
      if (after) after();
      render();
    };
  });
}

// ---------- floating text & event animation ----------
function stagePoint(el) {
  const r = el.getBoundingClientRect(), sr = stage.getBoundingClientRect();
  return { x: (r.left + r.width / 2 - sr.left) / scale, y: (r.top + r.height / 2 - sr.top) / scale };
}
function floaterAt(el, text, color, size = 30) {
  if (!el) return;
  const p = stagePoint(el);
  floater(p.x, p.y - 40, text, color, size);
}
function floater(x, y, text, color, size = 30) {
  const d = document.createElement('div');
  d.className = 'floater';
  d.textContent = text;
  d.style.cssText = `left:${x + (Math.random() * 36 - 18)}px;top:${y}px;color:${color};font-size:${size}px`;
  fxEl.appendChild(d);
  setTimeout(() => d.remove(), 1100);
}
function flyCard(el) {
  if (SHOT) return;
  const r = el.getBoundingClientRect(), sr = stage.getBoundingClientRect();
  const clone = el.cloneNode(true);
  clone.className = 'fly-card';
  clone.style.cssText = `left:${(r.left - sr.left) / scale}px;top:${(r.top - sr.top) / scale}px;` +
    `width:${r.width / scale}px;transform:none;margin:0`;
  fxEl.appendChild(clone);
  requestAnimationFrame(() => {
    clone.style.left = '554px'; clone.style.top = '150px';
    clone.style.transform = 'scale(.72) rotate(-4deg)'; clone.style.opacity = '0';
  });
  setTimeout(() => clone.remove(), 420);
}
function showBanner(text) {
  const b = $('#turnbanner');
  if (!b || SHOT) return;
  b.textContent = text;
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
}

async function drainEvents() {
  const events = S.events.splice(0);
  if (!events.length) return;
  animating = true;
  for (const ev of events) {
    const foeEl = ev.who && ev.who !== 'hero' ? document.getElementById('foe-' + ev.who) : null;
    const heroEl = document.getElementById('hero');
    if (ev.t === 'sound') {
      if (ev.name === 'hit') sfx.hit(false);
      else if (ev.name === 'hitBig') sfx.hit(true);
      else if (sfx[ev.name]) sfx[ev.name]();
    } else if (ev.t === 'banner') { showBanner(ev.text); await sleep(340); }
    else if (ev.t === 'dmg' || ev.t === 'burnTick') {
      const el = ev.who === 'hero' ? heroEl : foeEl;
      if (display) {
        if (ev.who === 'hero') { display.heroHp -= ev.amt; display.heroBlock = Math.max(0, display.heroBlock - (ev.blocked || 0)); }
        else if (display.foes[ev.who]) { display.foes[ev.who].hp -= ev.amt; display.foes[ev.who].block = Math.max(0, display.foes[ev.who].block - (ev.blocked || 0)); }
        refreshBars();
      }
      if (el) {
        el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
        const label = ev.amt > 0 ? `-${ev.amt}` : 'Blocked';
        floaterAt(el, ev.thorns ? `${label} thorns` : label,
          ev.who === 'hero' ? '#ff8a7a' : ev.t === 'burnTick' ? '#ffb066' : '#ffe2ae',
          ev.amt >= 14 ? 42 : 31);
        if (ev.blocked > 0 && ev.amt > 0) floaterAt(el, `Blocked ${ev.blocked}`, '#a8c8e8', 20);
      }
      await sleep(ev.who === 'hero' ? 330 : 250);
    } else if (ev.t === 'heal') {
      if (display) { display.heroHp += ev.amt; refreshBars(); }
      floaterAt(heroEl, `+${ev.amt}`, '#8ef0a8', 30);
      await sleep(200);
    } else if (ev.t === 'block') {
      const el = ev.who === 'hero' ? heroEl : foeEl;
      if (display) {
        if (ev.who === 'hero') display.heroBlock += ev.amt;
        else if (display.foes[ev.who]) display.foes[ev.who].block += ev.amt;
        refreshBars();
      }
      floaterAt(el, `+${ev.amt} Block`, '#a8c8e8', 22);
      await sleep(150);
    } else if (ev.t === 'status') {
      const el = ev.who === 'hero' ? heroEl : foeEl;
      floaterAt(el, `${ev.n > 0 ? '+' : ''}${ev.n} ${ev.kind}`, '#c9a8ff', 21);
      await sleep(140);
    } else if (ev.t === 'energy') {
      floater(96, 600, `+${ev.amt} Energy`, '#ffd98a', 24);
      await sleep(120);
    } else if (ev.t === 'lunge' && foeEl && !SHOT) {
      foeEl.style.transform = 'translateX(-34px)';
      await sleep(150);
      foeEl.style.transform = '';
    } else if (ev.t === 'die' && foeEl) {
      foeEl.classList.add('dead');
      await sleep(220);
    }
  }
  animating = false;
}
function refreshBars() {
  // Re-render only the fighter blocks so bars track the animation snapshot.
  if (S.screen !== 'combat' || !S.combat) return;
  const hero = document.getElementById('hero');
  if (hero) hero.outerHTML = heroHTML();
  const foes = document.getElementById('foes');
  if (foes) {
    foes.innerHTML = S.combat.foes.map(fighterHTML).join('');
    document.querySelectorAll('[data-foe]').forEach(el => {
      el.onclick = () => onFoeClick(Number(el.dataset.foe));
    });
  }
  bindTooltips();
}

// ---------- tooltips ----------
function bindTooltips() {
  document.querySelectorAll('[data-tip]').forEach(el => {
    el.onmouseenter = () => {
      const [title, sub, body] = el.dataset.tip.split('|');
      tipEl.innerHTML = `${title}${sub ? `<div class="tip-sub">${sub}</div>` : ''}${body ? `<div>${body}</div>` : ''}`;
      tipEl.style.opacity = '1';
    };
    el.onmousemove = e => {
      const sr = stage.getBoundingClientRect();
      const x = (e.clientX - sr.left) / scale, y = (e.clientY - sr.top) / scale;
      tipEl.style.left = Math.min(960, Math.max(8, x + 18)) + 'px';
      tipEl.style.top = Math.min(610, y + 22) + 'px';
    };
    el.onmouseleave = () => { tipEl.style.opacity = '0'; };
  });
}

// ---------- keyboard ----------
addEventListener('keydown', e => {
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  if (key === 'm') { initAudio(); setMuted(!isMuted()); render(); return; }
  if (key === 'escape') {
    if (overlay) { overlay = null; render(); }
    else if (selectedHand >= 0 || selectedPotion >= 0) { selectedHand = -1; selectedPotion = -1; render(); }
    else if (S.screen !== 'title' && S.screen !== 'end') { overlay = { kind: 'pause' }; render(); }
    return;
  }
  if (overlay) return;
  if (key === 'h') { overlay = { kind: 'help' }; render(); return; }
  if (key === 'd' && S.screen !== 'title' && S.screen !== 'end') { overlay = { kind: 'deck', mode: 'view' }; render(); return; }
  if (S.screen === 'combat' && !animating) {
    if (key >= '1' && key <= '9') {
      const i = Number(key) - 1;
      const el = document.querySelector(`[data-hand="${i}"]`);
      if (el) onCardClick(i, el);
    } else if (key === 'enter' || key === ' ') { e.preventDefault(); doEndTurn(); }
  } else if (S.screen === 'title' && key === 'enter') {
    initAudio(); sfx.power(); startRun(titleSeed, titleAscension);
  }
});
addEventListener('pointerdown', () => initAudio(), { once: true });

// ---------- render dispatch ----------
function render() {
  const act = S.pos ? E.actOf(S.pos.r) : 0;
  paintBackground($('#bg').getContext('2d'), S.screen, act);
  let html = '', bind = null;
  if (S.screen === 'title') { html = titleHTML(); bind = bindTitle; }
  else if (S.screen === 'map') { html = mapHTML(); bind = bindMap; }
  else if (S.screen === 'combat') { html = combatHTML(); bind = bindCombat; }
  else if (S.screen === 'reward') { html = rewardHTML(); bind = bindReward; }
  else if (S.screen === 'rest') { html = restHTML(); bind = bindRest; }
  else if (S.screen === 'shop') { html = shopHTML(); bind = bindShop; }
  else if (S.screen === 'event') { html = eventHTML(); bind = bindEvent; }
  else if (S.screen === 'end') { html = endHTML(); bind = bindEnd; }
  screenEl.innerHTML = html + overlayHTML();
  if (bind) bind();
  bindOverlay();
  bindTooltips();
}

// ---------- screenshot staging (?shot=start|play|map|end&seed=1) ----------
function stageShot() {
  document.body.classList.add('shot');
  const seed = Number(params.get('seed') || 1);
  titleSeed = seed;
  if (SHOT === 'start') { S.screen = 'title'; render(); return; }
  E.newRun(seed, SHOT === 'play' ? 1 : 0);
  if (SHOT === 'map') {
    // Walk a plausible path to floor 6 so the road behind is visible.
    let node = S.map[0][1] || S.map[0][0];
    for (let r = 0; r <= 5; r++) {
      node.visited = true;
      S.pos = { r: node.r, c: node.c };
      if (r < 5) node = S.map[r + 1].find(n => n.c === node.edges[0]) || S.map[r + 1][0];
    }
    S.hp = 66; S.gold = 132;
    S.relics = ['ember-charm', 'whetstone', 'lucky-cinder'];
    S.potions = ['fire', 'block', null];
    for (const id of ['flame-wave', 'twin-fangs', 'iron-stance', 'expose']) E.gainCard(id);
    S.deck[0].up = true;
    S.screen = 'map'; render(); return;
  }
  if (SHOT === 'play') {
    S.pos = { r: 5, c: 3 };
    S.currentNode = { r: 5, c: 3, type: 'battle', edges: [], visited: true };
    S.hp = 58; S.gold = 164;
    S.relics = ['ember-charm', 'whetstone', 'lucky-cinder', 'ashen-idol'];
    S.potions = ['fire', 'block', null];
    for (const id of ['flame-wave', 'ember-heart', 'twin-fangs', 'starfall', 'iron-stance', 'expose']) E.gainCard(id);
    E.startCombat('battle');
    const cb = S.combat;
    // A readable mid-fight: knight winding up, witch about to hex.
    cb.foes = cb.foes.slice(0, 2);
    while (cb.foes.length < 2) cb.foes.push({ ...cb.foes[0], uid: 900 + cb.foes.length });
    const knight = cb.foes[0], witch = cb.foes[1];
    Object.assign(knight, { defId: 'cinder-knight', name: 'Cinder Knight', art: 'knight', hue: 210, hp: 41, maxHp: 63, block: 0, status: { vulnerable: 2 }, intent: { kind: 'attack', dmg: 11 } });
    Object.assign(witch, { defId: 'veil-witch', name: 'Veil Witch', art: 'witch', hue: 285, hp: 38, maxHp: 52, block: 6, status: { burn: 3 }, intent: { kind: 'debuff', status: 'vulnerable', n: 2 } });
    cb.hand = [
      { id: 'flame-wave', up: false, uid: 801 }, { id: 'cinder-slash', up: true, uid: 802 },
      { id: 'iron-stance', up: false, uid: 803 }, { id: 'expose', up: false, uid: 804 },
      { id: 'ember-dart', up: false, uid: 805 },
    ];
    cb.energy = 3; cb.pBlock = 8;
    cb.pStatus = { strength: 1, thorns: 2 };
    cb.drawPile = cb.drawPile.slice(0, 6);
    cb.discard = [{ id: 'strike', up: false, uid: 806 }, { id: 'defend', up: false, uid: 807 }, { id: 'ignite', up: false, uid: 808 }];
    S.log = ['Veil Witch is hexing you!', 'You play Ember Heart.', 'Cinder Knight braces.'];
    S.events = [];
    S.screen = 'combat'; render(); return;
  }
  if (SHOT === 'end') {
    S.pos = { r: 14, c: 3 };
    S.hp = 38; S.gold = 214;
    S.relics = ['ember-charm', 'whetstone', 'lucky-cinder', 'ashen-idol', 'phoenix-feather'];
    for (const id of ['flame-wave', 'starfall', 'grand-kindling', 'twin-fangs', 'iron-stance', 'expose', 'ember-heart', 'pyre-nova']) E.gainCard(id);
    S.stats = { kills: 23, elites: 3, floors: 15, cardsPlayed: 148, damageDealt: 1210, goldEarned: 640 };
    S.over = { won: true };
    S.screen = 'end'; render(); return;
  }
  render();
}

// ---------- boot ----------
fitStage();
if (SHOT) stageShot();
else { S.screen = 'title'; render(); }
requestAnimationFrame(emberLoop);
