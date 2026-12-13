// combat.js — the turn engine. Pure simulation: energy, draw/discard piles,
// Block, statuses (Burn/Vulnerable/Weak/Frail/Strength), enemy intents and
// card resolution. Every effect is also pushed as an event ({type, ...}) so
// fx.js can float damage numbers and audio.js can react, without the engine
// knowing anything about the DOM.

import { cardDef } from './cards.js';
import { ENEMIES } from './enemies.js';
import { hasRelic } from './relics.js';

function spawnEnemy(run, id, floor) {
  const def = ENEMIES[id];
  const scale = 1 + floor * 0.045;
  const hp = Math.round(run.rng.int(def.hp[0], def.hp[1]) * (def.boss ? 1 : scale));
  return {
    id, name: def.name, kind: def.kind, color: def.color,
    hp, maxHp: hp, block: 0, burn: 0, vuln: 0, weak: 0, str: 0,
    elite: !!def.elite, boss: !!def.boss, enraged: false,
    patternIdx: run.rng.int(0, def.pattern.length - 1), intent: null,
  };
}

export function createCombat(run, enemyIds, nodeType) {
  const combat = {
    nodeType,
    turn: 0,
    energy: 3,
    maxEnergy: 3 + (hasRelic(run, 'energyCrystal') ? 1 : 0),
    drawPile: run.rng.shuffle(run.deck),
    hand: [], discardPile: [], exhaustPile: [],
    player: { block: 0, str: 0, weak: 0, vuln: 0, frail: 0, burn: 0, thorns: 0, powers: {} },
    enemies: enemyIds.map((id) => spawnEnemy(run, id, run.floor)),
    over: null, // 'won' | 'lost'
    log: [],
  };
  if (hasRelic(run, 'turtleShell')) combat.player.block += 8;
  if (hasRelic(run, 'warBanner')) combat.player.str += 1;
  if (hasRelic(run, 'emberCharm')) for (const e of combat.enemies) e.burn += 2;
  for (const e of combat.enemies) rollIntent(run, combat, e);
  startPlayerTurn(run, combat, []);
  return combat;
}

function rollIntent(run, combat, enemy) {
  const def = ENEMIES[enemy.id];
  const pattern = enemy.enraged && def.enragePattern ? def.enragePattern : def.pattern;
  enemy.patternIdx = (enemy.patternIdx + 1) % pattern.length;
  enemy.intent = { ...pattern[enemy.patternIdx] };
  // late floors hit a little harder
  if (enemy.intent.kind === 'attack') enemy.intent.dmg += Math.floor(run.floor / 6);
}

export function drawCards(run, combat, n, events) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) return;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      events.push({ type: 'shuffle' });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function startPlayerTurn(run, combat, events) {
  combat.turn++;
  combat.energy = combat.maxEnergy;
  combat.player.block = 0;
  const p = combat.player;
  if (p.powers.stoneSkin) p.block += p.powers.stoneSkin;
  if (p.powers.phoenix) { p.str += 1; run.hp = Math.min(run.maxHp, run.hp + 2); events.push({ type: 'heal', amount: 2, target: 'player' }); }
  if (p.powers.pyre) for (const e of combat.enemies) if (e.hp > 0) applyBurn(run, combat, e, 2, events);
  // your own Burn ticks, then statuses decay
  if (p.burn > 0) { damagePlayer(run, combat, p.burn, events, true); p.burn--; }
  if (p.weak > 0) p.weak--;
  if (p.vuln > 0) p.vuln--;
  if (p.frail > 0) p.frail--;
  const drawN = 5 + (combat.turn === 1 && hasRelic(run, 'swiftBoots') ? 1 : 0);
  drawCards(run, combat, drawN, events);
  checkEnd(run, combat, events);
}

export function applyBurn(run, combat, enemy, amount, events, fromCard = false) {
  const total = amount + (fromCard && hasRelic(run, 'kindlingBag') ? 1 : 0);
  enemy.burn += total;
  events.push({ type: 'burnApply', enemy, amount: total });
}

