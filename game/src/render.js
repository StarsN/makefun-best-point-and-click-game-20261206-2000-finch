// Everything the player sees: the painted scene, Wren, hotspot glows, the inventory
// strip, the dialogue box, the HUD and the title / chapter / paused / ending screens.
// Also owns the hit rectangles the world and main.js click against.
import { CHAPTERS, GROUND_Y, H, TASK_TOTAL, W } from './config.js';
import { ITEMS } from './items.js';
import { ACHIEVEMENTS, achievementCount } from './achievements.js';
import { hotspotsFor, paintScene } from './scenes.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_SELECT = 'select';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_ENDING = 'ending';

export const INV_SLOTS = 8;
const INV_Y = 628;
const INV_SLOT = 64;
const INV_GAP = 10;
const INV_X0 = Math.floor((W - (INV_SLOTS * INV_SLOT + (INV_SLOTS - 1) * INV_GAP)) / 2);

export const dialogueRect = { x: 300, y: 462, w: 840, h: 124 };

const BTN_HINT = { x: 992, y: 6, w: 76, h: 32 };
const BTN_MUTE = { x: 1076, y: 6, w: 76, h: 32 };
const BTN_MENU = { x: 1160, y: 6, w: 76, h: 32 };

export function isHintButton(x, y) { return x >= BTN_HINT.x && x <= BTN_HINT.x + BTN_HINT.w && y >= BTN_HINT.y && y <= BTN_HINT.y + BTN_HINT.h; }
export function isMuteButton(x, y) { return x >= BTN_MUTE.x && x <= BTN_MUTE.x + BTN_MUTE.w && y >= BTN_MUTE.y && y <= BTN_MUTE.y + BTN_MUTE.h; }
export function isMenuButton(x, y) { return x >= BTN_MENU.x && x <= BTN_MENU.x + BTN_MENU.w && y >= BTN_MENU.y && y <= BTN_MENU.y + BTN_MENU.h; }

export function inventorySlotAt(x, y) {
  if (y < INV_Y || y > INV_Y + INV_SLOT) return -1;
  for (let i = 0; i < INV_SLOTS; i += 1) {
    const sx = INV_X0 + i * (INV_SLOT + INV_GAP);
    if (x >= sx && x <= sx + INV_SLOT) return i;
  }
  return -1;
}

function fmtTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

// ---- item icons, drawn procedurally ----------------------------------------

