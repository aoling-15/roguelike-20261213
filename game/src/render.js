// render.js — DOM rendering for every screen (cover, map, combat, reward,
// rest, shop, event, treasure, win/lose) plus HUD and modals. DOM (not
// canvas) for cards/enemies keeps text crisp at screenshot size. This file
// only reads state and emits HTML with data-action attributes; input.js and
// main.js own what clicks mean. Enemy/player art is procedural inline SVG —
// the asset manifest is the ART table below, no external files.

import { cardDef, cardText, RARITY } from './cards.js';
import { intentLabel } from './enemies.js';
import { RELICS } from './relics.js';
import { NODE_META, reachableNodes, FLOORS } from './map.js';
import { score } from './state.js';
import { isMuted } from './audio.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---- procedural character art (silhouette + glowing eyes per kind) --------
const ART = {
  imp: (c) => `<path d="M50 18 L38 4 L44 22 Q28 30 30 52 L20 78 L34 70 L38 92 L48 76 L58 92 L62 70 L76 78 L66 52 Q68 30 52 22 L58 4 Z" fill="${c}"/><circle cx="43" cy="42" r="4" fill="#ffe27a"/><circle cx="57" cy="42" r="4" fill="#ffe27a"/><path d="M42 58 Q50 64 58 58" stroke="#2b0d05" stroke-width="3" fill="none"/>`,
  hound: (c) => `<path d="M14 62 Q10 40 34 36 L52 24 L62 34 L84 30 L92 44 L74 50 L70 78 L58 78 L56 60 L34 62 L30 80 L18 80 Z" fill="${c}"/><path d="M52 24 L46 8 L60 18 Z" fill="${c}"/><circle cx="76" cy="40" r="4" fill="#ffb347"/><path d="M84 48 L92 44 L88 54 Z" fill="#f5e6c8"/>`,
  bat: (c) => `<path d="M50 34 Q34 12 8 18 Q20 30 14 44 Q28 42 34 56 L42 48 L44 66 L50 56 L56 66 L58 48 L66 56 Q72 42 86 44 Q80 30 92 18 Q66 12 50 34Z" fill="${c}"/><circle cx="44" cy="42" r="3.5" fill="#ff6b6b"/><circle cx="56" cy="42" r="3.5" fill="#ff6b6b"/><path d="M46 52 L49 58 L52 52 L55 58 L58 52" stroke="#fff" stroke-width="2" fill="none"/>`,
  cultist: (c) => `<path d="M50 6 Q66 20 64 40 L74 92 L26 92 L36 40 Q34 20 50 6Z" fill="${c}"/><ellipse cx="50" cy="34" rx="11" ry="13" fill="#1a0f14"/><circle cx="45" cy="33" r="3" fill="#ffb347"/><circle cx="55" cy="33" r="3" fill="#ffb347"/><path d="M50 56 Q58 68 50 80 Q42 68 50 56Z" fill="#ff9f2e"/>`,
  golem: (c) => `<path d="M30 22 L70 22 L78 44 L88 40 L90 78 L74 78 L70 56 L64 92 L36 92 L30 56 L26 78 L10 78 L12 40 L22 44Z" fill="${c}"/><path d="M30 22 L50 12 L70 22 L64 34 L36 34Z" fill="${c}" opacity=".8"/><circle cx="42" cy="28" r="3.5" fill="#ff9f2e"/><circle cx="58" cy="28" r="3.5" fill="#ff9f2e"/><path d="M38 48 L48 58 L44 72 M62 44 L56 60" stroke="#ff7b2e" stroke-width="3" fill="none"/>`,
  wraith: (c) => `<path d="M50 8 Q72 16 70 44 L76 88 L62 76 L54 92 L46 76 L36 90 L28 74 L24 88 L30 44 Q28 16 50 8Z" fill="${c}" opacity=".92"/><ellipse cx="50" cy="36" rx="12" ry="15" fill="#0d2229"/><circle cx="45" cy="34" r="3" fill="#bffcff"/><circle cx="55" cy="34" r="3" fill="#bffcff"/><ellipse cx="50" cy="48" rx="4" ry="6" fill="#bffcff" opacity=".7"/>`,
  knight: (c) => `<path d="M50 4 L58 20 L72 26 L68 52 L78 92 L58 92 L54 64 L46 64 L42 92 L22 92 L32 52 L28 26 L42 20Z" fill="${c}"/><path d="M38 30 L62 30 L60 44 L40 44Z" fill="#2b2110"/><circle cx="45" cy="37" r="3" fill="#ff9f2e"/><circle cx="55" cy="37" r="3" fill="#ff9f2e"/><path d="M50 4 Q66 -2 74 8 Q60 12 54 18Z" fill="#c0392b"/><rect x="70" y="44" width="6" height="34" fill="#dfe6ee" transform="rotate(18 73 61)"/>`,
  serpent: (c) => `<path d="M22 92 Q14 66 36 58 Q60 50 52 32 Q46 16 62 10 L80 16 L70 28 Q82 44 66 58 Q50 72 58 92Z" fill="${c}"/><path d="M62 10 L56 -2 L70 6 L74 -4 L78 8Z" fill="#f39c12"/><circle cx="66" cy="20" r="3.5" fill="#ffe27a"/><path d="M78 24 L90 20 M78 27 L90 29" stroke="#e74c3c" stroke-width="2.5"/>`,
  brute: (c) => `<path d="M34 20 Q50 8 66 20 L84 30 L92 66 L76 70 L72 94 L56 94 L52 72 L44 72 L40 94 L24 94 L20 66 L8 58 L16 30Z" fill="${c}"/><path d="M34 20 L26 2 L42 12 M66 20 L74 2 L58 12" fill="#e8dcc0"/><circle cx="43" cy="34" r="4" fill="#ffd23e"/><circle cx="57" cy="34" r="4" fill="#ffd23e"/><path d="M40 50 L46 44 L50 52 L54 44 L60 50 L56 58 L44 58Z" fill="#f5e6c8"/><path d="M36 66 Q50 58 64 66 L60 78 Q50 72 40 78Z" fill="#ff7b2e" opacity=".85"/>`,
  witch: (c) => `<path d="M50 2 L66 30 L84 34 L64 40 L72 94 L28 94 L36 40 L16 34 L34 30Z" fill="${c}"/><ellipse cx="50" cy="44" rx="11" ry="12" fill="#e8c39e"/><circle cx="45" cy="43" r="2.8" fill="#2b0d2e"/><circle cx="55" cy="43" r="2.8" fill="#2b0d2e"/><path d="M44 54 Q50 58 56 54" stroke="#7d3c5e" stroke-width="2.5" fill="none"/><circle cx="78" cy="60" r="8" fill="#c39bd3" opacity=".9"/>`,
  sovereign: (c) => `<path d="M50 14 Q78 8 84 38 L96 30 L88 56 Q92 80 76 94 L24 94 Q8 80 12 56 L4 30 L16 38 Q22 8 50 14Z" fill="${c}"/><path d="M30 16 L24 -2 L40 10 L50 -6 L60 10 L76 -2 L70 16 Q50 8 30 16Z" fill="#f7dc6f"/><circle cx="40" cy="42" r="5" fill="#fff3b0"/><circle cx="60" cy="42" r="5" fill="#fff3b0"/><path d="M34 62 Q50 76 66 62 L60 74 L54 64 L48 76 L42 64 L36 72Z" fill="#7b241c"/><path d="M50 80 Q58 90 50 98 Q42 90 50 80Z" fill="#ffb347"/>`,
};

