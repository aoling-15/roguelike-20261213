// main.js — boot + screen router + action dispatch. Owns the app object and
// run flow (map → node → combat/reward/rest/shop/event → map … → boss).
// Simulation lives in combat.js/state.js; this file only routes actions from
// input.js, plays fx/audio for combat events, and asks render.js to redraw.

import { newRun } from './state.js';
import { makeCard, cardDef, poolByRarity, CARDS } from './cards.js';
import { encounterFor } from './enemies.js';
import { createCombat, playCard, endTurn, canPlay } from './combat.js';
import { RELICS, randomRelic, gainRelic, hasRelic } from './relics.js';
import { nodeById, reachableNodes } from './map.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { sfx, toggleMute, startAmbient } from './audio.js';
import { startEmbers, floatOver, shake, flash } from './fx.js';
import { stageShot } from './shots.js';

const app = {
  screen: 'cover', run: null, combat: null, selected: null, modal: null,
  reward: null, shop: null, event: null, treasureRelic: null,
  message: '', locked: false,
  seedDraft: String(Math.floor(Math.random() * 900000) + 100000),
};

const draw = () => render(app);

// ---- combat event → juice ---------------------------------------------------
function playEvents(events) {
  events.forEach((ev, i) => {
    setTimeout(() => {
      const enemyEl = ev.enemy
        ? document.querySelector(`[data-enemy-index="${app.combat.enemies.indexOf(ev.enemy)}"]`) : null;
      const playerEl = document.querySelector('[data-player]');
      switch (ev.type) {
        case 'damage':
          floatOver(enemyEl, ev.amount > 0 ? `-${ev.amount}` : 'Blocked', ev.burn ? 'float-burn' : 'float-dmg');
          flash(enemyEl); shake(enemyEl, ev.amount >= 15); sfx(ev.burn ? 'burn' : 'attack');
          break;
        case 'playerDamage':
          if (ev.amount > 0) { floatOver(playerEl, `-${ev.amount}`, 'float-hurt'); flash(playerEl); shake(document.getElementById('battlefield')); sfx('hurt'); }
          else if (ev.blocked > 0) { floatOver(playerEl, 'Blocked', 'float-block'); sfx('block'); }
          break;
        case 'block': floatOver(playerEl, `🛡 +${ev.amount}`, 'float-block'); sfx('block'); break;
        case 'burnApply': floatOver(enemyEl, `🔥 ${ev.enemy.burn}`, 'float-burn'); sfx('burn'); break;
        case 'status': floatOver(ev.target === 'player' ? playerEl : enemyEl, ev.label, 'float-status'); break;
        case 'heal': floatOver(playerEl, `+${ev.amount} ♥`, 'float-heal'); sfx('heal'); break;
        case 'death': sfx('death'); break;
        case 'enrage': floatOver(enemyEl, 'ENRAGED!', 'float-dmg'); sfx('enrage'); break;
        case 'revive': floatOver(playerEl, 'PHOENIX!', 'float-heal'); sfx('relic'); break;
        case 'cardPlayed': sfx('card'); break;
        case 'victory': sfx('victory'); break;
      }
    }, i * 110);
  });
}

// ---- run flow -----------------------------------------------------------------
function startRun() {
  const input = document.getElementById('seed-input');
  const seed = (input && input.value.trim()) || app.seedDraft;
  app.run = newRun(seed);
  app.seedDraft = seed;
  app.combat = null; app.modal = null; app.selected = null; app.message = '';
  app.screen = 'map';
  startAmbient();
  sfx('relic');
  draw();
}

function toMap() {
  app.screen = 'map'; app.combat = null; app.selected = null; app.modal = null; app.message = '';
  draw();
}

function enterNode(id) {
  const run = app.run;
  const node = nodeById(run.map, id);
  if (!reachableNodes(run).some((n) => n.id === id)) return;
  node.visited = true;
  run.currentNode = id;
  run.floor = node.floor;
  sfx('click');
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    app.combat = createCombat(run, encounterFor(run.rng, node.floor, node.type), node.type);
    app.screen = 'combat';
    app.message = node.type === 'boss' ? 'The Cinder Sovereign rises from the throne of ash!'
      : node.type === 'elite' ? 'An elite guardian blocks the stair!' : '';
  } else if (node.type === 'rest') app.screen = 'rest';
  else if (node.type === 'shop') { app.shop = makeShop(run); app.screen = 'shop'; }
  else if (node.type === 'treasure') {
    app.treasureRelic = randomRelic(run.rng, run);
    if (app.treasureRelic) gainRelic(run, app.treasureRelic);
    else run.gold += 75;
    app.screen = 'treasure';
    sfx('gold');
  } else if (node.type === 'event') { app.event = makeEvent(run); app.screen = 'event'; }
  draw();
}

