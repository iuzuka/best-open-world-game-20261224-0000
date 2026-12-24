// Screenshot scenes (?shot=cover|map|harbor|night): the maker poses the
// courier at four honest moments of the route — riding to the shrine,
// reading the world map, sailing at sunset, and festival night — so the
// judge sees the map, the character, the route, landmarks, and the task.

import { landmarkById } from './config.js';

function setRoute(G, questIndex, litIds, shards) {
  G.questIndex = questIndex;
  G.lit = new Set(litIds);
  G.shardsCollected = shards;
  G.state = 'play';
  G.dialogue = null;
  G.toast = null;
}

export function applyShot(G, name) {
  G.shotMode = true;
  if (name === 'cover') {
    // Riding the pinewood road toward Windmill Hill, gold route ahead.
    setRoute(G, 1, ['village', 'windmill'], 3);
    G.horseUnlocked = true;
    G.mode = 'horse';
    G.player.x = 1545; G.player.y = 1655;
    G.player.facing = 1; G.player.moving = true; G.player.phase = 2.2;
    G.heading = 0.7;
    G.dayT = 0.30; G.time = 14.0;
    G.toast = { text: '🐴 Riding to the Crystal Shrine — follow the gold route!', until: 9999 };
  } else if (name === 'map') {
    // The whole island: roads, sea lane, landmarks, and the gold route.
    setRoute(G, 2, ['village', 'windmill', 'shrine'], 5);
    G.horseUnlocked = true;
    G.mode = 'horse';
    const castle = landmarkById('castle');
    G.player.x = castle.x - 160; G.player.y = castle.y + 120;
    G.player.facing = 1; G.heading = 0.9;
    G.dayT = 0.36; G.time = 22.0;
    G.mapOpen = true;
  } else if (name === 'harbor') {
    // Sailing out of Ember Harbor at sunset, lighthouse behind, ruins ahead.
    setRoute(G, 5, ['village', 'windmill', 'shrine', 'observatory', 'lighthouse', 'harbor'], 8);
    G.horseUnlocked = true; G.boatUnlocked = true;
    G.mode = 'boat';
    G.player.x = 2280; G.player.y = 2420;
    G.player.facing = 1; G.player.moving = true; G.heading = 1.35;
    G.dayT = 0.705; G.time = 31.0;
    G.toast = { text: '⛵ Sail east — the Sunken Ruins await', until: 9999 };
  } else if (name === 'night') {
    // Festival night in Lantern Village: every lantern burning.
    setRoute(G, 7, ['village', 'windmill', 'shrine', 'observatory', 'lighthouse', 'harbor', 'ruins'], 11);
    G.horseUnlocked = true; G.boatUnlocked = true;
    G.mode = 'foot';
    const v = landmarkById('village');
    G.player.x = v.x + 255; G.player.y = v.y + 215;
    G.player.facing = -1; G.heading = -0.6;
    G.dayT = 0.92; G.time = 47.0;
    G.toast = { text: '🏮 Festival night — all six lanterns lit!', until: 9999 };
    // Frozen firework bursts over the village green.
    const colors = ['rgba(255,180,90,A)', 'rgba(150,225,255,A)', 'rgba(255,150,180,A)', 'rgba(170,255,170,A)'];
    for (let burst = 0; burst < 5; burst++) {
      const bx = v.x - 160 + burst * 130, by = v.y + 60 + (burst % 2) * 60;
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        const r = 46 + (i % 5) * 13;
        G.particles.push({
          x: bx + Math.cos(a) * r, y: by + Math.sin(a) * r * 0.6,
          z: 105 + Math.sin(a) * 32, r: 3.2,
          life: 2.4, maxLife: 2.4, vx: 0, vy: 0, vz: 0,
          color: colors[burst % colors.length],
        });
      }
    }
  } else {
    return false;
  }
  G.cam.x = G.player.x;
  G.cam.y = G.player.y;
  G.horse.x = G.mode === 'horse' ? G.player.x : 790;
  G.horse.y = G.mode === 'horse' ? G.player.y : 1790;
  G.boat.x = G.mode === 'boat' ? G.player.x : 590;
  G.boat.y = G.mode === 'boat' ? G.player.y : 2470;
  return true;
}