export function enemyArt(kind, color, cls = '') {
  return `<svg class="art ${cls}" viewBox="0 0 100 100" aria-hidden="true">${(ART[kind] || ART.imp)(color)}</svg>`;
}

export function witchArt(cls = '') {
  return `<svg class="art ${cls}" viewBox="0 0 100 110" aria-hidden="true">
    <path d="M50 2 L68 34 L88 40 L64 46 L76 106 L24 106 L36 46 L12 40 L32 34Z" fill="#3b2d4d"/>
    <path d="M50 2 L68 34 L56 40 L44 40 L32 34Z" fill="#54406e"/>
    <ellipse cx="50" cy="52" rx="12" ry="13" fill="#f0c8a0"/>
    <path d="M38 48 Q36 74 42 84 L46 60 M62 48 Q64 74 58 84 L54 60" fill="#e25822"/>
    <circle cx="45" cy="51" r="2.8" fill="#241433"/><circle cx="55" cy="51" r="2.8" fill="#241433"/>
    <path d="M45 61 Q50 65 55 61" stroke="#a34d68" stroke-width="2.5" fill="none"/>
    <rect x="76" y="34" width="5" height="66" rx="2" fill="#6e4a2f" transform="rotate(8 78 67)"/>
    <path d="M84 14 Q94 28 84 40 Q74 28 84 14Z" fill="#ff9f2e"/>
    <path d="M84 22 Q89 30 84 36 Q79 30 84 22Z" fill="#ffe27a"/>
  </svg>`;
}