function rollRewardCard(run, elite) {
  const rarity = run.rng.weighted(elite
    ? [['common', 40], ['uncommon', 42], ['rare', 18]]
    : [['common', 62], ['uncommon', 31], ['rare', 7]]);
  return run.rng.pick(poolByRarity(rarity));
}

function afterCombat() {
  const run = app.run;
  const nodeType = app.combat.nodeType;
  run.stats.combats++;
  if (hasRelic(run, 'bloodVial')) run.hp = Math.min(run.maxHp, run.hp + 2);
  if (nodeType === 'boss') { app.screen = 'win'; sfx('victory'); draw(); return; }
  let gold = nodeType === 'elite' ? run.rng.int(30, 45) : run.rng.int(12, 24);
  if (hasRelic(run, 'goldTooth')) gold = Math.round(gold * 1.25);
  run.gold += gold;
  run.stats.goldEarned += gold;
  const choices = [];
  const seen = new Set();
  const count = 3 + (hasRelic(run, 'scholarLens') ? 1 : 0);
  while (choices.length < count) {
    const id = rollRewardCard(run, nodeType === 'elite');
    if (seen.has(id)) continue;
    seen.add(id);
    choices.push(makeCard(id));
  }
  let relic = null;
  if (nodeType === 'elite') { relic = randomRelic(run.rng, run); if (relic) gainRelic(run, relic); }
  app.reward = { gold, choices, relic, nodeType };
  app.screen = 'reward';
  app.combat = null; app.selected = null;
  sfx('gold');
  draw();
}

function finishCombatIfOver() {
  if (!app.combat || !app.combat.over) return false;
  app.locked = true;
  const won = app.combat.over === 'won';
  setTimeout(() => {
    app.locked = false;
    if (won) afterCombat();
    else { app.screen = 'lose'; sfx('defeat'); draw(); }
  }, 950);
  return true;
}

// ---- shop & events --------------------------------------------------------------
function makeShop(run) {
  const cards = [];
  const seen = new Set();
  while (cards.length < 4) {
    const id = rollRewardCard(run, false);
    if (seen.has(id)) continue;
    seen.add(id);
    const base = { common: 45, uncommon: 70, rare: 110 }[CARDS[id].rarity];
    cards.push({ inst: makeCard(id), price: base + run.rng.int(-5, 10), sold: false });
  }
  return { cards, relic: randomRelic(run.rng, run), relicPrice: 150, removed: false };
}

const price = (n) => (hasRelic(app.run, 'luckyCoin') ? Math.ceil(n * 0.8) : n);