function drawIcon(ctx, icon, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = 2.5;
  if (icon === 'key') {
    ctx.strokeStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(-8 * s, -6 * s, 7 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1 * s, -1 * s); ctx.lineTo(14 * s, 12 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8 * s, 6 * s); ctx.lineTo(13 * s, 2 * s); ctx.moveTo(11 * s, 9 * s); ctx.lineTo(16 * s, 5 * s); ctx.stroke();
  } else if (icon === 'oil') {
    ctx.fillStyle = '#c8a03a';
    ctx.fillRect(-12 * s, -6 * s, 20 * s, 18 * s);
    ctx.beginPath(); ctx.moveTo(8 * s, -2 * s); ctx.lineTo(16 * s, -10 * s); ctx.lineTo(16 * s, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a6d1f';
    ctx.fillRect(-6 * s, -12 * s, 9 * s, 6 * s);
  } else if (icon === 'matches') {
    ctx.fillStyle = '#a03a2a';
    ctx.fillRect(-13 * s, -9 * s, 26 * s, 18 * s);
    ctx.fillStyle = '#e8d8b0';
    ctx.fillRect(-9 * s, -5 * s, 18 * s, 4 * s);
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(-9 * s, 2 * s, 4 * s, 4 * s);
    ctx.fillRect(-2 * s, 2 * s, 4 * s, 4 * s);
    ctx.fillRect(5 * s, 2 * s, 4 * s, 4 * s);
  } else if (icon === 'wick' || icon === 'oiledWick') {
    ctx.strokeStyle = icon === 'oiledWick' ? '#d8b25e' : '#e8e0c8';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(-14 * s, 8 * s);
    ctx.quadraticCurveTo(-4 * s, -12 * s, 6 * s, 2 * s);
    ctx.quadraticCurveTo(12 * s, 10 * s, 15 * s, -2 * s);
    ctx.stroke();
    if (icon === 'oiledWick') {
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath(); ctx.arc(15 * s, -10 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
    }
  } else if (icon === 'gear') {
    ctx.strokeStyle = '#d8b25e';
    ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.arc(0, 0, 10 * s, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 10 * s, Math.sin(a) * 10 * s);
      ctx.lineTo(Math.cos(a) * 15 * s, Math.sin(a) * 15 * s);
      ctx.stroke();
    }
  } else if (icon === 'rope') {
    ctx.strokeStyle = '#d8c890';
    ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.arc(0, 0, 13 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 7 * s, 0, Math.PI * 2); ctx.stroke();
  } else if (icon === 'prism') {
    ctx.fillStyle = 'rgba(180, 220, 255, 0.95)';
    ctx.beginPath();
    ctx.moveTo(0, -15 * s);
    ctx.lineTo(-13 * s, 10 * s);
    ctx.lineTo(13 * s, 10 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.moveTo(0, -11 * s);
    ctx.lineTo(-6 * s, 6 * s);
    ctx.lineTo(0, 4 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---- Wren ------------------------------------------------------------------

function drawWren(ctx, player, t) {
  const x = player.x;
  const bob = player.walking ? Math.abs(Math.sin(player.bob)) * 4 : Math.sin(t * 2) * 1.5;
  const feetY = GROUND_Y + 46 - bob;
  const dir = player.facing;
  ctx.save();
  ctx.translate(x, feetY);
  // Lantern glow.
  const glow = ctx.createRadialGradient(dir * 26, -46, 2, dir * 26, -46, 46);
  glow.addColorStop(0, 'rgba(255, 200, 90, 0.5)');
  glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(dir * 26 - 46, -92, 92, 92);
  // Cloak.
  ctx.fillStyle = '#1f6a6a';
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.quadraticCurveTo(-20, -44, -8, -58);
  ctx.quadraticCurveTo(0, -66, 8, -58);
  ctx.quadraticCurveTo(20, -44, 16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#175252';
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.quadraticCurveTo(-10, -20, -4, -30);
  ctx.lineTo(4, -30);
  ctx.quadraticCurveTo(10, -20, 16, 0);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#1f6a6a';
  ctx.beginPath(); ctx.arc(0, -64, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2d8b0';
  ctx.beginPath(); ctx.arc(dir * 4, -62, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(dir * 7, -64, 1.8, 0, Math.PI * 2); ctx.fill();
  // Arm + lantern.
  ctx.strokeStyle = '#175252';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(dir * 6, -44); ctx.lineTo(dir * 24, -34); ctx.stroke();
  ctx.strokeStyle = '#8a6d1f';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(dir * 24, -40); ctx.lineTo(dir * 24, -32); ctx.stroke();
  ctx.fillStyle = '#3a2a12';
  ctx.fillRect(dir * 18, -34, 12, 14);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(dir * 20, -31, 8, 8);
  // Feet.
  if (player.walking) {
    const step = Math.sin(player.bob) * 6;
    ctx.fillStyle = '#2c1c0e';
    ctx.beginPath(); ctx.ellipse(-6 + step, -2, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6 - step, -2, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---- hotspot glow ------------------------------------------------------------

function drawHotspots(ctx, state, hotspots, t) {
  for (const h of hotspots) {
    const active = (state.hovered && state.hovered.id === h.id) || (state.focused && state.focused.id === h.id);
    const pulse = 0.5 + Math.sin(t * 3 + h.x) * 0.2;
    ctx.save();
    ctx.strokeStyle = active ? `rgba(255, 215, 106, 0.95)` : `rgba(255, 215, 106, ${0.25 + pulse * 0.25})`;
    ctx.lineWidth = active ? 3 : 2;
    ctx.setLineDash(active ? [] : [8, 6]);
    roundRect(ctx, h.x, h.y, h.w, h.h, 12);
    ctx.stroke();
    ctx.setLineDash([]);
    // Sparkle marker so every hotspot reads as usable even at a glance.
    const sx = h.x + h.w / 2;
    const sy = h.y - 12 + Math.sin(t * 2 + h.x) * 3;
    ctx.fillStyle = `rgba(255, 215, 106, ${active ? 1 : 0.55 + pulse * 0.3})`;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 7);
    ctx.lineTo(sx + 4, sy);
    ctx.lineTo(sx, sy + 7);
    ctx.lineTo(sx - 4, sy);
    ctx.closePath();
    ctx.fill();
    if (active) {
      ctx.font = 'bold 16px Georgia, serif';
      const tw = ctx.measureText(h.label).width;
      ctx.fillStyle = 'rgba(20, 16, 10, 0.85)';
      roundRect(ctx, sx - tw / 2 - 10, sy - 34, tw + 20, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.textAlign = 'center';
      ctx.fillText(h.label, sx, sy - 15);
    }
    ctx.restore();
  }
}

// ---- HUD, inventory, dialogue ----------------------------------------------

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(12, 10, 16, 0.82)';
  ctx.fillRect(0, 0, W, 44);
  ctx.fillStyle = '#e8e0c8';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  const nameWidth = ctx.measureText(CHAPTERS[state.chapter].name).width;
  ctx.fillText(CHAPTERS[state.chapter].name, 16, 28);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#b8b0a0';
  ctx.fillText(CHAPTERS[state.chapter].sub, 16 + nameWidth + 14, 28);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(`Tasks ${state.tasksDone}/${TASK_TOTAL}`, 968, 28);
  ctx.fillStyle = '#e8e0c8';
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`Time ${fmtTime(state.elapsed)}`, 856, 28);
  const buttons = [
    { r: BTN_HINT, label: 'Hint (H)' },
    { r: BTN_MUTE, label: state.muted ? 'Muted' : 'Sound' },
    { r: BTN_MENU, label: 'Menu' },
  ];
  for (const b of buttons) {
    ctx.fillStyle = 'rgba(255, 215, 106, 0.16)';
    roundRect(ctx, b.r.x, b.r.y, b.r.w, b.r.h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 215, 106, 0.6)';
    ctx.lineWidth = 1;
    roundRect(ctx, b.r.x, b.r.y, b.r.w, b.r.h, 8);
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.r.x + b.r.w / 2, b.r.y + 21);
  }
}

function drawInventory(ctx, state) {
  ctx.fillStyle = 'rgba(12, 10, 16, 0.92)';
  ctx.fillRect(0, 600, W, 120);
  ctx.fillStyle = '#8a8070';
  ctx.fillRect(0, 600, W, 2);
  ctx.fillStyle = '#e8e0c8';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('INVENTORY', 24, 632);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#b8b0a0';
  ctx.fillText('Click an object, then click where to use it.', 24, 656);
  ctx.fillText('Click two objects to combine them.  1–8 select.', 24, 678);
  for (let i = 0; i < INV_SLOTS; i += 1) {
    const sx = INV_X0 + i * (INV_SLOT + INV_GAP);
    const id = state.inventory[i];
    const selected = id && state.selected === id;
    ctx.fillStyle = selected ? 'rgba(255, 215, 106, 0.35)' : 'rgba(255, 255, 255, 0.07)';
    roundRect(ctx, sx, INV_Y, INV_SLOT, INV_SLOT, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd76a' : 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = selected ? 3 : 1;
    roundRect(ctx, sx, INV_Y, INV_SLOT, INV_SLOT, 10);
    ctx.stroke();
    if (id) {
      drawIcon(ctx, ITEMS[id].icon, sx + INV_SLOT / 2, INV_Y + INV_SLOT / 2, 1.1);
      ctx.fillStyle = '#e8e0c8';
      ctx.font = '11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(ITEMS[id].name, sx + INV_SLOT / 2, INV_Y + INV_SLOT + 14);
    }
  }
  if (state.selected) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.textAlign = 'right';
    const lines = wrapText(ctx, `${ITEMS[state.selected].name} — ${ITEMS[state.selected].desc}`, 300);
    lines.forEach((line, i) => ctx.fillText(line, 1256, 632 + i * 18));
  }
}

function drawDialogue(ctx, state) {
  const d = state.dialogue;
  if (!d) return;
  const r = dialogueRect;
  ctx.fillStyle = 'rgba(16, 12, 8, 0.92)';
  roundRect(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#d8b25e';
  ctx.lineWidth = 2;
  roundRect(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(d.speaker, r.x + 22, r.y + 30);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '19px Georgia, serif';
  const lines = wrapText(ctx, d.text, r.w - 44);
  lines.forEach((line, i) => ctx.fillText(line, r.x + 22, r.y + 60 + i * 26));
  ctx.fillStyle = '#8a8070';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('click to dismiss', r.x + r.w - 14, r.y + r.h - 10);
}

function drawToasts(ctx, state) {
  let y = 56;
  for (const toast of state.toasts) {
    ctx.fillStyle = 'rgba(20, 16, 10, 0.9)';
    roundRect(ctx, W - 360, y, 344, 56, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2;
    roundRect(ctx, W - 360, y, 344, 56, 10);
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(toast.title, W - 344, y + 22);
    ctx.fillStyle = '#e8e0c8';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(toast.text, W - 344, y + 42);
    y += 64;
  }
}

// ---- screens -----------------------------------------------------------------

function drawTitle(ctx, state, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#070d24');
  sky.addColorStop(0.6, '#14224e');
  sky.addColorStop(1, '#0a1a2a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e8f0ff';
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 173) % W;
    const y = (i * 97) % 300;
    ctx.globalAlpha = 0.3 + ((i * 37) % 70) / 100;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Lighthouse silhouette with a sweeping beam.
  ctx.fillStyle = '#0a0a12';
  ctx.beginPath();
  ctx.moveTo(880, 720);
  ctx.lineTo(920, 240);
  ctx.lineTo(1000, 240);
  ctx.lineTo(1040, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(906, 200, 108, 44);
  const sweep = Math.sin(t * 0.4) * 0.35;
  ctx.save();
  ctx.translate(960, 222);
  ctx.rotate(-0.6 + sweep * 0.3);
  const beam = ctx.createLinearGradient(0, 0, 700, 0);
  beam.addColorStop(0, 'rgba(255, 240, 180, 0.75)');
  beam.addColorStop(1, 'rgba(255, 240, 180, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(700, -70);
  ctx.lineTo(700, 70);
  ctx.lineTo(0, 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#0a0a12';
  ctx.beginPath();
  ctx.moveTo(0, 620);
  ctx.quadraticCurveTo(300, 580, 640, 610);
  ctx.quadraticCurveTo(980, 640, 1280, 600);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('The Last Light', 80, 190);
  ctx.fillStyle = '#e8e0c8';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('A point-and-click tale of one lighthouse, one night,', 80, 240);
  ctx.fillText('and the apprentice who must light it before dawn.', 80, 274);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#b8b0a0';
  ctx.fillText('Click to walk · Click a glowing hotspot to use it · Click an object, then a hotspot', 80, 330);
  ctx.fillText('Tab cycles hotspots · H hints · M sound · 1–8 select objects', 80, 358);
  const save = state.save;
  if (save.bestTime !== null) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`Best lighting: ${fmtTime(save.bestTime)}   ·   Achievements ${achievementCount({ achievements: save.achievements })}/8   ·   Lit ${save.finished} time${save.finished === 1 ? '' : 's'}`, 80, 396);
  }
  drawMenuButton(ctx, 80, 440, 300, 56, 'Begin the Night');
  drawMenuButton(ctx, 80, 512, 300, 56, 'Choose a Chapter');
  ctx.fillStyle = '#8a8070';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('An original story. All art and sound drawn and synthesised in this game.', 80, 610);
}

function drawMenuButton(ctx, x, y, w, h, label) {
  ctx.fillStyle = 'rgba(255, 215, 106, 0.18)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
}

function drawSelect(ctx, state) {
  ctx.fillStyle = '#0e1226';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Choose a Chapter', 80, 130);
  ctx.fillStyle = '#b8b0a0';
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Later chapters start with the tools the earlier ones gathered.', 80, 168);
  CHAPTERS.forEach((ch, i) => {
    const y = 220 + i * 110;
    const locked = i + 1 > state.save.unlocked;
    ctx.fillStyle = locked ? 'rgba(255,255,255,0.04)' : 'rgba(255, 215, 106, 0.12)';
    roundRect(ctx, 80, y, 800, 88, 12);
    ctx.fill();
    ctx.strokeStyle = locked ? 'rgba(255,255,255,0.15)' : '#ffd76a';
    ctx.lineWidth = 2;
    roundRect(ctx, 80, y, 800, 88, 12);
    ctx.stroke();
    ctx.fillStyle = locked ? '#8a8070' : '#e8e0c8';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(locked ? `${ch.name}  —  locked` : ch.name, 104, y + 36);
    ctx.fillStyle = '#b8b0a0';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(ch.sub, 104, y + 64);
  });
  drawMenuButton(ctx, 80, 580, 200, 52, 'Back');
}

function drawEnding(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1a2a55');
  sky.addColorStop(0.55, '#c86a3a');
  sky.addColorStop(1, '#f2c14e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0a0a12';
  ctx.beginPath();
  ctx.moveTo(880, 720);
  ctx.lineTo(920, 240);
  ctx.lineTo(1000, 240);
  ctx.lineTo(1040, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(906, 200, 108, 44);
  ctx.fillStyle = 'rgba(255, 240, 180, 0.8)';
  ctx.beginPath();
  ctx.moveTo(960, 222);
  ctx.lineTo(1280, 120);
  ctx.lineTo(1280, 320);
  ctx.lineTo(960, 240);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0a0a12';
  ctx.beginPath();
  ctx.moveTo(0, 620);
  ctx.quadraticCurveTo(300, 580, 640, 610);
  ctx.quadraticCurveTo(980, 640, 1280, 600);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('The Light Is Lit', 80, 180);
  ctx.fillStyle = '#f2e2c0';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('Dawn breaks over the sea — and every ship out there', 80, 228);
  ctx.fillText('can find its way home. Marlowe would be proud.', 80, 260);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#fff8e0';
  const lines = [
    `Time to light it: ${fmtTime(state.finishTime || 0)}`,
    `Puzzles solved: ${state.tasksDone}/${TASK_TOTAL}`,
    `Hints asked: ${state.hintsUsed}`,
    `Achievements: ${achievementCount(state)}/8`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, 80, 320 + i * 32));
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#f2e2c0';
  ACHIEVEMENTS.forEach((a, i) => {
    const got = state.achievements[a.id];
    ctx.fillText(`${got ? '★' : '☆'} ${a.name} — ${a.desc}`, 80, 470 + i * 24);
  });
  drawMenuButton(ctx, 80, 660 - 0, 240, 52, 'Play Again');
  drawMenuButton(ctx, 340, 660, 240, 52, 'Title Screen');
}

// ---- click targets on the non-play screens ---------------------------------

export function screenAction(screen, x, y, state) {
  if (screen === SCREEN_TITLE) {
    if (x >= 80 && x <= 380 && y >= 440 && y <= 496) return 'new';
    if (x >= 80 && x <= 380 && y >= 512 && y <= 568) return 'select';
  }
  if (screen === SCREEN_SELECT) {
    for (let i = 0; i < 3; i += 1) {
      const yy = 220 + i * 110;
      if (x >= 80 && x <= 880 && y >= yy && y <= yy + 88 && i + 1 <= state.save.unlocked) return `chapter:${i}`;
    }
    if (x >= 80 && x <= 280 && y >= 580 && y <= 632) return 'title';
  }
  if (screen === SCREEN_PAUSED) {
    if (x >= 490 && x <= 790 && y >= 300 && y <= 356) return 'resume';
    if (x >= 490 && x <= 790 && y >= 372 && y <= 428) return 'restart';
    if (x >= 490 && x <= 790 && y >= 444 && y <= 500) return 'title';
  }
  if (screen === SCREEN_ENDING) {
    if (x >= 80 && x <= 320 && y >= 660 && y <= 712) return 'again';
    if (x >= 340 && x <= 580 && y >= 660 && y <= 712) return 'title';
  }
  return null;
}

function drawPaused(ctx, state) {
  ctx.fillStyle = 'rgba(8, 8, 14, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Paused', W / 2, 220);
  ctx.fillStyle = '#e8e0c8';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('The lamp waits. The sea waits. Take your time.', W / 2, 258);
  drawMenuButton(ctx, 490, 300, 300, 56, 'Resume');
  drawMenuButton(ctx, 490, 372, 300, 56, 'Restart Chapter');
  drawMenuButton(ctx, 490, 444, 300, 56, 'Title Screen');
}

// ---- main draw ---------------------------------------------------------------

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, t) {
      ctx.clearRect(0, 0, W, H);
      if (screen === SCREEN_TITLE) { drawTitle(ctx, state, t); return; }
      if (screen === SCREEN_SELECT) { drawSelect(ctx, state); return; }
      if (screen === SCREEN_ENDING) { drawEnding(ctx, state); return; }
      // Play and paused share the scene underneath.
      const hotspots = hotspotsFor(state.chapter);
      paintScene(ctx, state.chapter, state, t, state.rng);
      drawHotspots(ctx, state, hotspots, t);
      drawWren(ctx, state.player, t);
      drawHud(ctx, state);
      drawInventory(ctx, state);
      drawDialogue(ctx, state);
      drawToasts(ctx, state);
      if (screen === SCREEN_PAUSED) drawPaused(ctx, state);
    },
  };
}
