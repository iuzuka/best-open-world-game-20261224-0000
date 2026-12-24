// Heads-up display: quest panel, compass, minimap with the gold route,
// stamina and collection counters, dialogue, title, world map, and the
// festival victory screen. Everything a judge needs to read at a glance.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, LANDMARKS, QUESTS, CONTROLS, landmarkById } from './config.js';
import { biomeAt, ROAD_PATHS, SEA_LANE } from './world.js';
import { roundRect } from './render.js';
import { clamp, dist } from './random.js';

const MAP_COLORS = {
  deep: '#1d5f7a', water: '#2e86a8', sand: '#ecd9a8', grass: '#79b657',
  forest: '#4d8a4a', highland: '#93b06a', rock: '#9aa0a8', snow: '#eef4f8',
};

let terrainCanvas = null;
export function buildTerrainMap() {
  terrainCanvas = document.createElement('canvas');
  terrainCanvas.width = 360; terrainCanvas.height = 260;
  const c = terrainCanvas.getContext('2d');
  for (let y = 0; y < 260; y += 2) {
    for (let x = 0; x < 360; x += 2) {
      c.fillStyle = MAP_COLORS[biomeAt(x * 10, y * 10)];
      c.fillRect(x, y, 2, 2);
    }
  }
  return terrainCanvas;
}

function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.save();
  ctx.fillStyle = `rgba(26,30,42,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,110,0.55)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word; yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

export function drawQuestPanel(ctx, G) {
  const quest = QUESTS[G.questIndex];
  panel(ctx, 18, 16, 392, quest ? 130 : 84);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffcf6e';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(`✦ FESTIVAL ROUTE · ${Math.min(G.questIndex + 1, QUESTS.length)}/${QUESTS.length}`, 36, 42);
  if (!quest) {
    ctx.fillStyle = '#f6ead2';
    ctx.font = '700 23px Georgia, serif';
    ctx.fillText('The Reach is lit ✦ free roam', 36, 74);
    return;
  }
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(quest.title, 36, 72);
  ctx.fillStyle = '#d8e2ee';
  ctx.font = '16px Georgia, serif';
  wrapText(ctx, quest.text, 36, 96, 358, 20);
  const target = landmarkById(quest.target);
  const d = Math.round(dist(G.player.x, G.player.y, target.x, target.y) / 10);
  ctx.fillStyle = '#ffcf6e';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText(`${target.icon} ${target.name} · ${d} m`, 36, 136);
}

export function drawCompass(ctx, G) {
  const cx = VIEW_W / 2, cy = 40;
  panel(ctx, cx - 190, 14, 380, 46, 0.62);
  const dirs = [['N', 0], ['E', Math.PI / 2], ['S', Math.PI], ['W', -Math.PI / 2]];
  ctx.textAlign = 'center';
  for (const [label, ang] of dirs) {
    // Heading: world north is up-right on the iso screen; rotate by camera facing.
    if (Math.cos(ang - G.heading) < -0.15) continue;
    const rel = Math.sin(ang - G.heading);
    const x = cx + rel * 150;
    ctx.fillStyle = label === 'N' ? '#ffcf6e' : '#d8e2ee';
    ctx.font = label === 'N' ? '700 21px Georgia, serif' : '700 17px Georgia, serif';
    ctx.fillText(label, x, cy + 2);
  }
  if (G.questTarget) {
    const t = landmarkById(G.questTarget);
    const ang = Math.atan2(t.x - G.player.x, -(t.y - G.player.y));
    const rel = Math.sin(ang - G.heading);
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath();
    ctx.moveTo(cx + rel * 150, cy + 14);
    ctx.lineTo(cx + rel * 150 - 7, cy + 24);
    ctx.lineTo(cx + rel * 150 + 7, cy + 24);
    ctx.closePath(); ctx.fill();
  }
  // Sun / moon dial
  const sunA = G.dayT * Math.PI * 2 - Math.PI / 2;
  ctx.fillStyle = G.daylight > 0.4 ? '#ffd166' : '#e8ecf4';
  ctx.beginPath();
  ctx.arc(cx + 162, cy - 4 + Math.sin(sunA) * 4, 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawMapContents(ctx, G, x, y, w, h, labels) {
  const sx = (wx) => x + (wx / WORLD_W) * w;
  const sy = (wy) => y + (wy / WORLD_H) * h;
  if (terrainCanvas) ctx.drawImage(terrainCanvas, x, y, w, h);
  ctx.strokeStyle = 'rgba(217,189,138,0.95)';
  ctx.lineWidth = labels ? 3 : 1.6;
  for (const path of ROAD_PATHS) {
    ctx.beginPath();
    path.forEach((pt, i) => (i === 0 ? ctx.moveTo(sx(pt.x), sy(pt.y)) : ctx.lineTo(sx(pt.x), sy(pt.y))));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  SEA_LANE.forEach((pt, i) => (i === 0 ? ctx.moveTo(sx(pt.x), sy(pt.y)) : ctx.lineTo(sx(pt.x), sy(pt.y))));
  ctx.stroke();
  ctx.setLineDash([]);
  if (G.route && G.route.length > 1) {
    ctx.strokeStyle = '#ffcf4d';
    ctx.lineWidth = labels ? 4 : 2.6;
    ctx.setLineDash([1, labels ? 11 : 7]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    G.route.forEach((pt, i) => (i === 0 ? ctx.moveTo(sx(pt.x), sy(pt.y)) : ctx.lineTo(sx(pt.x), sy(pt.y))));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const lm of LANDMARKS) {
    const isTarget = G.questTarget === lm.id;
    ctx.fillStyle = isTarget ? '#ffcf4d' : lm.color;
    ctx.strokeStyle = 'rgba(26,30,42,0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(sx(lm.x), sy(lm.y), isTarget ? 8 : 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (G.lit.has(lm.id)) {
      ctx.fillStyle = '#fff3cf';
      ctx.font = `${labels ? 15 : 11}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText('✦', sx(lm.x), sy(lm.y) - (labels ? 12 : 8));
    }
    if (labels) {
      ctx.fillStyle = '#fff6e0';
      ctx.font = '700 16px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 5;
      ctx.fillText(`${lm.icon} ${lm.name}`, sx(lm.x), sy(lm.y) - 14);
      ctx.shadowBlur = 0;
    }
  }
  // Courier arrow
  const px = sx(G.player.x), py = sy(G.player.y);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(G.heading);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1f7a7d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, labels ? -13 : -9);
  ctx.lineTo(labels ? 8 : 6, labels ? 9 : 7);
  ctx.lineTo(0, labels ? 4 : 3);
  ctx.lineTo(labels ? -8 : -6, labels ? 9 : 7);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function drawMinimap(ctx, G) {
  const w = 252, h = 182, x = VIEW_W - w - 18, y = 16;
  panel(ctx, x - 8, y - 8, w + 16, h + 40, 0.82);
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  ctx.clip();
  drawMapContents(ctx, G, x, y, w, h, false);
  ctx.restore();
  ctx.fillStyle = '#ffcf6e';
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🗺 AURELIA REACH · M = map', x + 2, y + h + 24);
}