function spireArt() {
  return `<svg class="spire" viewBox="0 0 400 520" aria-hidden="true">
    <path d="M200 6 L238 120 L262 300 L286 520 L114 520 L138 300 L162 120Z" fill="#171021"/>
    <path d="M200 6 L238 120 L262 300 L286 520 L200 520Z" fill="#211631"/>
    ${[70, 130, 195, 265, 340, 420].map((y, i) => `<rect x="${188 + (i % 2) * 26 - 13}" y="${y}" width="13" height="20" rx="6" fill="#ffb347" opacity="${0.95 - i * 0.1}"/>`).join('')}
    <path d="M200 6 Q222 34 200 58 Q178 34 200 6Z" fill="#ff9f2e"/>
    <path d="M0 520 L90 452 L150 520 M250 520 L322 442 L400 520Z" fill="#100a18"/>
  </svg>`;
}

// ---- cards ------------------------------------------------------------------
export function cardHtml(inst, opts = {}) {
  const def = cardDef(inst);
  const rarity = RARITY[def.rarity];
  const playable = opts.playable !== false;
  const sel = opts.selected ? ' selected' : '';
  const style = opts.style ? ` style="${opts.style}"` : '';
  const action = opts.action ? ` data-action="${opts.action}" data-index="${opts.index ?? ''}" data-uid="${inst.uid}"` : '';
  return `<div class="card type-${def.type} rarity-${def.rarity}${playable ? '' : ' unplayable'}${sel}"${style}${action}
      title="${esc(def.name)} — ${esc(cardText(def))}">
    <div class="card-cost">${def.cost}</div>
    <div class="card-name">${esc(def.name)}</div>
    <div class="card-art" style="background:radial-gradient(circle at 50% 35%, hsl(${def.hue} 85% 52%), hsl(${def.hue} 70% 22%) 78%)"><span>${def.icon}</span></div>
    <div class="card-type">${def.type} · <span style="color:${rarity.color}">${rarity.label}</span></div>
    <div class="card-text">${esc(cardText(def))}</div>
    ${opts.price != null ? `<div class="card-price">🪙 ${opts.price}</div>` : ''}
    ${opts.keyHint != null ? `<div class="card-key">${opts.keyHint}</div>` : ''}
  </div>`;
}

// ---- HUD ----------------------------------------------------------------------
function hud(app) {
  const run = app.run;
  if (!run || app.screen === 'cover') return '';
  const hpPct = Math.max(0, (run.hp / run.maxHp) * 100);
  const relics = run.relics.map((id) =>
    `<span class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].desc)}">${RELICS[id].icon}</span>`).join('');
  return `<header id="hud">
    <div class="hud-brand">🔥 EMBERDECK</div>
    <div class="hud-hp" title="Health"><span class="hud-hp-num">♥ ${run.hp}/${run.maxHp}</span>
      <div class="hud-hp-bar"><div style="width:${hpPct}%"></div></div></div>
    <div class="hud-item" title="Gold">🪙 ${run.gold}</div>
    <div class="hud-item" title="Floor">🏰 Floor ${Math.min(run.floor + 1, FLOORS)}/${FLOORS}</div>
    <button class="hud-btn" data-action="view-deck" title="View deck (D)">🂠 Deck ${run.deck.length}</button>
    <div class="hud-relics">${relics}</div>
    <button class="hud-btn" data-action="mute" title="Mute (M)">${isMuted() ? '🔇' : '🔊'}</button>
    <button class="hud-btn" data-action="help" title="Help (H)">?</button>
  </header>`;
}