function makeEvent(run) {
  const events = [
    {
      icon: '🗿', title: 'The Weeping Statue',
      text: 'A stone witch weeps molten tears into a basin. The old rites say her sorrow can be taken — for a price.',
      choices: [
        { label: 'Drink the tears', hint: 'Lose 8 HP. Gain a random relic.', apply: () => {
          run.hp = Math.max(1, run.hp - 8);
          const id = randomRelic(run.rng, run);
          if (id) { gainRelic(run, id); return `It burns like grief and glory. You gain the ${RELICS[id].icon} ${RELICS[id].name}.`; }
          run.gold += 60; return 'No relic answers — but the basin is lined with gold. +60 gold.';
        } },
        { label: 'Offer gold', hint: 'Pay 40 gold. Heal 20 HP.', apply: () => {
          if (run.gold < 40) return 'You have nothing to offer. The statue turns away.';
          run.gold -= 40; run.hp = Math.min(run.maxHp, run.hp + 20);
          return 'Warmth spreads through your bones. +20 HP.';
        } },
        { label: 'Leave her be', hint: 'Nothing happens.', apply: () => 'You climb on. Her weeping fades below.' },
      ],
    },
    {
      icon: '📚', title: 'The Burned Library',
      text: 'Shelves of spellbooks, half ash. One volume still smoulders with readable script.',
      choices: [
        { label: 'Study the smouldering tome', hint: 'Upgrade a random card.', apply: () => {
          const upgradable = run.deck.filter((c) => !c.up);
          if (!upgradable.length) return 'Every page is already mastered.';
          const card = run.rng.pick(upgradable);
          card.up = true;
          return `The script rewrites itself into your deck: ${cardDef(card).name} upgraded!`;
        } },
        { label: 'Tear out a page', hint: 'Add a random rare card. Lose 5 HP.', apply: () => {
          run.hp = Math.max(1, run.hp - 5);
          const id = run.rng.pick(poolByRarity('rare'));
          run.deck.push(makeCard(id));
          return `The page sears itself into your deck: ${CARDS[id].name} added!`;
        } },
        { label: 'Leave', hint: 'Nothing happens.', apply: () => 'Some knowledge is safer as ash.' },
      ],
    },
    {
      icon: '🎲', title: 'The Gambler of Cinders',
      text: 'A grinning imp shakes a cup of ember dice. “Double or nothing, witch? The spire loves a wager.”',
      choices: [
        { label: 'Wager 50 gold', hint: '50% chance to win 110 gold.', apply: () => {
          if (run.gold < 50) return '“Come back when you can pay, witch.”';
          run.gold -= 50;
          if (run.rng.chance(0.5)) { run.gold += 110; return 'The dice land smiling. +110 gold!'; }
          return 'Snake eyes, literally. The imp pockets your gold.';
        } },
        { label: 'Challenge the imp', hint: 'Fight! Win bonus gold.', apply: () => {
          app.eventFight = true;
          return '“Oh, we do it THAT way?” The imp cracks its knuckles…';
        } },
        { label: 'Walk away', hint: 'Nothing happens.', apply: () => 'The imp shrugs and rolls for no one.' },
      ],
    },
    {
      icon: '🌋', title: 'The Ember Spring',
      text: 'A spring of liquid fire bubbles in a cracked basin. Old witches bathed here to temper their spells.',
      choices: [
        { label: 'Bathe in embers', hint: 'Heal to full. Gain a Curse-like weak card (Scorch).', apply: () => {
          run.hp = run.maxHp;
          run.deck.push(makeCard('scorch'));
          return 'You emerge renewed — but a stray Scorch clings to your deck.';
        } },
        { label: 'Bottle the spring', hint: 'Gain 35 gold and heal 10 HP.', apply: () => {
          run.gold += 35; run.hp = Math.min(run.maxHp, run.hp + 10);
          return 'Merchants pay well for bottled fire. +35 gold, +10 HP.';
        } },
        { label: 'Leave', hint: 'Nothing happens.', apply: () => 'The spring bubbles on without you.' },
      ],
    },
  ];
  return { ...run.rng.pick(events), result: null };
}

// ---- actions ----------------------------------------------------------------------
function tryPlay(handIdx, targetIdx = null) {
  const result = playCard(app.run, app.combat, handIdx, targetIdx);
  if (!result.ok) {
    if (result.reason === 'energy') { app.message = 'Not enough Energy for that card.'; sfx('error'); draw(); }
    return false;
  }
  app.selected = null;
  app.message = app.combat.log[app.combat.log.length - 1] || '';
  draw();
  playEvents(result.events);
  finishCombatIfOver();
  return true;
}

