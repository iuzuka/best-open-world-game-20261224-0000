// Aurelia Reach — The Lantern Courier. Game state, movement on foot /
// horseback / sailboat, camera, wildlife, weather, and the main loop.
// Cross the island, relight six lanterns, come home for the festival.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, LANDMARKS, NPCS, landmarkById } from './config.js';
import { buildScatter, buildBuildings, SHARD_SPOTS, landmarkSolids, isWater, isLand, nearRoad } from './world.js';
import { renderWorld, questRoute, screenToWorld } from './render.js';
import { buildTerrainMap, drawHud } from './hud.js';
import { initInput, moveWish, sprintHeld, wasPressed, endFrameInput, mouse } from './input.js';
import { currentQuest, questTargetId, canDeliver, deliverQuest, nearestNpc, npcDialogue } from './quests.js';
import { applyShot } from './shots.js';
import { clamp, dist } from './random.js';
import * as audio from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const village = landmarkById('village');
const G = {
  state: 'title',
  time: 0,
  playTime: 0,
  dayT: 0.30,
  daylight: 1,
  sunset: 0,
  weather: 'clear',
  weatherTimer: 70,
  cam: { x: village.x, y: village.y },
  player: {
    x: village.x + 70, y: village.y + 95, facing: 1, phase: 0,
    moving: false, hop: 0, hopV: 0, vx: 0, vy: 0,
  },
  heading: 0,
  mode: 'foot', // foot | horse | boat
  swimming: false,
  horse: { x: village.x + 215, y: village.y + 190, facing: -1 },
  boat: { x: 590, y: 2470, facing: 1 },
  horseUnlocked: false,
  boatUnlocked: false,
  questIndex: 0,
  questTarget: 'windmill',
  route: [],
  routeTimer: 0,
  lit: new Set(),
  shardsCollected: 0,
  shards: SHARD_SPOTS.map(([x, y]) => ({ x, y, taken: false })),
  stamina: 1,
  staminaMax: 1,
  scatter: buildScatter(),
  buildings: buildBuildings(),
  solids: landmarkSolids(),
  npcs: NPCS.map((n) => {
    const home = landmarkById(n.home);
    return {
      ...n, x: home.x + n.dx, y: home.y + n.dy,
      homeX: home.x + n.dx, homeY: home.y + n.dy,
      facing: 1, phase: 0, moving: false, wanderT: Math.random() * 4, tx: 0, ty: 0,
    };
  }),
  deer: Array.from({ length: 9 }, (_, i) => ({
    x: 900 + (i * 263) % 2100, y: 900 + (i * 389) % 1100,
    facing: 1, phase: 0, moving: false, wanderT: i, tx: 0, ty: 0,
  })),
  particles: [],
  prompt: null,
  dialogue: null,
  dialogueUntil: 0,
  toast: null,
  mapOpen: false,
  clickTarget: null,
  stepTimer: 0,
  shotMode: false,
};
window.__game = G;

buildTerrainMap();
initInput(canvas);

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName && applyShot(G, shotName)) {
  G.questTarget = questTargetId(G);
  G.route = questRoute(G);
  updateLight(0);
}

function toast(text, seconds = 4.5) {
  G.toast = { text, until: G.time + seconds };
}

function burst(x, y, z, colors, n = 34, speed = 90) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    G.particles.push({
      x, y, z, r: 2.4 + Math.random() * 2.4,
      vx: Math.cos(a) * speed * (0.4 + Math.random() * 0.8),
      vy: Math.sin(a) * speed * 0.55 * (0.4 + Math.random() * 0.8),
      vz: 60 + Math.random() * 90,
      life: 1.4 + Math.random() * 0.8, maxLife: 2.2,
      color: colors[i % colors.length],
    });
  }
}