// ---- screens --------------------------------------------------------------------
function coverScreen(app) {
  return `<section class="screen cover">
    <div class="cover-art">${spireArt()}<div class="cover-witch">${witchArt()}</div></div>
    <div class="cover-main">
      <div class="cover-kicker">A ROGUELIKE DECKBUILDER</div>
      <h1 class="cover-title">EMBER<span>DECK</span></h1>
      <div class="cover-sub">Ashes of the Fallen Spire</div>
      <p class="cover-blurb">You are the last ash-witch. Climb the burning spire floor by floor,
        draft a deck of ember and ash, read every enemy's intent — and dethrone the Cinder Sovereign.</p>
      <div class="cover-actions">
        <button class="btn btn-big btn-primary" data-action="start-run">▶ Start Run</button>
        <button class="btn btn-big" data-action="help">How to Play</button>
      </div>
      <div class="cover-seed">Seed <input id="seed-input" value="${esc(app.seedDraft)}" maxlength="12" aria-label="Run seed">
        <span>same seed, same spire</span></div>
      <div class="cover-features">
        <span>🃏 37 cards</span><span>💀 Elites &amp; a boss</span><span>🗺 Branching map</span><span>🔥 Burn combos</span><span>🏺 14 relics</span>
      </div>
    </div>
  </section>`;
}

function mapScreen(app) {
  const run = app.run;
  const reach = new Set(reachableNodes(run).map((n) => n.id));
  const H = 920, rowH = H / FLOORS;
  const yOf = (n) => H - (n.floor * rowH + rowH / 2);
  let lines = '';
  for (const n of run.map.nodes) {
    for (const linkId of n.links) {
      const up = run.map.nodes.find((m) => m.id === linkId);
      const active = reach.has(up.id) && (run.currentNode === n.id || run.currentNode == null);
      lines += `<line x1="${n.x * 1000}" y1="${yOf(n)}" x2="${up.x * 1000}" y2="${yOf(up)}" class="map-line${active ? ' active' : ''}${n.visited && up.visited ? ' travelled' : ''}"/>`;
    }
  }
  const nodes = run.map.nodes.map((n) => {
    const meta = NODE_META[n.type];
    const cls = ['map-node', `node-${n.type}`,
      reach.has(n.id) ? 'reachable' : '',
      n.visited ? 'visited' : '',
      run.currentNode === n.id ? 'current' : ''].join(' ');
    return `<button class="${cls}" style="left:${n.x * 100}%;bottom:${n.floor * rowH + rowH / 2}px"
      ${reach.has(n.id) ? `data-action="enter-node" data-id="${n.id}"` : 'disabled'}
      title="${meta.label} — Floor ${n.floor + 1}">
      <span class="node-icon">${n.visited && run.currentNode !== n.id ? '✓' : meta.icon}</span>
      <span class="node-label">${meta.label}</span></button>`;
  }).join('');
  const legend = Object.values(NODE_META).map((m) => `<span>${m.icon} ${m.label}</span>`).join('');
  return `<section class="screen map-screen">
    <div class="screen-head"><h2>The Fallen Spire</h2>
      <p>${run.currentNode == null ? 'Choose your first room at the base of the spire.' : 'Choose the next room. The Sovereign waits at the crown.'}</p></div>
    <div class="map-scroll" id="map-scroll"><div class="map-board" style="height:${H}px">
      <svg class="map-lines" viewBox="0 0 1000 ${H}" preserveAspectRatio="none">${lines}</svg>${nodes}
    </div></div>
    <div class="map-legend">${legend}</div>
  </section>`;
}