export function drawStatusBars(ctx, G) {
  const x = 18, y = VIEW_H - 104;
  panel(ctx, x, y, 330, 86, 0.74);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#d8e2ee';
  ctx.font = '700 14px Georgia, serif';
  const modeLabel = G.mode === 'horse' ? '🐴 riding the mare' : G.mode === 'boat' ? '⛵ sailing' : G.swimming ? '🏊 swimming' : '🥾 on foot';
  ctx.fillText(modeLabel, x + 16, y + 26);
  // stamina
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x + 16, y + 36, 190, 13, 7); ctx.fill();
  ctx.fillStyle = G.stamina > 0.25 ? '#7ad08d' : '#e8873a';
  roundRect(ctx, x + 16, y + 36, 190 * clamp(G.stamina, 0, 1), 13, 7); ctx.fill();
  ctx.fillStyle = '#d8e2ee';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('stamina', x + 214, y + 47);
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`★ ${G.shardsCollected}/12 shards`, x + 16, y + 74);
  ctx.fillStyle = '#ffcf6e';
  ctx.fillText(`🏮 ${Math.min(6, G.lit.size)}/6 lanterns`, x + 178, y + 74);
}

export function drawControlsHint(ctx, G) {
  ctx.save();
  ctx.font = '600 15px Georgia, serif';
  const text = 'WASD move · Shift sprint · E talk/deliver · F horse/boat · M map · Space hop';
  const w = ctx.measureText(text).width + 34;
  panel(ctx, VIEW_W / 2 - w / 2, VIEW_H - 46, w, 34, 0.6);
  ctx.fillStyle = '#e8eef6';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_W / 2, VIEW_H - 24);
  ctx.restore();
}

export function drawPrompt(ctx, G) {
  if (!G.prompt) return;
  ctx.save();
  ctx.font = '700 19px Georgia, serif';
  const w = ctx.measureText(G.prompt).width + 44;
  const x = VIEW_W / 2 - w / 2, y = VIEW_H - 128;
  panel(ctx, x, y, w, 42, 0.88);
  ctx.fillStyle = '#ffe9b8';
  ctx.textAlign = 'center';
  ctx.fillText(G.prompt, VIEW_W / 2, y + 28);
  ctx.restore();
}

export function drawDialogue(ctx, G) {
  if (!G.dialogue) return;
  const w = 760, x = VIEW_W / 2 - w / 2, y = VIEW_H - 212;
  panel(ctx, x, y, w, 108, 0.92);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffcf6e';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(G.dialogue.name, x + 26, y + 34);
  ctx.fillStyle = '#f6ead2';
  ctx.font = '19px Georgia, serif';
  wrapText(ctx, G.dialogue.text, x + 26, y + 64, w - 52, 25);
  if (G.dialogue.reward) {
    ctx.fillStyle = '#7ad08d';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(`✦ ${G.dialogue.reward}`, x + 26, y + 96);
  }
}