// Damage to an enemy, honouring Vulnerable and Block. Returns HP lost.
export function damageEnemy(run, combat, enemy, base, events, opts = {}) {
  if (enemy.hp <= 0) return 0;
  let dmg = base;
  if (!opts.raw) {
    if (combat.player.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  }
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const hpLoss = dmg - blocked;
  enemy.hp -= hpLoss;
  run.stats.damageDealt += hpLoss;
  events.push({ type: 'damage', enemy, amount: hpLoss, blocked, burn: !!opts.burn });
  if (enemy.boss && !enemy.enraged && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.str += 3;
    enemy.patternIdx = -1;
    rollIntent(run, combat, enemy);
    events.push({ type: 'enrage', enemy });
    combat.log.push('The Cinder Sovereign ENRAGES!');
  }
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    run.stats.kills++;
    events.push({ type: 'death', enemy });
    combat.log.push(`${enemy.name} crumbles to ash.`);
  }
  return hpLoss;
}

// Damage to the player, honouring Vulnerable and Block (burn ignores Block).
export function damagePlayer(run, combat, base, events, ignoreBlock = false, source = null) {
  let dmg = base;
  if (combat.player.vuln > 0 && !ignoreBlock) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (!ignoreBlock) {
    blocked = Math.min(combat.player.block, dmg);
    combat.player.block -= blocked;
  }
  const hpLoss = Math.max(0, dmg - blocked);
  run.hp -= hpLoss;
  events.push({ type: 'playerDamage', amount: hpLoss, blocked });
  // thorns / relic retaliation
  const retaliate = combat.player.thorns + (hasRelic(run, 'thornCloak') ? 3 : 0);
  if (source && source.hp > 0 && retaliate > 0 && !ignoreBlock) {
    damageEnemy(run, combat, source, retaliate, events, { raw: true });
  }
  if (run.hp <= 0) {
    if (hasRelic(run, 'phoenixFeather') && !run.phoenixUsed) {
      run.phoenixUsed = true;
      run.hp = Math.ceil(run.maxHp / 2);
      events.push({ type: 'revive' });
      combat.log.push('The Phoenix Feather flares — you rise from the ash!');
    } else {
      run.hp = 0;
      combat.over = 'lost';
    }
  }
  return hpLoss;
}

function checkEnd(run, combat, events) {
  if (combat.over) return;
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = 'won';
    events.push({ type: 'victory' });
  }
}

export function canPlay(combat, inst) {
  return !combat.over && cardDef(inst).cost <= combat.energy;
}

// Play hand[handIdx]; targetIdx required only for target:'enemy' cards when
// several enemies live. Returns {ok, events, reason}.
export function playCard(run, combat, handIdx, targetIdx = null) {
  const events = [];
  const inst = combat.hand[handIdx];
  if (!inst || combat.over) return { ok: false, events, reason: 'no-card' };
  const def = cardDef(inst);
  if (def.cost > combat.energy) return { ok: false, events, reason: 'energy' };
  const alive = combat.enemies.map((e, i) => [e, i]).filter(([e]) => e.hp > 0);
  let target = null;
  if (def.target === 'enemy') {
    target = targetIdx != null ? combat.enemies[targetIdx] : (alive.length === 1 ? alive[0][0] : null);
    if (!target || target.hp <= 0) return { ok: false, events, reason: 'needs-target' };
  }
  combat.energy -= def.cost;
  combat.hand.splice(handIdx, 1);
  run.stats.cardsPlayed++;
  const p = combat.player;
  const targets = def.target === 'all' ? alive.map(([e]) => e) : target ? [target] : [];

  // ---- damage ------------------------------------------------------------
  const atkBonus = p.str + (hasRelic(run, 'whetstone') && def.type === 'attack' ? 1 : 0);
  for (const e of targets) {
    if (def.special === 'blockDamage') damageEnemy(run, combat, e, p.block + (def.bonus || 0), events);
    else if (def.special === 'detonate') damageEnemy(run, combat, e, e.burn * (def.mult || 3) + atkBonus, events);
    else if (def.dmg) {
      let base = def.dmg + atkBonus;
      if (def.special === 'vulnBonus' && e.vuln > 0) base += def.bonus || 0;
      if (def.special === 'burnBonus') base += e.burn;
      for (let h = 0; h < (def.hits || 1) && e.hp > 0; h++) damageEnemy(run, combat, e, base, events);
    }
    if (e.hp > 0) {
      if (def.burn) applyBurn(run, combat, e, def.burn, events, true);
      if (def.allBurn) applyBurn(run, combat, e, def.allBurn, events, true);
      if (def.vuln) { e.vuln += def.vuln; events.push({ type: 'status', enemy: e, label: 'Vulnerable' }); }
      if (def.weak) { e.weak += def.weak; events.push({ type: 'status', enemy: e, label: 'Weak' }); }
      if (def.special === 'doubleBurn') { e.burn *= 2; events.push({ type: 'burnApply', enemy: e, amount: e.burn }); }
    }
  }
  // ---- self effects --------------------------------------------------------
  if (def.block) {
    const gain = p.frail > 0 ? Math.floor(def.block * 0.75) : def.block;
    p.block += gain;
    events.push({ type: 'block', amount: gain });
  }
  if (def.str) p.str += def.str;
  if (def.thorns) p.thorns += def.thorns;
  if (def.power === 'stoneSkin') p.powers.stoneSkin = (p.powers.stoneSkin || 0) + (def.blockPerTurn || 4);
  if (def.power === 'phoenix') p.powers.phoenix = true;
  if (def.power === 'pyre') p.powers.pyre = true;
  if (def.energy) combat.energy += def.energy;
  if (def.heal) { run.hp = Math.min(run.maxHp, run.hp + def.heal); events.push({ type: 'heal', amount: def.heal, target: 'player' }); }
  if (def.special === 'discardDraw') {
    const n = combat.hand.length;
    combat.discardPile.push(...combat.hand);
    combat.hand = [];
    drawCards(run, combat, n, events);
  }
  if (def.draw) drawCards(run, combat, def.draw, events);
  if (def.selfDmg) damagePlayer(run, combat, def.selfDmg, events, true);

  if (def.exhaust || def.type === 'power') combat.exhaustPile.push(inst);
  else combat.discardPile.push(inst);
  events.push({ type: 'cardPlayed', def });
  checkEnd(run, combat, events);
  return { ok: true, events };
}

