// The festival route: six deliveries that unlock the horse, the sailboat,
// and finally the festival itself. Pure state transitions — main.js owns
// input, sound, and particles, and calls in here when E is pressed.

import { QUESTS, landmarkById } from './config.js';
import { dist } from './random.js';

export const currentQuest = (G) => QUESTS[G.questIndex] || null;
export const questTargetId = (G) => currentQuest(G)?.target || null;

export function distanceToTarget(G) {
  const q = currentQuest(G);
  if (!q) return Infinity;
  const t = landmarkById(q.target);
  return dist(G.player.x, G.player.y, t.x, t.y);
}

export const canDeliver = (G) => distanceToTarget(G) < 190;

// Deliver at the target landmark: light its lantern, apply the reward,
// advance the route, and hand back the dialogue to show.
export function deliverQuest(G) {
  const quest = currentQuest(G);
  if (!quest || !canDeliver(G)) return null;
  const target = landmarkById(quest.target);
  G.lit.add(quest.target);
  G.questIndex++;
  if (quest.target === 'windmill') G.horseUnlocked = true;
  if (quest.target === 'harbor') G.boatUnlocked = true;
  if (quest.target === 'shrine') G.shardsCollected = Math.min(12, G.shardsCollected + 2);
  if (quest.target === 'observatory') G.staminaMax = 1.35;
  const finished = G.questIndex >= QUESTS.length;
  if (finished) G.state = 'won';
  return {
    name: `${target.icon} ${target.name} — lantern lit!`,
    text: quest.done,
    reward: quest.reward,
    finished,
    at: { x: target.x, y: target.y },
  };
}

// Nearest talkable NPC within reach, if any.
export function nearestNpc(G) {
  let best = null, bestD = 120;
  for (const npc of G.npcs) {
    const d = dist(G.player.x, G.player.y, npc.x, npc.y);
    if (d < bestD) { best = npc; bestD = d; }
  }
  return best;
}

export function npcDialogue(G, npc) {
  const quest = currentQuest(G);
  const hint = quest
    ? ` Your route leads to ${landmarkById(quest.target).name} — follow the gold dashes.`
    : ' Every lantern burns tonight. Beautiful, isn\'t it?';
  return { name: npc.name, text: npc.line + hint, reward: null };
}