function dispatch(action, data) {
  if (app.locked && action !== 'mute') return;
  const run = app.run;
  switch (action) {
    case 'start-run': startRun(); break;
    case 'play-again':
      app.screen = 'cover'; app.run = null; app.combat = null; app.modal = null;
      app.seedDraft = String(Math.floor(Math.random() * 900000) + 100000);
      draw(); break;
    case 'enter-node': enterNode(Number(data.id)); break;
    case 'mute': toggleMute(); draw(); break;
    case 'help': app.modal = app.modal?.kind === 'help' ? null : { kind: 'help' }; draw(); break;
    case 'close-modal': app.modal = null; draw(); break;
    case 'noop': break;
    case 'cancel':
      if (app.modal) { app.modal = null; draw(); }
      else if (app.selected != null) { app.selected = null; app.message = ''; draw(); }
      break;
    case 'background-click':
      if (app.selected != null) { app.selected = null; app.message = ''; draw(); }
      break;
    case 'view-deck':
      if (run) { app.modal = { kind: 'grid', title: `Your Deck (${run.deck.length})`, hint: 'Every card you own, shuffled into each fight.', cards: run.deck }; draw(); }
      break;
    case 'view-pile': {
      if (!app.combat) break;
      const piles = { draw: ['Draw Pile', app.combat.drawPile], discard: ['Discard Pile', app.combat.discardPile], exhaust: ['Exhausted', app.combat.exhaustPile] };
      const [title, cards] = piles[data.pile];
      app.modal = { kind: 'grid', title: `${title} (${cards.length})`, hint: '', cards };
      draw(); break;
    }
    case 'select-card': {
      if (app.screen !== 'combat' || !app.combat || app.modal) break;
      const idx = Number(data.index);
      const inst = app.combat.hand[idx];
      if (!inst) break;
      if (!canPlay(app.combat, inst)) { app.message = 'Not enough Energy for that card.'; sfx('error'); draw(); break; }
      const def = cardDef(inst);
      const alive = app.combat.enemies.filter((e) => e.hp > 0).length;
      if (def.target === 'enemy' && alive > 1) {
        app.selected = app.selected === idx ? null : idx;
        app.message = app.selected != null ? `Choose a target for ${def.name} — Esc to cancel` : '';
        sfx('click'); draw();
      } else tryPlay(idx);
      break;
    }
    case 'target-enemy':
      if (app.selected != null) tryPlay(app.selected, Number(data.index));
      break;
    case 'end-turn': {
      if (app.screen !== 'combat' || !app.combat || app.modal) break;
      app.selected = null;
      const events = endTurn(run, app.combat);
      app.message = app.combat.log[app.combat.log.length - 1] || '';
      draw();
      playEvents(events);
      finishCombatIfOver();
      break;
    }
    case 'pick-reward': {
      const inst = app.reward.choices[Number(data.index)];
      if (inst) { run.deck.push(inst); sfx('card'); }
      toMap(); break;
    }
    case 'skip-reward': toMap(); break;
    case 'rest-heal':
      run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
      sfx('heal'); toMap(); break;
    case 'rest-upgrade':
      app.modal = { kind: 'grid', title: 'Forge — choose a card to upgrade', hint: 'Upgraded cards gain stronger numbers and a + in their name.', cards: run.deck, action: 'upgrade-pick' };
      draw(); break;
    case 'upgrade-pick': {
      const inst = run.deck[Number(data.index)];
      if (inst && !inst.up) { inst.up = true; sfx('relic'); app.modal = null; toMap(); }
      break;
    }
    case 'buy-card': {
      const item = app.shop.cards[Number(data.index)];
      if (item && !item.sold && run.gold >= price(item.price)) {
        run.gold -= price(item.price); item.sold = true;
        run.deck.push(item.inst); sfx('gold'); draw();
      } else sfx('error');
      break;
    }
    case 'buy-relic':
      if (app.shop.relic && run.gold >= price(app.shop.relicPrice)) {
        run.gold -= price(app.shop.relicPrice);
        gainRelic(run, app.shop.relic);
        app.shop.relic = null; sfx('relic'); draw();
      } break;
    case 'buy-heal':
      if (run.gold >= price(50) && run.hp < run.maxHp) {
        run.gold -= price(50);
        run.hp = Math.min(run.maxHp, run.hp + 25);
        sfx('heal'); draw();
      } break;
    case 'buy-remove':
      if (run.gold >= price(75) && !app.shop.removed) {
        app.modal = { kind: 'grid', title: 'Remove a card', hint: `Costs ${price(75)} gold. A leaner deck draws its best cards more often.`, cards: run.deck, action: 'remove-pick' };
        draw();
      } break;
    case 'remove-pick': {
      const idx = Number(data.index);
      if (run.deck[idx]) {
        run.gold -= price(75);
        run.deck.splice(idx, 1);
        app.shop.removed = true;
        app.modal = null; sfx('gold'); draw();
      } break;
    }
    case 'leave-shop': toMap(); break;
    case 'event-choice': {
      const choice = app.event.choices[Number(data.index)];
      app.event.result = choice.apply();
      sfx('click'); draw();
      break;
    }
    case 'event-done':
      if (app.eventFight) {
        app.eventFight = false;
        app.combat = createCombat(run, ['cinderImp', 'cinderImp'], 'battle');
        app.screen = 'combat';
        app.message = 'The imp and its cousin leap at you!';
        draw();
      } else toMap();
      break;
    case 'treasure-done': sfx('relic'); toMap(); break;
    case 'confirm':
      if (app.screen === 'cover') startRun();
      else if (app.screen === 'win' || app.screen === 'lose') dispatch('play-again', {});
      break;
  }
}

// ---- boot ---------------------------------------------------------------------------
const params = new URLSearchParams(location.search);
if (params.get('shot')) stageShot(app, params.get('shot'), params.get('seed'));
else if (params.get('seed')) app.seedDraft = params.get('seed');
bindInput(dispatch);
startEmbers();
draw();