function updateLight(dt) {
  if (!G.shotMode && G.state === 'play') G.dayT = (G.dayT + dt / 360) % 1;
  G.daylight = clamp(0.55 + 0.75 * Math.sin((G.dayT - 0.18) * Math.PI * 2), 0, 1);
  G.sunset = clamp(1 - Math.abs(G.daylight - 0.42) * 2.6, 0, 1);
}

function blockedAt(x, y) {
  if (x < 60 || y < 60 || x > WORLD_W - 60 || y > WORLD_H - 60) return true;
  for (const s of G.solids) if (dist(x, y, s.x, s.y) < s.r) return true;
  for (const b of G.buildings) {
    if (b.kind !== 'dock' && dist(x, y, b.x, b.y) < 36 * b.s) return true;
  }
  for (const item of G.scatter) {
    if (item.kind === 'flowers') continue;
    const r = item.kind === 'peak' ? 44 * item.s : item.kind === 'crystal' ? 18 : 15 * item.s;
    if (Math.abs(item.x - x) < r && Math.abs(item.y - y) < r && dist(x, y, item.x, item.y) < r) return true;
  }
  return false;
}

function tryMove(dx, dy) {
  const p = G.player;
  const nx = p.x + dx, ny = p.y + dy;
  const water = isWater(nx, ny);
  if (G.mode === 'boat') {
    if (!water) return false;
  } else if (G.mode === 'horse') {
    if (water || (blockedAt(nx, ny) && !blockedAt(p.x, p.y))) return false;
  } else if (!water && blockedAt(nx, ny) && !blockedAt(p.x, p.y)) {
    return false;
  }
  p.x = nx; p.y = ny;
  return true;
}

function updatePlayer(dt) {
  const p = G.player;
  let wish = moveWish();
  if (wish) G.clickTarget = null;
  if (!wish && G.clickTarget) {
    const d = dist(p.x, p.y, G.clickTarget.x, G.clickTarget.y);
    if (d < 26) G.clickTarget = null;
    else wish = { x: (G.clickTarget.x - p.x) / d, y: (G.clickTarget.y - p.y) / d };
  }
  if (mouse.clicked && G.state === 'play' && !G.mapOpen) {
    G.clickTarget = screenToWorld(G, mouse.x, mouse.y);
  }
  G.swimming = G.mode === 'foot' && isWater(p.x, p.y);
  const sprint = sprintHeld() && G.stamina > 0.02 && wish;
  let speed = G.mode === 'horse' ? (sprint ? 565 : 425)
    : G.mode === 'boat' ? (sprint ? 505 : 375)
    : G.swimming ? 125 : sprint ? 335 : 218;
  if (G.mode === 'foot' && !G.swimming && nearRoad(p.x, p.y, 34)) speed *= 1.12;
  p.moving = !!wish;
  if (wish) {
    const stepX = wish.x * speed * dt, stepY = wish.y * speed * dt;
    if (!tryMove(stepX, stepY)) {
      if (!tryMove(stepX, 0)) tryMove(0, stepY);
    }
    p.phase += dt * (G.mode === 'horse' ? 13 : G.mode === 'boat' ? 2 : 10.5);
    G.heading = Math.atan2(wish.x, -wish.y);
    const screenDx = wish.x - wish.y;
    if (Math.abs(screenDx) > 0.12) p.facing = screenDx > 0 ? 1 : -1;
    if (sprint) G.stamina = Math.max(0, G.stamina - dt * (G.mode === 'boat' ? 0.05 : 0.16));
    G.stepTimer -= dt * speed;
    if (G.stepTimer <= 0) {
      G.stepTimer = G.mode === 'horse' ? 150 : 105;
      if (G.mode === 'horse') audio.sfxGallop();
      else if (G.mode === 'boat' || G.swimming) audio.sfxSplash();
      else audio.sfxStep(nearRoad(p.x, p.y, 34));
      if (G.mode === 'boat' || G.swimming) {
        burst(p.x, p.y, 2, ['rgba(255,255,255,A)'], 5, 34);
      }
    }
    if (G.dialogue && G.time > G.dialogueUntil - 5.4) G.dialogue = null;
  } else {
    G.stamina = Math.min(G.staminaMax, G.stamina + dt * 0.22);
  }
  if (G.swimming) G.stamina = Math.max(0, G.stamina - dt * 0.05);
  // Hop
  if (wasPressed(' ') && G.mode === 'foot' && p.hop === 0) {
    p.hopV = 300;
    audio.sfxHop();
  }
  if (p.hopV !== 0 || p.hop > 0) {
    p.hop += p.hopV * dt;
    p.hopV -= 1150 * dt;
    if (p.hop <= 0) {
      p.hop = 0; p.hopV = 0;
      burst(p.x, p.y, 2, ['rgba(240,230,200,A)'], 7, 40);
    }
  }
  if (G.mode === 'horse') { G.horse.x = p.x; G.horse.y = p.y; G.horse.facing = p.facing; }
  if (G.mode === 'boat') { G.boat.x = p.x; G.boat.y = p.y; G.boat.facing = p.facing; }
  // Star shards
  for (const shard of G.shards) {
    if (!shard.taken && dist(p.x, p.y, shard.x, shard.y) < 58) {
      shard.taken = true;
      G.shardsCollected = Math.min(12, G.shardsCollected + 1);
      audio.sfxShard();
      burst(shard.x, shard.y, 30, ['rgba(255,209,102,A)', 'rgba(255,243,207,A)'], 26, 70);
      toast(`★ Star shard ${G.shardsCollected}/12`, 3.2);
    }
  }
}