// End the player's turn: discard hand, enemies burn then act on their
// intents, then a fresh player turn begins. Fully synchronous — the fight
// can never soft-lock waiting on an animation.
export function endTurn(run, combat) {
  const events = [];
  if (combat.over) return events;
  for (const inst of combat.hand) {
    if (cardDef(inst).ethereal) combat.exhaustPile.push(inst);
    else combat.discardPile.push(inst);
  }
  combat.hand = [];
  for (const enemy of combat.enemies) {
    if (combat.over) break;
    if (enemy.hp <= 0) continue;
    enemy.block = 0;
    if (enemy.burn > 0) {
      damageEnemy(run, combat, enemy, enemy.burn, events, { raw: true, burn: true });
      enemy.burn--;
      if (enemy.hp <= 0) continue;
    }
    const intent = enemy.intent;
    if (intent) {
      events.push({ type: 'enemyAct', enemy, intent });
      if (intent.kind === 'attack') {
        let per = intent.dmg + enemy.str;
        if (enemy.weak > 0) per = Math.floor(per * 0.75);
        for (let h = 0; h < (intent.hits || 1); h++) {
          damagePlayer(run, combat, per, events, false, enemy);
          if (combat.over) break;
        }
      } else if (intent.kind === 'defend') enemy.block += intent.block;
      else if (intent.kind === 'buff') enemy.str += intent.str;
      else if (intent.kind === 'burn') { combat.player.burn += intent.burn; events.push({ type: 'status', label: 'Burn', target: 'player' }); }
      else if (intent.kind === 'debuff') {
        if (intent.weak) combat.player.weak += intent.weak;
        if (intent.vuln) combat.player.vuln += intent.vuln;
        if (intent.frail) combat.player.frail += intent.frail;
        events.push({ type: 'status', label: 'Hexed', target: 'player' });
      } else if (intent.kind === 'summon' && combat.enemies.filter((e) => e.hp > 0).length < 4) {
        const minion = spawnEnemy(run, intent.id, run.floor);
        rollIntent(run, combat, minion);
        combat.enemies.push(minion);
        events.push({ type: 'summon', enemy: minion });
        combat.log.push(`${enemy.name} summons a ${minion.name}!`);
      }
    }
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.vuln > 0) enemy.vuln--;
    if (enemy.hp > 0) rollIntent(run, combat, enemy);
  }
  checkEnd(run, combat, events);
  if (!combat.over) startPlayerTurn(run, combat, events);
  return events;
}