function statusChips(e, isPlayer = false) {
  const chips = [];
  if (e.block > 0) chips.push(`<span class="chip chip-block" title="Block: absorbs damage">🛡 ${e.block}</span>`);
  if (e.burn > 0) chips.push(`<span class="chip chip-burn" title="Burn: takes this much damage each turn, then -1">🔥 ${e.burn}</span>`);
  if (e.vuln > 0) chips.push(`<span class="chip chip-vuln" title="Vulnerable: takes 50% more attack damage">💔 ${e.vuln}</span>`);
  if (e.weak > 0) chips.push(`<span class="chip chip-weak" title="Weak: deals 25% less attack damage">⬇ ${e.weak}</span>`);
  if (e.str) chips.push(`<span class="chip chip-str" title="Strength: +damage on attacks">💪 ${e.str}</span>`);
  if (isPlayer && e.frail > 0) chips.push(`<span class="chip chip-weak" title="Frail: gains 25% less Block">🦴 ${e.frail}</span>`);
  if (isPlayer && e.thorns > 0) chips.push(`<span class="chip chip-burn" title="Thorns">🌵 ${e.thorns}</span>`);
  if (isPlayer && e.powers) {
    if (e.powers.stoneSkin) chips.push(`<span class="chip chip-block" title="Stoneskin">⛰ ${e.powers.stoneSkin}/turn</span>`);
    if (e.powers.phoenix) chips.push(`<span class="chip chip-burn" title="Phoenix Form">🦅 Phoenix</span>`);
    if (e.powers.pyre) chips.push(`<span class="chip chip-burn" title="Heart of the Pyre">♥ Pyre</span>`);
  }
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '<div class="chips"></div>';
}

function combatScreen(app) {
  const { run, combat } = app;
  const selectedDef = app.selected != null && combat.hand[app.selected]
    ? cardDef(combat.hand[app.selected]) : null;
  const targeting = selectedDef && selectedDef.target === 'enemy';
  const anyPlayable = combat.hand.some((inst) => cardDef(inst).cost <= combat.energy);

  const enemies = combat.enemies.map((e, i) => {
    if (e.hp <= 0) return `<div class="enemy dead" data-enemy-index="${i}"><div class="ash-pile">🌫</div><div class="enemy-name">${esc(e.name)}</div></div>`;
    const intent = intentLabel(e.intent, e);
    const hpPct = Math.max(0, (e.hp / e.maxHp) * 100);
    return `<div class="enemy${targeting ? ' targetable' : ''}${e.boss ? ' boss' : ''}${e.elite ? ' elite' : ''}"
        data-enemy-index="${i}" ${targeting ? `data-action="target-enemy" data-index="${i}"` : ''}>
      <div class="intent intent-${e.intent.kind}" title="Next move">${intent.icon} ${intent.text}</div>
      ${enemyArt(e.kind, e.color)}
      <div class="enemy-name">${esc(e.name)}${e.enraged ? ' <span class="enraged">ENRAGED</span>' : ''}</div>
      <div class="hp-bar"><div class="hp-fill" style="width:${hpPct}%"></div><span>${e.hp}/${e.maxHp}</span></div>
      ${statusChips(e)}
    </div>`;
  }).join('');

  const hand = combat.hand.map((inst, i) => {
    const def = cardDef(inst);
    const mid = (combat.hand.length - 1) / 2;
    const rot = (i - mid) * 3.2;
    const lift = Math.abs(i - mid) * 5;
    return cardHtml(inst, {
      action: 'select-card', index: i, keyHint: i + 1,
      playable: def.cost <= combat.energy,
      selected: app.selected === i,
      style: `transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}`,
    });
  }).join('');

  const p = combat.player;
  return `<section class="screen combat-screen">
    <div class="battlefield" id="battlefield">
      <div class="player-side" data-player="1">
        ${witchArt('player-art')}
        <div class="enemy-name">Ash-Witch</div>
        <div class="hp-bar player-hp"><div class="hp-fill" style="width:${Math.max(0, run.hp / run.maxHp * 100)}%"></div><span>♥ ${run.hp}/${run.maxHp}</span></div>
        ${statusChips(p, true)}
      </div>
      <div class="enemies">${enemies}</div>
    </div>
    <div class="combat-bar">
      <div class="energy-orb" title="Energy">${combat.energy}<span>/${combat.maxEnergy}</span></div>
      <button class="pile" data-action="view-pile" data-pile="draw" title="Draw pile">🂠<b>${combat.drawPile.length}</b><small>Draw</small></button>
      <div class="combat-msg">${esc(app.message || (targeting ? `Choose a target for ${selectedDef.name} — Esc to cancel` : `Turn ${combat.turn} · ${combat.nodeType === 'boss' ? 'Slay the Sovereign!' : 'Play cards, then End Turn'}`))}</div>
      <button class="pile" data-action="view-pile" data-pile="discard" title="Discard pile">♻<b>${combat.discardPile.length}</b><small>Discard</small></button>
      <button class="pile" data-action="view-pile" data-pile="exhaust" title="Exhausted cards">🌫<b>${combat.exhaustPile.length}</b><small>Exhaust</small></button>
      <button class="btn btn-end${!anyPlayable ? ' pulse' : ''}" data-action="end-turn">End Turn ⏎</button>
    </div>
    <div class="hand">${hand || '<div class="hand-empty">No cards in hand — End Turn to draw.</div>'}</div>
  </section>`;
}

