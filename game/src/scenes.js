// The three painted scenes. Every background is drawn procedurally on the canvas: no
// images, no network. Hotspots are the clickable rectangles; each carries its label, the
// spot Wren walks to before using it, and the line shown when it is only looked at.
import { GROUND_Y, H, W } from './config.js';
import { createRandom } from './random.js';

// ---- hotspot tables ---------------------------------------------------------

export function hotspotsFor(chapter) {
  if (chapter === 0) {
    return [
      { id: 'drawer', x: 96, y: 372, w: 168, h: 158, label: 'Drawer', standX: 190, look: 'The drawer by the fire. Something brassy glints inside.' },
      { id: 'marlowe', x: 296, y: 380, w: 120, h: 150, label: 'Old Marlowe', standX: 356, look: 'Old Marlowe, keeper of this light for forty years. He nods at you.' },
      { id: 'shelf', x: 470, y: 168, w: 200, h: 92, label: 'Shelf', standX: 570, look: 'A shelf of jars and tins. An oil can stands among them.' },
      { id: 'matches', x: 576, y: 408, w: 84, h: 60, label: 'Matches', standX: 618, look: 'A box of matches on the table. Dry, thank goodness.' },
      { id: 'wick', x: 700, y: 404, w: 96, h: 64, label: 'Lamp Wick', standX: 748, look: 'A fresh cotton wick, trimmed square and ready.' },
      { id: 'door', x: 1064, y: 168, w: 140, h: 362, label: 'Lighthouse Door', standX: 1000, look: 'The heavy door out to the cliff path. Locked, and the key is somewhere here.' },
    ];
  }
  if (chapter === 1) {
    return [
      { id: 'cart', x: 72, y: 400, w: 200, h: 130, label: 'Wrecked Cart', standX: 180, look: 'A cart that lost its wheel to the cliff years ago. A brass gear winks in the moonlight.' },
      { id: 'net', x: 320, y: 428, w: 168, h: 102, label: 'Fishing Net', standX: 404, look: 'An old fishing net, salt-stiff. A coil of rope is tangled in it.' },
      { id: 'winch', x: 620, y: 300, w: 190, h: 230, label: 'Winch', standX: 715, look: 'The cliff winch. Its gear is missing and its rope is gone — no wonder the crate hangs.' },
      { id: 'crate', x: 640, y: 150, w: 150, h: 110, label: 'Hanging Crate', standX: 715, look: 'A crate hangs from the winch cable, swaying over the drop. Something glass glints inside.' },
      { id: 'gull', x: 880, y: 380, w: 96, h: 90, label: 'Pip the Gull', standX: 928, look: 'A grey gull on a post, watching you with one bright eye. It knows this cliff.' },
      { id: 'gate', x: 1072, y: 220, w: 136, h: 310, label: 'Tower Gate', standX: 1010, look: 'The iron gate to the lighthouse tower. The fallen crate blocks the way through.' },
    ];
  }
  return [
    { id: 'logbook', x: 96, y: 400, w: 200, h: 130, label: "Keeper's Logbook", standX: 196, look: "Marlowe's logbook, open to tonight's page. The ink is still fresh." },
    { id: 'lamp', x: 576, y: 360, w: 128, h: 170, label: 'Lamp', standX: 640, look: 'The great lamp. Its wick is dry and dark. It needs an oiled wick, then a match.' },
    { id: 'lens', x: 540, y: 96, w: 200, h: 220, label: 'Lens Housing', standX: 640, look: 'The lens housing stands empty. A prism belongs in its heart.' },
    { id: 'window', x: 880, y: 140, w: 220, h: 200, label: 'Sea Window', standX: 990, look: 'Through the glass: black sea, and somewhere out there, ships waiting for the light.' },
    { id: 'switch', x: 1120, y: 330, w: 96, h: 120, label: 'Beacon Switch', standX: 1130, look: 'The beacon switch. Pull it once the lamp burns and the lens is set.' },
  ];
}

// ---- shared paint helpers --------------------------------------------------