function findShore(x, y) {
  for (let r = 60; r <= 420; r += 40) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r;
      if (isLand(sx, sy) && !blockedAt(sx, sy)) return { x: sx, y: sy };
    }
  }
  return null;
}

function updateInteract() {
  const p = G.player;
  G.prompt = null;
  const quest = currentQuest(G);
  const npc = nearestNpc(G);
  const nearHorse = dist(p.x, p.y, G.horse.x, G.horse.y) < 150;
  const nearBoat = dist(p.x, p.y, G.boat.x, G.boat.y) < 185;

  if (quest && canDeliver(G) && G.mode !== 'boat') {
    G.prompt = `E — deliver at ${landmarkById(quest.target).name} 🏮`;
  } else if (quest && canDeliver(G) && G.mode === 'boat') {
    G.prompt = 'F — step ashore, then E to deliver';
  } else if (npc && G.mode === 'foot') {
    G.prompt = `E — talk to ${npc.name}`;
  } else if (G.mode === 'horse') {
    G.prompt = 'F — dismount';
  } else if (G.mode === 'boat') {
    G.prompt = 'F — step ashore';
  } else if (nearHorse) {
    G.prompt = G.horseUnlocked ? 'F — ride the mare 🐴' : 'The mare waits for Tomas\'s word (finish delivery 1)';
  } else if (nearBoat) {
    G.prompt = G.boatUnlocked ? 'F — board the sailboat ⛵' : 'Captain Sella\'s boat — earn it at Ember Harbor';
  }

  if (wasPressed('e')) {
    if (G.dialogue) { G.dialogue = null; return; }
    if (quest && canDeliver(G) && G.mode !== 'boat') {
      const result = deliverQuest(G);
      if (result) {
        G.dialogue = result;
        G.dialogueUntil = G.time + 9;
        G.questTarget = questTargetId(G);
        G.route = questRoute(G);
        burst(result.at.x, result.at.y, 90,
          ['rgba(255,190,90,A)', 'rgba(255,243,207,A)', 'rgba(150,225,255,A)'], 60, 130);
        if (result.finished) {
          audio.sfxFestival();
          for (let i = 0; i < 5; i++) {
            burst(village.x - 240 + i * 130, village.y - 160, 210,
              ['rgba(255,180,90,A)', 'rgba(255,150,180,A)', 'rgba(150,225,255,A)'], 30, 95);
          }
        } else {
          audio.sfxLantern();
          toast(`🏮 ${G.lit.size}/6 lanterns lit`, 4);
        }
      }
    } else if (npc && G.mode === 'foot') {
      G.dialogue = npcDialogue(G, npc);
      G.dialogueUntil = G.time + 8;
      audio.sfxTalk();
    }
  }

  if (wasPressed('f')) {
    if (G.mode === 'horse') {
      G.mode = 'foot';
      toast('You dismount. The mare grazes nearby.', 2.6);
    } else if (G.mode === 'boat') {
      const shore = findShore(p.x, p.y);
      if (shore) {
        G.mode = 'foot';
        p.x = shore.x; p.y = shore.y;
        toast('Ashore. The sailboat waits at anchor.', 2.8);
        audio.sfxSplash();
      } else toast('No shore within reach — sail closer to land.', 3);
    } else if (nearHorse && G.horseUnlocked) {
      G.mode = 'horse';
      p.x = G.horse.x; p.y = G.horse.y;
      toast('🐴 Riding — Shift to gallop, roads are fastest.', 3.4);
    } else if (nearBoat && G.boatUnlocked) {
      G.mode = 'boat';
      p.x = G.boat.x; p.y = G.boat.y;
      toast('⛵ Sailing — follow the dotted sea lane east.', 3.4);
      audio.sfxSplash();
    }
  }
}