function rewardScreen(app) {
  const r = app.reward;
  const cards = r.choices.map((inst, i) =>
    cardHtml(inst, { action: 'pick-reward', index: i })).join('');
  return `<section class="screen center-screen">
    <h2 class="screen-title">🏆 Victory!</h2>
    <p class="screen-sub">You gain <b class="gold">🪙 ${r.gold} gold</b>${r.relic ? ` and the <b>${RELICS[r.relic].icon} ${RELICS[r.relic].name}</b> — ${esc(RELICS[r.relic].desc)}` : ''}</p>
    <p class="screen-sub">Choose a card to add to your deck:</p>
    <div class="card-row">${cards}</div>
    <button class="btn" data-action="skip-reward">Skip — keep the deck lean</button>
  </section>`;
}

function restScreen(app) {
  const heal = Math.floor(app.run.maxHp * 0.3);
  return `<section class="screen center-screen">
    <div class="big-icon">🏕</div>
    <h2 class="screen-title">A Quiet Landing</h2>
    <p class="screen-sub">Embers settle. For a moment, the spire lets you breathe.</p>
    <div class="choice-row">
      <button class="choice-card" data-action="rest-heal"><span class="choice-icon">♥</span>
        <b>Rest</b><small>Heal ${heal} HP (30% of max)</small></button>
      <button class="choice-card" data-action="rest-upgrade"><span class="choice-icon">⚒</span>
        <b>Forge</b><small>Upgrade a card in your deck</small></button>
    </div>
  </section>`;
}

function shopScreen(app) {
  const s = app.shop;
  const price = (n) => app.run.relics.includes('luckyCoin') ? Math.ceil(n * 0.8) : n;
  const cards = s.cards.map((item, i) => item.sold
    ? '<div class="card sold-out">SOLD</div>'
    : cardHtml(item.inst, { action: 'buy-card', index: i, price: price(item.price), playable: app.run.gold >= price(item.price) })).join('');
  return `<section class="screen center-screen shop-screen">
    <h2 class="screen-title">🛒 The Ash Merchant</h2>
    <p class="screen-sub">“Embers for embers, witch.” You have <b class="gold">🪙 ${app.run.gold}</b></p>
    <div class="card-row">${cards}</div>
    <div class="choice-row">
      ${s.relic ? `<button class="choice-card" data-action="buy-relic" ${app.run.gold < price(s.relicPrice) ? 'disabled' : ''}>
        <span class="choice-icon">${RELICS[s.relic].icon}</span><b>${RELICS[s.relic].name}</b>
        <small>${esc(RELICS[s.relic].desc)}</small><span class="price">🪙 ${price(s.relicPrice)}</span></button>` : ''}
      <button class="choice-card" data-action="buy-heal" ${app.run.gold < price(50) || app.run.hp >= app.run.maxHp ? 'disabled' : ''}>
        <span class="choice-icon">✚</span><b>Ember Tonic</b><small>Heal 25 HP</small><span class="price">🪙 ${price(50)}</span></button>
      <button class="choice-card" data-action="buy-remove" ${app.run.gold < price(75) || s.removed ? 'disabled' : ''}>
        <span class="choice-icon">✂</span><b>Card Removal</b><small>${s.removed ? 'Already used here' : 'Remove a card from your deck'}</small><span class="price">🪙 ${price(75)}</span></button>
    </div>
    <button class="btn btn-primary" data-action="leave-shop">Leave Shop →</button>
  </section>`;
}