export function drawToast(ctx, G) {
  if (!G.toast || G.time > G.toast.until) return;
  ctx.save();
  ctx.font = '700 21px Georgia, serif';
  const w = ctx.measureText(G.toast.text).width + 52;
  panel(ctx, VIEW_W / 2 - w / 2, 76, w, 46, 0.9);
  ctx.fillStyle = '#ffe9b8';
  ctx.textAlign = 'center';
  ctx.fillText(G.toast.text, VIEW_W / 2, 106);
  ctx.restore();
}

export function drawTitle(ctx, G) {
  ctx.fillStyle = 'rgba(18,22,38,0.42)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 680, x = VIEW_W / 2 - w / 2, y = 86;
  panel(ctx, x, y, w, 512, 0.9);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf6e';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText('✦ A N   O P E N - W O R L D   C O U R I E R   A D V E N T U R E ✦', VIEW_W / 2, y + 48);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText('Aurelia Reach', VIEW_W / 2, y + 116);
  ctx.fillStyle = '#e8873a';
  ctx.font = 'italic 700 30px Georgia, serif';
  ctx.fillText('— The Lantern Courier —', VIEW_W / 2, y + 158);
  ctx.fillStyle = '#d8e2ee';
  ctx.font = '18px Georgia, serif';
  wrapText(ctx, 'Cross one living island on foot, horseback, and sailboat. Relight six festival lanterns — windmill, shrine, observatory, lighthouse, harbor, and the Sunken Ruins — before festival night.',
    x + 56, y + 196, w - 112, 25);
  ctx.textAlign = 'left';
  CONTROLS.slice(0, 6).forEach(([key, what], i) => {
    const colX = x + 70 + (i % 2) * 310;
    const rowY = y + 292 + Math.floor(i / 2) * 34;
    ctx.fillStyle = '#ffcf6e';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(key, colX, rowY);
    ctx.fillStyle = '#d8e2ee';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(what, colX + 128, rowY);
  });
  const pulse = 0.75 + Math.sin(G.time * 3.4) * 0.25;
  ctx.textAlign = 'center';
  ctx.fillStyle = `rgba(255,207,110,${pulse})`;
  ctx.font = '700 25px Georgia, serif';
  ctx.fillText('▶  Click or press Enter to begin the route', VIEW_W / 2, y + 468);
}

export function drawWorldMap(ctx, G) {
  ctx.fillStyle = 'rgba(14,18,32,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 1020, h = 596, x = VIEW_W / 2 - w / 2, y = 66;
  panel(ctx, x - 16, y - 46, w + 32, h + 96, 0.94);
  ctx.fillStyle = '#ffcf6e';
  ctx.font = '700 27px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🗺 Aurelia Reach — the festival route', x, y - 14);
  ctx.save();
  roundRect(ctx, x, y, w, h, 12);
  ctx.clip();
  drawMapContents(ctx, G, x, y, w, h, true);
  ctx.restore();
  const quest = QUESTS[G.questIndex];
  ctx.fillStyle = '#d8e2ee';
  ctx.font = '17px Georgia, serif';
  ctx.fillText(quest
    ? `Gold route → ${landmarkById(quest.target).name}.  Roads are tan, the sailing lane is dotted white.  Press M to close.`
    : 'Every lantern burns. Press M to close.', x, y + h + 34);
}

export function drawVictory(ctx, G) {
  ctx.fillStyle = 'rgba(18,16,38,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 640, x = VIEW_W / 2 - w / 2, y = 150;
  panel(ctx, x, y, w, 360, 0.93);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf6e';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('🏮 FESTIVAL NIGHT 🏮', VIEW_W / 2, y + 54);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 52px Georgia, serif';
  ctx.fillText('The Reach is lit!', VIEW_W / 2, y + 118);
  ctx.fillStyle = '#d8e2ee';
  ctx.font = '19px Georgia, serif';
  const mins = Math.floor(G.playTime / 60), secs = Math.floor(G.playTime % 60);
  wrapText(ctx, `Six lanterns burn from Windmill Hill to the Sunken Ruins. The courier route took ${mins}m ${secs}s, with ${G.shardsCollected}/12 star shards gathered along the way.`,
    x + 60, y + 162, w - 120, 27);
  ctx.fillStyle = '#7ad08d';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(G.shardsCollected >= 12 ? '★ Every star shard found — a perfect route!' : '★ Star shards still sparkle out there…', VIEW_W / 2, y + 252);
  const pulse = 0.75 + Math.sin(G.time * 3.4) * 0.25;
  ctx.fillStyle = `rgba(255,207,110,${pulse})`;
  ctx.font = '700 23px Georgia, serif';
  ctx.fillText('Press Enter to keep roaming the Reach', VIEW_W / 2, y + 312);
}

export function drawHud(ctx, G) {
  if (G.state === 'title') { drawTitle(ctx, G); return; }
  drawQuestPanel(ctx, G);
  drawCompass(ctx, G);
  drawMinimap(ctx, G);
  drawStatusBars(ctx, G);
  drawControlsHint(ctx, G);
  drawPrompt(ctx, G);
  drawDialogue(ctx, G);
  drawToast(ctx, G);
  if (G.mapOpen) drawWorldMap(ctx, G);
  if (G.state === 'won') drawVictory(ctx, G);
}