function updateWildlife(dt) {
  for (const npc of G.npcs) {
    npc.wanderT -= dt;
    if (npc.wanderT <= 0) {
      npc.wanderT = 3 + Math.random() * 5;
      npc.tx = npc.homeX + (Math.random() - 0.5) * 190;
      npc.ty = npc.homeY + (Math.random() - 0.5) * 150;
    }
    const d = dist(npc.x, npc.y, npc.tx, npc.ty);
    npc.moving = d > 14 && isLand(npc.tx, npc.ty);
    if (npc.moving) {
      const vx = (npc.tx - npc.x) / d, vy = (npc.ty - npc.y) / d;
      if (!blockedAt(npc.x + vx * 42 * dt, npc.y + vy * 42 * dt)) {
        npc.x += vx * 42 * dt; npc.y += vy * 42 * dt;
      }
      npc.phase += dt * 8;
      if (Math.abs(vx - vy) > 0.1) npc.facing = vx - vy > 0 ? 1 : -1;
    }
  }
  for (const deer of G.deer) {
    deer.wanderT -= dt;
    const pd = dist(deer.x, deer.y, G.player.x, G.player.y);
    if (pd < 210) { // startle and bound away
      deer.tx = deer.x + (deer.x - G.player.x) * 1.6;
      deer.ty = deer.y + (deer.y - G.player.y) * 1.6;
      deer.wanderT = 1.2;
    } else if (deer.wanderT <= 0) {
      deer.wanderT = 4 + Math.random() * 6;
      deer.tx = deer.x + (Math.random() - 0.5) * 520;
      deer.ty = deer.y + (Math.random() - 0.5) * 420;
    }
    const d = dist(deer.x, deer.y, deer.tx, deer.ty);
    deer.moving = d > 18 && isLand(deer.tx, deer.ty);
    if (deer.moving) {
      const speed = pd < 210 ? 265 : 74;
      const vx = (deer.tx - deer.x) / d, vy = (deer.ty - deer.y) / d;
      if (isLand(deer.x + vx * speed * dt, deer.y + vy * speed * dt)) {
        deer.x += vx * speed * dt; deer.y += vy * speed * dt;
      }
      deer.phase += dt * (pd < 210 ? 15 : 8);
      if (Math.abs(vx - vy) > 0.1) deer.facing = vx - vy > 0 ? 1 : -1;
    }
  }
}