function eventScreen(app) {
  const ev = app.event;
  const choices = ev.choices.map((c, i) =>
    `<button class="choice-card wide" data-action="event-choice" data-index="${i}">
       <b>${esc(c.label)}</b><small>${esc(c.hint)}</small></button>`).join('');
  return `<section class="screen center-screen">
    <div class="big-icon">${ev.icon}</div>
    <h2 class="screen-title">${esc(ev.title)}</h2>
    <p class="event-text">${esc(ev.text)}</p>
    ${ev.result ? `<p class="event-result">${esc(ev.result)}</p>
      <button class="btn btn-primary" data-action="event-done">Continue →</button>`
    : `<div class="choice-col">${choices}</div>`}
  </section>`;
}

function treasureScreen(app) {
  const id = app.treasureRelic;
  return `<section class="screen center-screen">
    <div class="big-icon">💰</div>
    <h2 class="screen-title">A Forgotten Cache</h2>
    ${id ? `<p class="screen-sub">Inside, wrapped in ash-cloth:</p>
      <div class="relic-reveal"><span>${RELICS[id].icon}</span><b>${RELICS[id].name}</b><small>${esc(RELICS[id].desc)}</small></div>`
    : '<p class="screen-sub">Only gold dust remains — but plenty of it.</p>'}
    <button class="btn btn-primary" data-action="treasure-done">Take it and climb →</button>
  </section>`;
}

function endScreen(app, won) {
  const run = app.run;
  const deck = run.deck.map((inst) => {
    const d = cardDef(inst);
    return `<span class="deck-chip rarity-text-${d.rarity}">${esc(d.name)}</span>`;
  }).join('');
  return `<section class="screen center-screen">
    <div class="big-icon">${won ? '👑' : '🌫'}</div>
    <h2 class="screen-title">${won ? 'The Spire Falls Silent' : 'Ashes to Ashes'}</h2>
    <p class="screen-sub">${won
      ? 'The Cinder Sovereign crumbles. Dawn touches the spire for the first time in a century.'
      : `Your climb ends on floor ${Math.min(run.floor + 1, FLOORS)}. The embers remember you.`}</p>
    <div class="stats-grid">
      <div><b>${score(run, won)}</b><small>Score</small></div>
      <div><b>${Math.min(run.floor + 1, FLOORS)}/${FLOORS}</b><small>Floor reached</small></div>
      <div><b>${run.stats.kills}</b><small>Enemies slain</small></div>
      <div><b>${run.stats.cardsPlayed}</b><small>Cards played</small></div>
      <div><b>${run.stats.damageDealt}</b><small>Damage dealt</small></div>
      <div><b>${run.relics.length}</b><small>Relics</small></div>
    </div>
    <div class="final-deck"><h3>Final deck (${run.deck.length})</h3><div>${deck}</div></div>
    <button class="btn btn-big btn-primary" data-action="play-again">↻ New Run</button>
  </section>`;
}

