// map.js — branching spire map generation: 12 floors of nodes (battle,
// elite, rest, shop, event, treasure) ending in the boss. Every node links
// upward; every node is reachable from below, so the climb can never
// soft-lock. Pure logic — render.js draws it.

export const NODE_META = {
  battle: { icon: '⚔', label: 'Battle', color: '#e25822' },
  elite: { icon: '💀', label: 'Elite', color: '#c0392b' },
  rest: { icon: '🏕', label: 'Rest', color: '#27ae60' },
  shop: { icon: '🛒', label: 'Shop', color: '#d4ac0d' },
  event: { icon: '?', label: 'Event', color: '#8e44ad' },
  treasure: { icon: '💰', label: 'Treasure', color: '#f39c12' },
  boss: { icon: '👑', label: 'Boss', color: '#e74c3c' },
};

export const FLOORS = 12; // floors 0..11, boss on 11

function nodeType(rng, floor) {
  if (floor === 0) return 'battle';
  if (floor === FLOORS - 1) return 'boss';
  if (floor === 5) return rng.chance(0.6) ? 'treasure' : 'battle';
  if (floor === FLOORS - 2) return 'rest'; // breather before the boss
  return rng.weighted([
    ['battle', 46], ['event', 16], ['rest', 12],
    ['shop', 10], ['elite', floor >= 3 ? 13 : 0], ['treasure', 3],
  ]);
}

export function generateMap(rng) {
  const floors = [];
  let id = 0;
  for (let f = 0; f < FLOORS; f++) {
    const width = f === FLOORS - 1 ? 1 : rng.int(3, 4);
    const row = [];
    for (let c = 0; c < width; c++) {
      row.push({
        id: id++, floor: f, col: c,
        // x in 0..1 across the row, jittered so paths look hand-drawn
        x: width === 1 ? 0.5 : 0.14 + (c / (width - 1)) * 0.72 + rng.next() * 0.05 - 0.025,
        type: nodeType(rng, f),
        links: [], visited: false,
      });
    }
    floors.push(row);
  }
  // Link each node to 1–2 nodes on the floor above (nearest columns first),
  // then guarantee every upper node has at least one incoming path.
  for (let f = 0; f < FLOORS - 1; f++) {
    const cur = floors[f], nxt = floors[f + 1];
    for (const node of cur) {
      const sorted = nxt.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.links.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.links.push(sorted[1].id);
    }
    for (const up of nxt) {
      if (!cur.some((n) => n.links.includes(up.id))) {
        const nearest = cur.slice().sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.links.push(up.id);
      }
    }
  }
  return { floors, nodes: floors.flat() };
}

export function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id);
}

// Nodes the player may enter next: floor 0 at run start, else the links of
// the current node. Always non-empty until the boss is beaten.
export function reachableNodes(run) {
  if (run.currentNode == null) return run.map.floors[0];
  const cur = nodeById(run.map, run.currentNode);
  return cur.links.map((id) => nodeById(run.map, id));
}