function updateParticles(dt) {
  G.particles = G.particles.filter((pt) => {
    pt.life -= dt;
    pt.x += (pt.vx || 0) * dt;
    pt.y += (pt.vy || 0) * dt;
    pt.z += (pt.vz || 0) * dt;
    pt.vz = (pt.vz || 0) - 150 * dt;
    if (pt.z < 0) pt.z = 0;
    return pt.life > 0;
  });
}

function update(dt) {
  G.time += dt;
  updateLight(dt);
  if (G.state === 'title') {
    // Slow scenic pan over Lantern Village behind the title.
    G.cam.x = village.x + Math.sin(G.time * 0.07) * 260;
    G.cam.y = village.y + Math.cos(G.time * 0.05) * 170;
    updateWildlife(dt);
    updateParticles(dt);
    if (wasPressed('enter') || mouse.clicked) {
      G.state = 'play';
      audio.initAudio();
      toast('🏮 Carry lantern oil north to Windmill Hill — follow the gold route!', 6);
      G.route = questRoute(G);
    }
    return;
  }
  if (G.state === 'won') {
    updateParticles(dt);
    updateWildlife(dt);
    if (Math.random() < dt * 1.4) {
      burst(village.x + (Math.random() - 0.5) * 700, village.y - 120, 230,
        ['rgba(255,180,90,A)', 'rgba(255,150,180,A)', 'rgba(150,225,255,A)', 'rgba(170,255,170,A)'], 34, 105);
    }
    if (wasPressed('enter') || mouse.clicked) {
      G.state = 'play';
      toast('Free roam — the Reach is yours, courier.', 4);
    }
    // Camera drifts to the festival green.
    G.cam.x += (village.x - G.cam.x) * dt * 0.8;
    G.cam.y += (village.y - G.cam.y) * dt * 0.8;
    return;
  }
  G.playTime += dt;
  if (wasPressed('m') || wasPressed('tab')) G.mapOpen = !G.mapOpen;
  if (wasPressed('n')) toast(audio.toggleMute() ? '🔇 Sound off' : '🔊 Sound on', 2.2);
  if (wasPressed('t')) {
    G.dayT = G.daylight > 0.5 ? 0.685 : 0.14;
    toast(G.daylight > 0.5 ? '🌇 You wait for dusk…' : '🌅 You wait for dawn…', 3);
    updateLight(0);
  }
  if (!G.mapOpen) {
    updatePlayer(dt);
    updateInteract();
  } else if (mouse.clicked) {
    G.mapOpen = false;
  }
  updateWildlife(dt);
  updateParticles(dt);
  // Weather turns now and then.
  G.weatherTimer -= dt;
  if (G.weatherTimer <= 0) {
    G.weatherTimer = 65 + Math.random() * 60;
    G.weather = Math.random() < 0.28 ? 'rain' : 'clear';
    if (G.weather === 'rain') toast('🌧 A soft rain crosses the Reach…', 3.4);
  }
  // Camera follows with a gentle lead toward the heading.
  const leadX = G.player.x + Math.sin(G.heading) * 60;
  const leadY = G.player.y - Math.cos(G.heading) * 60;
  G.cam.x += (leadX - G.cam.x) * Math.min(1, dt * 4.2);
  G.cam.y += (leadY - G.cam.y) * Math.min(1, dt * 4.2);
  G.routeTimer -= dt;
  if (G.routeTimer <= 0) {
    G.routeTimer = 0.6;
    G.questTarget = questTargetId(G);
    G.route = questRoute(G);
  }
  if (G.dialogue && G.time > G.dialogueUntil) G.dialogue = null;
  audio.updateMusic(dt, G.daylight < 0.4);
}

let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.shotMode) update(dt);
  else updateLight(0);
  renderWorld(ctx, G);
  drawHud(ctx, G);
  endFrameInput();
  frames++;
  if (G.shotMode && frames >= 4) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

export { G };