// ---- modals -----------------------------------------------------------------------
function modalHtml(app) {
  const m = app.modal;
  if (!m) return '';
  let body = '';
  if (m.kind === 'help') {
    body = `<h2>How to Play</h2>
      <div class="help-grid">
        <p><b>Goal.</b> Climb 12 floors of the burning spire and slay the Cinder Sovereign at the crown.</p>
        <p><b>Map.</b> Click a glowing room to enter it: ⚔ battle, 💀 elite (relic!), 🏕 rest, 🛒 shop, ? event, 💰 treasure.</p>
        <p><b>Combat.</b> You have 3 Energy and draw 5 cards each turn. Click a card, then click an enemy to target it (self/all cards play instantly). The icon above each enemy is its <b>intent</b> — plan Block and kills around it.</p>
        <p><b>Statuses.</b> 🔥 Burn ticks damage each turn · 💔 Vulnerable +50% damage taken · ⬇ Weak −25% damage dealt · 🛡 Block absorbs damage and resets each turn · 💪 Strength adds attack damage.</p>
        <p><b>Deckbuilding.</b> After each fight pick 1 of 3 cards (or skip — a lean deck draws its best cards more often). Rest to heal or upgrade. Remove weak cards at shops.</p>
        <p><b>Combos.</b> Stack Burn then Detonate it. Gain Block then Bulwark Bash. Expose Weakness, then Executioner.</p>
        <p><b>Keys.</b> 1–9 select card · E / Space end turn · D deck · M mute · H help · Esc cancel.</p>
      </div>`;
  } else if (m.kind === 'grid') {
    const cards = m.cards.map((inst, i) => cardHtml(inst, {
      action: m.action || '', index: i,
      playable: !(m.action === 'upgrade-pick' && inst.up),
    })).join('');
    body = `<h2>${esc(m.title)}</h2><p class="screen-sub">${esc(m.hint || '')}</p>
      <div class="card-grid">${cards || '<p>Empty.</p>'}</div>`;
  }
  return `<div class="modal-backdrop" data-action="close-modal">
    <div class="modal" data-action="noop">${body}
      <button class="btn" data-action="close-modal">Close (Esc)</button></div></div>`;
}

// After every redraw, jump straight to what the player needs to tap next.
// Re-rendering via innerHTML collapses the page height for a frame, which
// clamps scrollY toward the top; on a phone (visible height < page height)
// that left the player at the HUD, dragging back down to the hand each turn.
// So: targeting -> enemies in view; player turn -> hand + End Turn in view;
// reward/shop -> the cards; everything else -> top. Instant, not smooth,
// so floating damage text (positioned from live rects) stays glued on.
function scrollToAction(app) {
  if (app.modal) return;
  requestAnimationFrame(() => {
    const maxY = document.documentElement.scrollHeight - window.innerHeight;
    if (maxY <= 2) return; // everything already fits, nothing to do
    const hudH = document.getElementById('hud')?.offsetHeight || 0;
    const topOf = (el) => el.getBoundingClientRect().top + window.scrollY;
    const bottomOf = (el) => el.getBoundingClientRect().bottom + window.scrollY;
    let y = 0;
    if (app.screen === 'combat') {
      const battlefield = document.querySelector('.battlefield');
      const hand = document.querySelector('.hand');
      const endBtn = document.querySelector('[data-action="end-turn"]');
      if (app.selected != null && battlefield) {
        y = topOf(battlefield) - hudH - 4;
      } else if (hand) {
        const needBottom = Math.max(bottomOf(hand), endBtn ? bottomOf(endBtn) : 0);
        const bar = document.querySelector('.combat-bar');
        // reveal hand + End Turn, but never scroll the combat bar off the top
        y = Math.min(needBottom - window.innerHeight + 8, bar ? topOf(bar) - hudH - 4 : maxY);
      }
    } else if (app.screen === 'reward' || app.screen === 'shop') {
      const row = document.querySelector('.card-row');
      if (row) y = topOf(row) - hudH - 8;
    }
    window.scrollTo(0, Math.max(0, Math.min(y, maxY)));
  });
}

export function render(app) {
  const screens = {
    cover: coverScreen, map: mapScreen, combat: combatScreen,
    reward: rewardScreen, rest: restScreen, shop: shopScreen,
    event: eventScreen, treasure: treasureScreen,
    win: (a) => endScreen(a, true), lose: (a) => endScreen(a, false),
  };
  document.getElementById('app').innerHTML =
    hud(app) + (screens[app.screen] || coverScreen)(app) + modalHtml(app);
  if (app.screen === 'map') {
    const scroller = document.getElementById('map-scroll');
    if (scroller) {
      // keep the current / next reachable floor in view (boss at top)
      const floor = app.run.currentNode == null ? 0 : app.run.floor;
      scroller.scrollTop = scroller.scrollHeight - (floor + 2.2) * (920 / FLOORS);
    }
  }
  scrollToAction(app);
}