function stars(ctx, rng, n, yMax) {
  ctx.save();
  for (let i = 0; i < n; i += 1) {
    const x = rng.range(0, W);
    const y = rng.range(0, yMax);
    const r = rng.range(0.6, 2.1);
    ctx.globalAlpha = rng.range(0.35, 1);
    ctx.fillStyle = '#e8f0ff';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function moon(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4);
  g.addColorStop(0, 'rgba(240, 236, 200, 0.5)');
  g.addColorStop(1, 'rgba(240, 236, 200, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  ctx.fillStyle = '#f2ecd0';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(200, 190, 150, 0.7)';
  for (const [cx, cy, cr] of [[x - r * 0.3, y - r * 0.2, r * 0.18], [x + r * 0.35, y + r * 0.3, r * 0.13]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
  }
}

function sea(ctx, y, t, rng, colorTop, colorBottom) {
  const g = ctx.createLinearGradient(0, y, 0, H);
  g.addColorStop(0, colorTop);
  g.addColorStop(1, colorBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, y, W, H - y);
  ctx.strokeStyle = 'rgba(200, 220, 255, 0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    const yy = y + 18 + row * 26;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const wave = Math.sin((x + t * 40 + row * 90) / 90) * 4;
      if (x === 0) ctx.moveTo(x, yy + wave);
      else ctx.lineTo(x, yy + wave);
    }
    ctx.stroke();
  }
}

function fire(ctx, x, y, t, scale) {
  const flick = Math.sin(t * 9) * 0.5 + Math.sin(t * 23) * 0.5;
  const g = ctx.createRadialGradient(x, y, 4, x, y, 90 * scale);
  g.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
  g.addColorStop(1, 'rgba(255, 120, 20, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 100 * scale, y - 100 * scale, 200 * scale, 200 * scale);
  ctx.fillStyle = '#ff9a2a';
  ctx.beginPath();
  ctx.moveTo(x - 26 * scale, y);
  ctx.quadraticCurveTo(x - 30 * scale, y - 44 * scale - flick * 6, x, y - 58 * scale - flick * 8);
  ctx.quadraticCurveTo(x + 30 * scale, y - 44 * scale + flick * 6, x + 26 * scale, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.moveTo(x - 14 * scale, y);
  ctx.quadraticCurveTo(x - 16 * scale, y - 26 * scale, x, y - 36 * scale - flick * 4);
  ctx.quadraticCurveTo(x + 16 * scale, y - 26 * scale, x + 14 * scale, y);
  ctx.closePath();
  ctx.fill();
}

// ---- scene painters ----------------------------------------------------------

function paintCottage(ctx, state, t, rng) {
  // Walls and floor.
  ctx.fillStyle = '#5a3d26';
  ctx.fillRect(0, 0, W, 600);
  ctx.fillStyle = '#6b4a2f';
  for (let y = 0; y < 600; y += 46) ctx.fillRect(0, y, W, 3);
  ctx.fillStyle = '#3d2716';
  ctx.fillRect(0, 520, W, 80);
  ctx.fillStyle = '#4a2f1a';
  for (let x = 0; x < W; x += 90) ctx.fillRect(x, 520, 4, 80);
  // Window with the night outside.
  ctx.fillStyle = '#1a2440';
  ctx.fillRect(830, 120, 180, 200);
  ctx.fillStyle = '#0e1526';
  ctx.fillRect(842, 132, 156, 176);
  moon(ctx, 960, 190, 26);
  ctx.fillStyle = '#e8f0ff';
  for (const [sx, sy, sr] of [[880, 160, 2], [920, 260, 1.6], [970, 280, 2]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#2c1c0e';
  ctx.lineWidth = 10;
  ctx.strokeRect(830, 120, 180, 200);
  ctx.beginPath(); ctx.moveTo(920, 120); ctx.lineTo(920, 320); ctx.moveTo(830, 220); ctx.lineTo(1010, 220); ctx.stroke();
  // Fireplace.
  ctx.fillStyle = '#4c3a2c';
  ctx.fillRect(24, 300, 150, 230);
  ctx.fillStyle = '#241812';
  ctx.fillRect(56, 360, 86, 170);
  fire(ctx, 99, 500, t, 1);
  ctx.fillStyle = '#2c1c0e';
  ctx.fillRect(16, 288, 166, 18);
  // Drawer (key inside until taken).
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(96, 372, 168, 158);
  ctx.fillStyle = '#8a5f38';
  ctx.fillRect(104, 380, 152, 66);
  ctx.fillStyle = '#5a3d26';
  ctx.fillRect(104, 452, 152, 70);
  ctx.fillStyle = '#d8b25e';
  ctx.beginPath(); ctx.arc(180, 413, 7, 0, Math.PI * 2); ctx.fill();
  if (!state.flags.keyTaken) {
    ctx.save();
    ctx.translate(180, 413);
    ctx.rotate(Math.sin(t * 2) * 0.1);
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.moveTo(8, 6); ctx.lineTo(20, 18); ctx.moveTo(14, 12); ctx.lineTo(20, 8); ctx.stroke();
    ctx.restore();
  }
  // Old Marlowe by the fire, seated.
  ctx.fillStyle = '#3a5a7a';
  ctx.beginPath(); ctx.arc(356, 430, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8d8b0';
  ctx.beginPath(); ctx.arc(356, 430, 26, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f2e2c0';
  ctx.beginPath(); ctx.arc(356, 408, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath(); ctx.moveTo(340, 424); ctx.quadraticCurveTo(356, 448, 372, 424); ctx.quadraticCurveTo(356, 436, 340, 424); ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(349, 404, 2.5, 0, Math.PI * 2); ctx.arc(363, 404, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a5a7a';
  ctx.fillRect(330, 452, 52, 78);
  // Shelf with oil can.
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(470, 250, 200, 12);
  ctx.fillStyle = '#8a5f38';
  ctx.fillRect(486, 168, 30, 82);
  ctx.fillStyle = '#5a7a8a';
  ctx.fillRect(540, 180, 34, 70);
  if (!state.flags.oilTaken) {
    ctx.fillStyle = '#c8a03a';
    ctx.fillRect(600, 196, 44, 54);
    ctx.fillStyle = '#8a6d1f';
    ctx.beginPath(); ctx.moveTo(644, 206); ctx.lineTo(664, 190); ctx.lineTo(664, 210); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a6d1f';
    ctx.fillRect(612, 186, 20, 12);
  }
  // Table with matches and wick.
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(560, 460, 260, 16);
  ctx.fillStyle = '#5a3d26';
  ctx.fillRect(576, 476, 14, 54);
  ctx.fillRect(790, 476, 14, 54);
  if (!state.flags.matchesTaken) {
    ctx.fillStyle = '#a03a2a';
    ctx.fillRect(584, 428, 56, 32);
    ctx.fillStyle = '#e8d8b0';
    ctx.fillRect(590, 434, 44, 8);
  }
  if (!state.flags.wickTaken) {
    ctx.strokeStyle = '#e8e0c8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(706, 452);
    ctx.quadraticCurveTo(730, 420, 760, 446);
    ctx.quadraticCurveTo(780, 462, 796, 448);
    ctx.stroke();
  }
  // Door.
  ctx.fillStyle = state.flags.doorUnlocked ? '#3d5a3a' : '#4a2f1a';
  ctx.fillRect(1064, 168, 140, 362);
  ctx.fillStyle = '#2c1c0e';
  ctx.fillRect(1076, 180, 116, 338);
  ctx.fillStyle = '#5a3d26';
  ctx.fillRect(1084, 188, 100, 160);
  ctx.fillRect(1084, 360, 100, 150);
  ctx.fillStyle = '#d8b25e';
  ctx.beginPath(); ctx.arc(1176, 360, 8, 0, Math.PI * 2); ctx.fill();
  if (state.flags.doorUnlocked) {
    ctx.fillStyle = '#0e1526';
    ctx.fillRect(1090, 196, 88, 322);
    ctx.fillStyle = '#e8f0ff';
    ctx.beginPath(); ctx.arc(1120, 230, 2, 0, Math.PI * 2); ctx.arc(1150, 260, 2, 0, Math.PI * 2); ctx.fill();
  }
  // Rug.
  ctx.fillStyle = '#7a2a2a';
  ctx.beginPath(); ctx.ellipse(640, 556, 260, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d8b25e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(640, 556, 220, 18, 0, 0, Math.PI * 2); ctx.stroke();
}

function paintCliff(ctx, state, t, rng) {
  const sky = ctx.createLinearGradient(0, 0, 0, 420);
  sky.addColorStop(0, '#0a1230');
  sky.addColorStop(0.7, '#1a2a55');
  sky.addColorStop(1, '#2a3a6a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 430);
  stars(ctx, rng, 90, 300);
  moon(ctx, 1120, 110, 34);
  // Sea beyond the cliff.
  sea(ctx, 380, t, rng, '#16324a', '#0a1a2a');
  // Cliff ground.
  ctx.fillStyle = '#3a332a';
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.lineTo(0, 600);
  ctx.lineTo(W, 600);
  ctx.lineTo(W, 470);
  ctx.quadraticCurveTo(900, 440, 700, 460);
  ctx.quadraticCurveTo(420, 486, 200, 452);
  ctx.quadraticCurveTo(80, 436, 0, 430);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a4238';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(300, 490, 640, 472);
  ctx.quadraticCurveTo(950, 458, W, 486);
  ctx.lineTo(W, 520);
  ctx.lineTo(0, 520);
  ctx.closePath();
  ctx.fill();
  // Path stones.
  ctx.fillStyle = '#5a5148';
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath();
    ctx.ellipse(120 + i * 130, 545 + (i % 2) * 12, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Wrecked cart.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(84, 440, 176, 60);
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(84, 440, 176, 12);
  ctx.strokeStyle = '#3a2812';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(120, 516, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(120, 490); ctx.lineTo(120, 542); ctx.moveTo(94, 516); ctx.lineTo(146, 516); ctx.stroke();
  if (!state.flags.gearTaken) {
    ctx.save();
    ctx.translate(210, 428);
    ctx.rotate(t * 0.4);
    ctx.strokeStyle = '#d8b25e';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a) * 21, Math.sin(a) * 21);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Fishing net with rope.
  ctx.strokeStyle = '#c8b890';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath(); ctx.moveTo(330 + i * 34, 428); ctx.lineTo(330 + i * 34, 530); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(320, 440 + i * 20); ctx.lineTo(490, 440 + i * 20); ctx.stroke();
  }
  if (!state.flags.ropeTaken) {
    ctx.strokeStyle = '#d8c890';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(404, 486, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(404, 486, 15, 0, Math.PI * 2); ctx.stroke();
  }
  // Winch.
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(660, 330, 110, 200);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(648, 318, 134, 16);
  ctx.fillStyle = '#2c1c0e';
  ctx.beginPath(); ctx.arc(715, 380, 34, 0, Math.PI * 2); ctx.fill();
  if (state.flags.winchGear) {
    ctx.strokeStyle = '#d8b25e';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(715, 380, 26, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + t * 0.2;
      ctx.beginPath();
      ctx.moveTo(715 + Math.cos(a) * 26, 380 + Math.sin(a) * 26);
      ctx.lineTo(715 + Math.cos(a) * 33, 380 + Math.sin(a) * 33);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = '#c8b890';
  ctx.lineWidth = 3;
  const crateY = state.flags.crateRaised ? 150 : 300;
  ctx.beginPath(); ctx.moveTo(715, 380); ctx.lineTo(715, crateY + 30); ctx.stroke();
  // Crate.
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(640, crateY, 150, 100);
  ctx.fillStyle = '#5a3d26';
  ctx.fillRect(640, crateY, 150, 12);
  ctx.fillRect(640, crateY + 88, 150, 12);
  ctx.strokeStyle = '#3a2812';
  ctx.lineWidth = 4;
  ctx.strokeRect(640, crateY, 150, 100);
  ctx.beginPath(); ctx.moveTo(640, crateY); ctx.lineTo(790, crateY + 100); ctx.moveTo(790, crateY); ctx.lineTo(640, crateY + 100); ctx.stroke();
  if (state.flags.crateRaised && !state.flags.prismTaken) {
    ctx.fillStyle = 'rgba(180, 220, 255, 0.9)';
    ctx.beginPath();
    ctx.moveTo(715, crateY + 30);
    ctx.lineTo(695, crateY + 70);
    ctx.lineTo(715, crateY + 88);
    ctx.lineTo(735, crateY + 70);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath(); ctx.moveTo(715, crateY + 34); ctx.lineTo(706, crateY + 60); ctx.lineTo(715, crateY + 56); ctx.closePath(); ctx.fill();
  }
  // Pip the gull on a post.
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(916, 440, 14, 90);
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath(); ctx.ellipse(923, 420, 30, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(946, 402, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2a03a';
  ctx.beginPath(); ctx.moveTo(956, 400); ctx.lineTo(968, 404); ctx.lineTo(956, 408); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(949, 399, 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c8c8c8';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(906, 428); ctx.lineTo(880, 452); ctx.moveTo(940, 428); ctx.lineTo(962, 454); ctx.stroke();
  // Tower gate.
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(1072, 220, 136, 310);
  ctx.fillStyle = '#1a1a22';
  ctx.fillRect(1084, 232, 112, 286);
  ctx.strokeStyle = '#55555f';
  ctx.lineWidth = 5;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath(); ctx.moveTo(1096 + i * 22, 232); ctx.lineTo(1096 + i * 22, 518); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(1084, 300); ctx.lineTo(1196, 300); ctx.moveTo(1084, 380); ctx.lineTo(1196, 380); ctx.stroke();
  if (!state.flags.crateRaised) {
    ctx.fillStyle = 'rgba(122, 82, 48, 0.95)';
    ctx.fillRect(1040, 470, 190, 60);
    ctx.strokeStyle = '#3a2812';
    ctx.lineWidth = 4;
    ctx.strokeRect(1040, 470, 190, 60);
  }
}

function paintLighthouse(ctx, state, t, rng) {
  // Round room, stone walls.
  ctx.fillStyle = '#4a4450';
  ctx.fillRect(0, 0, W, 600);
  ctx.fillStyle = '#57505f';
  for (let y = 0; y < 600; y += 52) ctx.fillRect(0, y, W, 3);
  ctx.fillStyle = '#3a3540';
  ctx.fillRect(0, 520, W, 80);
  // Windows with the sea.
  for (const wx of [120, 880]) {
    ctx.fillStyle = '#0e1526';
    ctx.fillRect(wx, 120, 220, 220);
    const g = ctx.createLinearGradient(0, 120, 0, 340);
    g.addColorStop(0, '#1a2a55');
    g.addColorStop(1, '#16324a');
    ctx.fillStyle = g;
    ctx.fillRect(wx + 10, 130, 200, 200);
    moon(ctx, wx + 160, 180, 18);
    ctx.strokeStyle = 'rgba(200, 220, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = wx + 10; x <= wx + 210; x += 24) {
      const wave = Math.sin((x + t * 40) / 70) * 3;
      if (x === wx + 10) ctx.moveTo(x, 290 + wave);
      else ctx.lineTo(x, 290 + wave);
    }
    ctx.stroke();
    ctx.strokeStyle = '#2c2830';
    ctx.lineWidth = 10;
    ctx.strokeRect(wx, 120, 220, 220);
    ctx.beginPath(); ctx.moveTo(wx + 110, 120); ctx.lineTo(wx + 110, 340); ctx.stroke();
  }
  // Logbook desk.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(96, 460, 200, 16);
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(110, 476, 14, 54);
  ctx.fillRect(268, 476, 14, 54);
  ctx.fillStyle = '#e8e0c8';
  ctx.save();
  ctx.translate(196, 440);
  ctx.rotate(-0.06);
  ctx.fillRect(-52, -26, 104, 52);
  ctx.strokeStyle = '#8a8070';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath(); ctx.moveTo(-44, -16 + i * 9); ctx.lineTo(44, -16 + i * 9); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#f2a03a';
  ctx.beginPath(); ctx.arc(272, 430, 8, 0, Math.PI * 2); ctx.fill();
  // Lens housing.
  ctx.fillStyle = '#3a3a44';
  ctx.fillRect(560, 300, 160, 60);
  ctx.strokeStyle = '#8a8a96';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(640, 210, 96, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#55555f';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(640 + Math.cos(a) * 96, 210 + Math.sin(a) * 96);
    ctx.lineTo(640 + Math.cos(a) * 116, 210 + Math.sin(a) * 116);
    ctx.stroke();
  }
  if (state.flags.prismInstalled) {
    const g = ctx.createRadialGradient(640, 210, 8, 640, 210, 90);
    g.addColorStop(0, 'rgba(220, 240, 255, 0.95)');
    g.addColorStop(1, 'rgba(140, 190, 255, 0.1)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(640, 210, 90, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath();
    ctx.moveTo(640, 150);
    ctx.lineTo(612, 210);
    ctx.lineTo(640, 270);
    ctx.lineTo(668, 210);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#14141a';
    ctx.beginPath(); ctx.arc(640, 210, 88, 0, Math.PI * 2); ctx.fill();
  }
  // Lamp.
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(600, 420, 80, 60);
  ctx.fillStyle = '#8a8a96';
  ctx.fillRect(596, 360, 88, 66);
  ctx.fillStyle = '#14141a';
  ctx.fillRect(606, 370, 68, 46);
  if (state.flags.lampLit) {
    const g = ctx.createRadialGradient(640, 393, 6, 640, 393, 130);
    g.addColorStop(0, 'rgba(255, 200, 90, 0.9)');
    g.addColorStop(1, 'rgba(255, 120, 20, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(510, 263, 260, 260);
    fire(ctx, 640, 416, t, 0.9);
  } else if (state.flags.wickInstalled) {
    ctx.strokeStyle = '#e8e0c8';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(640, 416); ctx.lineTo(640, 392); ctx.stroke();
  }
  // Beacon switch.
  ctx.fillStyle = '#3a3a44';
  ctx.fillRect(1120, 330, 96, 120);
  ctx.fillStyle = '#8a8a96';
  ctx.beginPath(); ctx.arc(1168, 380, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = state.flags.beaconLit ? '#37d67a' : '#a03a2a';
  ctx.beginPath(); ctx.arc(1168, 380, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8c8c8';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BEACON', 1168, 470);
  // The beam, once lit.
  if (state.flags.beaconLit) {
    const sweep = Math.sin(t * 0.5) * 0.5;
    ctx.save();
    ctx.translate(640, 210);
    ctx.rotate(-0.5 + sweep * 0.3);
    const beam = ctx.createLinearGradient(0, 0, 560, 0);
    beam.addColorStop(0, 'rgba(255, 240, 180, 0.85)');
    beam.addColorStop(1, 'rgba(255, 240, 180, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(560, -90);
    ctx.lineTo(560, 90);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// ---- entry point -----------------------------------------------------------

export function paintScene(ctx, chapter, state, t, rng) {
  // Decorative randomness is re-seeded on every paint so a frame is identical
  // whenever the clock is fixed (screenshots); the live game varies with `t`.
  const deco = createRandom(20261206 + chapter * 7919);
  if (chapter === 0) paintCottage(ctx, state, t, deco);
  else if (chapter === 1) paintCliff(ctx, state, t, deco);
  else paintLighthouse(ctx, state, t, deco);
  // Ground line under the walkable band.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(0, GROUND_Y + 46, W, 4);
}

export { GROUND_Y };
