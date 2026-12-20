"use strict";
/* STORM VIPER — Dawn Breaker
   A cinematic storm-dawn flight game, drawn entirely with canvas paths.
   Thread 12 golden rings past a sky-whale silhouette, ride lightning gusts,
   boost the afterburners and break the dawn before the hull gives out. */
const W = 1280, H = 720;
const cv = document.getElementById("game");
const ctx = cv.getContext("2d");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot") || "";
const SEED = parseInt(params.get("seed") || "7", 10) || 7;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------------- sky & atmosphere ---------------- */
function paintSky(mode, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (mode === "storm") {
    g.addColorStop(0, "#070b24"); g.addColorStop(0.34, "#1b1c4e");
    g.addColorStop(0.58, "#4a2358"); g.addColorStop(0.78, "#93354a");
    g.addColorStop(1, "#c85a2e");
  } else if (mode === "victory") {
    g.addColorStop(0, "#1c2a6e"); g.addColorStop(0.32, "#5a3a8e");
    g.addColorStop(0.55, "#c44e63"); g.addColorStop(0.78, "#f07f35");
    g.addColorStop(1, "#ffc845");
  } else {
    g.addColorStop(0, "#16205c"); g.addColorStop(0.3, "#45307e");
    g.addColorStop(0.52, "#96406e"); g.addColorStop(0.74, "#e86a38");
    g.addColorStop(1, "#ffb845");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // stars fading near the zenith
  const r = rng(SEED * 31 + 5);
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 130; i++) {
    const x = r() * W, y = r() * 300, a = (1 - y / 300) * (0.35 + r() * 0.6);
    ctx.globalAlpha = a;
    ctx.fillRect(x, y, r() < 0.12 ? 2.4 : 1.4, r() < 0.12 ? 2.4 : 1.4);
  }
  ctx.globalAlpha = 1;

  // low sun, right of frame, with god-rays fanning through the storm
  const sx = mode === "victory" ? 880 : 1005, sy = mode === "victory" ? 430 : 468;
  const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 560);
  glow.addColorStop(0, "rgba(255,236,170,0.95)");
  glow.addColorStop(0.18, "rgba(255,178,64,0.55)");
  glow.addColorStop(0.5, "rgba(240,110,45,0.22)");
  glow.addColorStop(1, "rgba(240,110,45,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(sx, sy);
  for (let i = 0; i < 9; i++) {
    const a = -2.75 + i * 0.34 + Math.sin(t * 0.3 + i) * 0.012;
    ctx.save();
    ctx.rotate(a);
    const ray = ctx.createLinearGradient(0, 0, 980, 0);
    ray.addColorStop(0, "rgba(255,205,110,0.20)");
    ray.addColorStop(1, "rgba(255,205,110,0)");
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(980, -34); ctx.lineTo(980, 34); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  const disc = ctx.createRadialGradient(sx - 18, sy - 18, 8, sx, sy, 92);
  disc.addColorStop(0, "#fff7d6"); disc.addColorStop(0.7, "#ffd25e");
  disc.addColorStop(1, "#ff9a2e");
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.arc(sx, sy, mode === "victory" ? 96 : 78, 0, Math.PI * 2); ctx.fill();
  return { sx, sy };
}

function cloudBank(x, y, scale, dark, rim, seed) {
  const r = rng(seed);
  const puffs = [];
  for (let i = 0; i < 16; i++) {
    puffs.push({ dx: (r() - 0.5) * 430 * scale, dy: (r() - 0.5) * 74 * scale, rad: (42 + r() * 74) * scale });
  }
  // thin amber rim crescent on the sunward edge only
  ctx.fillStyle = rim;
  for (const p of puffs) { ctx.beginPath(); ctx.arc(x + p.dx + 4, y + p.dy + 5, p.rad * 0.99, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = dark;
  for (const p of puffs) { ctx.beginPath(); ctx.arc(x + p.dx, y + p.dy, p.rad, 0, Math.PI * 2); ctx.fill(); }
  // lit under-bellies
  ctx.fillStyle = "rgba(255,150,70,0.10)";
  for (const p of puffs) { ctx.beginPath(); ctx.ellipse(x + p.dx + 10, y + p.dy + p.rad * 0.55, p.rad * 0.8, p.rad * 0.3, 0, 0, Math.PI * 2); ctx.fill(); }
}

function lightning(x, y, len, seed, width) {
  const r = rng(seed);
  const pts = [[x, y]];
  let cx = x, cy = y;
  const steps = 9;
  for (let i = 0; i < steps; i++) {
    cx += (r() - 0.5) * 74; cy += len / steps;
    pts.push([cx, cy]);
  }
  for (const [w, style] of [[width * 4.2, "rgba(150,180,255,0.30)"], [width * 1.9, "rgba(210,230,255,0.75)"], [width, "#ffffff"]]) {
    ctx.strokeStyle = style; ctx.lineWidth = w; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts) ctx.lineTo(p[0], p[1]);
    ctx.stroke();
  }
  // one fork
  ctx.strokeStyle = "rgba(220,238,255,0.85)"; ctx.lineWidth = width * 0.7;
  ctx.beginPath();
  const mid = pts[4];
  ctx.moveTo(mid[0], mid[1]);
  ctx.lineTo(mid[0] + 58, mid[1] + 66); ctx.lineTo(mid[0] + 34, mid[1] + 128);
  ctx.stroke();
}

/* ---------------- land, sea, city ---------------- */
function ridge(baseY, amp, color, seed, rimColor) {
  const r = rng(seed);
  const pts = [];
  for (let x = -40; x <= W + 40; x += 64) pts.push([x, baseY - r() * amp - Math.sin(x * 0.004 + seed) * amp * 0.4]);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, H);
  for (const p of pts) ctx.lineTo(p[0], p[1]);
  ctx.lineTo(W + 40, H); ctx.closePath(); ctx.fill();
  if (rimColor) {
    ctx.strokeStyle = rimColor; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts) ctx.lineTo(p[0], p[1]);
    ctx.stroke();
  }
}

function paintGround(mode, sun) {
  ridge(588, 96, mode === "storm" ? "#181244" : "#362060", 41, "rgba(255,150,80,0.55)");
  ridge(634, 66, mode === "storm" ? "#100e34" : "#241650", 87, "rgba(255,170,90,0.6)");

  // sea with a glitter path under the sun
  const sea = ctx.createLinearGradient(0, 640, 0, H);
  sea.addColorStop(0, "#57264e"); sea.addColorStop(0.4, "#2c1c52"); sea.addColorStop(1, "#120e36");
  ctx.fillStyle = sea;
  ctx.fillRect(0, 642, W, H - 642);
  const r = rng(SEED * 7 + 3);
  for (let i = 0; i < 260; i++) {
    const y = 646 + r() * 68;
    const spread = 40 + (y - 642) * 3.4;
    const x = sun.sx + (r() - 0.5) * spread * 2;
    ctx.fillStyle = r() < 0.6 ? "rgba(255,196,96,0.85)" : "rgba(255,140,70,0.7)";
    ctx.fillRect(x, y, 8 + r() * 30, 2);
  }
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = "rgba(170,190,255,0.28)";
    ctx.fillRect(r() * W, 648 + r() * 64, 10 + r() * 26, 1.6);
  }

  // coastal city silhouettes with lit windows, left shore
  const cr = rng(1234);
  let bx = -10;
  while (bx < 560) {
    const bw = 26 + cr() * 44, bh = 44 + cr() * 118;
    ctx.fillStyle = "#0a0824";
    ctx.fillRect(bx, 652 - bh, bw, bh + 8);
    if (cr() < 0.4) ctx.fillRect(bx + bw * 0.35, 652 - bh - 16, bw * 0.3, 16);
    for (let wy = 652 - bh + 8; wy < 644; wy += 11) {
      for (let wx = bx + 5; wx < bx + bw - 6; wx += 10) {
        if (cr() < 0.52) {
          ctx.fillStyle = cr() < 0.75 ? "rgba(255,205,110,0.95)" : "rgba(160,225,255,0.9)";
          ctx.fillRect(wx, wy, 4.6, 6);
        }
      }
    }
    bx += bw + 4 + cr() * 10;
  }
  // lighthouse sweeping its beam over the water
  ctx.fillStyle = "#0a0824";
  ctx.beginPath();
  ctx.moveTo(612, 656); ctx.lineTo(626, 540); ctx.lineTo(644, 540); ctx.lineTo(656, 656); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e8e2d2";
  ctx.fillRect(624, 576, 22, 12); ctx.fillRect(620, 606, 26, 12);
  const beam = ctx.createLinearGradient(635, 532, 1080, 452);
  beam.addColorStop(0, "rgba(255,240,180,0.5)"); beam.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(635, 532); ctx.lineTo(1090, 420); ctx.lineTo(1090, 500); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffeeb4";
  ctx.beginPath(); ctx.arc(635, 532, 9, 0, Math.PI * 2); ctx.fill();
}

/* ---------------- sky whale & birds ---------------- */
function skyWhale(x, y, s, alpha) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.globalAlpha = alpha;
  const body = ctx.createLinearGradient(0, -70, 0, 80);
  body.addColorStop(0, "#45318c"); body.addColorStop(0.65, "#2c1e66"); body.addColorStop(1, "#1a1248");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-300, 6);
  ctx.bezierCurveTo(-240, -78, -60, -104, 90, -84);
  ctx.bezierCurveTo(220, -66, 300, -18, 316, 22);
  ctx.bezierCurveTo(250, 62, 90, 86, -60, 78);
  ctx.bezierCurveTo(-200, 70, -282, 44, -300, 6);
  ctx.closePath(); ctx.fill();
  // tail fluke
  ctx.beginPath();
  ctx.moveTo(-292, 0);
  ctx.bezierCurveTo(-368, -64, -404, -96, -438, -104);
  ctx.bezierCurveTo(-404, -40, -396, -6, -398, 26);
  ctx.bezierCurveTo(-366, 12, -326, 8, -292, 18);
  ctx.closePath(); ctx.fill();
  // pectoral fin sweeping down
  ctx.beginPath();
  ctx.moveTo(40, 58);
  ctx.bezierCurveTo(10, 140, -30, 196, -88, 228);
  ctx.bezierCurveTo(-38, 150, 6, 92, 66, 66);
  ctx.closePath(); ctx.fill();
  // amber rim along the back + belly glow stripes
  ctx.strokeStyle = "rgba(255,164,84,0.85)"; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-296, -2);
  ctx.bezierCurveTo(-240, -78, -60, -104, 90, -84);
  ctx.bezierCurveTo(220, -66, 298, -20, 314, 20);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,190,110,0.35)"; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(-40 + i * 46, 66 - i * 4);
    ctx.quadraticCurveTo(10 + i * 46, 84 - i * 4, 62 + i * 46, 58 - i * 6);
    ctx.stroke();
  }
  // glowing eye + tiny rider lanterns along the spine
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath(); ctx.arc(238, 6, 6, 0, Math.PI * 2); ctx.fill();
  const r = rng(99);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = "rgba(255,214,130,0.95)";
    ctx.beginPath(); ctx.arc(-190 + i * 48 + r() * 8, -72 + Math.sin(i * 0.9) * 12, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function birds(seed, n, color) {
  const r = rng(seed);
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const x = 60 + r() * (W - 120), y = 60 + r() * 300, s = 9 + r() * 15, f = r() * 6;
    ctx.beginPath();
    ctx.moveTo(x - s, y + Math.sin(f) * 4);
    ctx.quadraticCurveTo(x - s * 0.3, y - s * 0.55, x, y);
    ctx.quadraticCurveTo(x + s * 0.3, y - s * 0.55, x + s, y + Math.cos(f) * 4);
    ctx.stroke();
  }
}

/* ---------------- golden rings ---------------- */
function ring(x, y, rad, opts) {
  const o = opts || {};
  ctx.save();
  ctx.translate(x, y);
  if (o.squash) ctx.scale(1, o.squash);
  const glow = ctx.createRadialGradient(0, 0, rad * 0.6, 0, 0, rad * 1.45);
  glow.addColorStop(0, "rgba(255,205,80,0)");
  glow.addColorStop(0.72, "rgba(255,190,60," + (o.glowA ?? 0.4) + ")");
  glow.addColorStop(1, "rgba(255,170,50,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, rad * 1.45, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = Math.max(5, rad * 0.14);
  ctx.strokeStyle = o.dim ? "rgba(214,150,60,0.75)" : "#ffbe3c";
  ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = Math.max(2, rad * 0.045);
  ctx.strokeStyle = "#fff0bc";
  ctx.beginPath(); ctx.arc(0, 0, rad * 0.93, Math.PI * 0.9, Math.PI * 1.75); ctx.stroke();
  ctx.strokeStyle = "rgba(146,84,20,0.9)";
  ctx.beginPath(); ctx.arc(0, 0, rad * 1.07, Math.PI * 0.05, Math.PI * 0.7); ctx.stroke();
  // orbiting sparkles
  const r = rng(Math.floor(x + y));
  ctx.fillStyle = "#ffe9a8";
  for (let i = 0; i < 10; i++) {
    const a = r() * Math.PI * 2, d = rad * (1.08 + r() * 0.3);
    ctx.globalAlpha = 0.5 + r() * 0.5;
    ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 1.8 + r() * 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (o.chevrons) {
    ctx.fillStyle = "#ffe9a8";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * rad * 0.42, -rad * 0.16);
      ctx.lineTo(s * rad * 0.62, 0);
      ctx.lineTo(s * rad * 0.42, rad * 0.16);
      ctx.lineTo(s * rad * 0.5, 0);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

/* ---------------- the hero jet ----------------
   Giant 3/4 side profile, nose to the right, drawn around origin.
   Length ~640 units at scale 1 so it dominates the frame. */
function heroJet(x, y, scale, tilt, roll, boost, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale * (roll ? Math.cos(roll) : 1));

  // contrail ribbons streaming off the wingtips
  for (const wy of [46, 96]) {
    const cg = ctx.createLinearGradient(-330, wy, -760, wy + 30);
    cg.addColorStop(0, "rgba(255,255,255,0.5)");
    cg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-320, wy - 5);
    ctx.quadraticCurveTo(-540, wy - 16 + Math.sin(t * 2 + wy) * 7, -770, wy + 26);
    ctx.quadraticCurveTo(-540, wy + 16, -320, wy + 7);
    ctx.closePath(); ctx.fill();
  }

  // afterburner flame, layered teardrops
  const flame = (boost ? 250 : 165) + Math.sin(t * 26) * 16;
  const layers = [
    [flame, 44, "rgba(255,110,40,0.55)"],
    [flame * 0.78, 32, "rgba(255,170,50,0.8)"],
    [flame * 0.55, 21, "rgba(255,220,120,0.95)"],
    [flame * 0.32, 12, "#fff6da"],
  ];
  for (const [len, wid, col] of layers) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(-292, -wid * 0.55);
    ctx.quadraticCurveTo(-292 - len * 0.55, -wid, -292 - len, 0);
    ctx.quadraticCurveTo(-292 - len * 0.55, wid, -292, wid * 0.55);
    ctx.closePath(); ctx.fill();
  }
  // shock diamonds in the plume
  ctx.fillStyle = "rgba(190,235,255,0.9)";
  for (let i = 1; i <= 3; i++) {
    const dx = -292 - flame * 0.18 * i;
    ctx.beginPath();
    ctx.moveTo(dx - 11, 0); ctx.lineTo(dx, -8); ctx.lineTo(dx + 11, 0); ctx.lineTo(dx, 8);
    ctx.closePath(); ctx.fill();
  }

  // far wing (behind fuselage, darker)
  ctx.fillStyle = "#7e1c34";
  ctx.beginPath();
  ctx.moveTo(-40, -18); ctx.lineTo(-196, -128); ctx.lineTo(-128, -136); ctx.lineTo(44, -34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffb03a";
  ctx.beginPath();
  ctx.moveTo(-196, -128); ctx.lineTo(-128, -136); ctx.lineTo(-112, -118); ctx.lineTo(-176, -110);
  ctx.closePath(); ctx.fill();

  // tail fin with viper emblem
  const fin = ctx.createLinearGradient(-300, -170, -180, 0);
  fin.addColorStop(0, "#ff7a3c"); fin.addColorStop(1, "#c22440");
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-296, -34); ctx.lineTo(-252, -176); ctx.lineTo(-176, -168); ctx.lineTo(-150, -40);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(60,8,24,0.65)"; ctx.lineWidth = 3; ctx.stroke();
  ctx.save();
  ctx.translate(-222, -110); ctx.rotate(0.06);
  // angular viper-head emblem: diamond skull, brow ridges, fangs
  ctx.fillStyle = "#1c0f38";
  ctx.beginPath();
  ctx.moveTo(0, -42); ctx.lineTo(34, -14); ctx.lineTo(22, 26); ctx.lineTo(0, 44);
  ctx.lineTo(-22, 26); ctx.lineTo(-34, -14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffd25e"; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.fillStyle = "#ffd25e";
  ctx.beginPath(); ctx.moveTo(-26, -16); ctx.lineTo(-6, -22); ctx.lineTo(-12, -8); ctx.lineTo(-24, -6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(26, -16); ctx.lineTo(6, -22); ctx.lineTo(12, -8); ctx.lineTo(24, -6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff4a3c";
  ctx.beginPath(); ctx.arc(-14, -12, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(14, -12, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff3d0";
  ctx.beginPath(); ctx.moveTo(-14, 18); ctx.lineTo(-6, 18); ctx.lineTo(-10, 34); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(14, 18); ctx.lineTo(6, 18); ctx.lineTo(10, 34); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ff4a3c"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, 46); ctx.moveTo(0, 46); ctx.lineTo(-8, 56); ctx.moveTo(0, 46); ctx.lineTo(8, 56); ctx.stroke();
  ctx.restore();

  // fuselage: long tapered body, crimson-to-ember gradient
  const fus = ctx.createLinearGradient(0, -64, 0, 66);
  fus.addColorStop(0, "#ff9a4d"); fus.addColorStop(0.34, "#f04e36");
  fus.addColorStop(0.72, "#c22440"); fus.addColorStop(1, "#7e1630");
  ctx.fillStyle = fus;
  ctx.beginPath();
  ctx.moveTo(348, 6);                       // needle nose
  ctx.bezierCurveTo(300, -30, 210, -52, 96, -58);
  ctx.bezierCurveTo(-60, -64, -210, -58, -292, -34);
  ctx.lineTo(-300, 30);
  ctx.bezierCurveTo(-190, 58, -40, 66, 110, 58);
  ctx.bezierCurveTo(230, 50, 314, 34, 348, 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(56,6,22,0.7)"; ctx.lineWidth = 3.4; ctx.stroke();

  // belly shadow + spine highlight
  ctx.fillStyle = "rgba(40,4,20,0.32)";
  ctx.beginPath();
  ctx.moveTo(-298, 30);
  ctx.bezierCurveTo(-190, 58, -40, 66, 110, 58);
  ctx.bezierCurveTo(230, 50, 314, 34, 348, 6);
  ctx.bezierCurveTo(300, 30, 180, 44, 40, 44);
  ctx.bezierCurveTo(-120, 44, -240, 40, -298, 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,214,150,0.9)"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(330, 2);
  ctx.bezierCurveTo(280, -28, 190, -48, 80, -54);
  ctx.bezierCurveTo(-60, -60, -200, -54, -282, -32);
  ctx.stroke();

  // intake scoop + panel lines + rivets
  ctx.fillStyle = "#5c1026";
  ctx.beginPath();
  ctx.moveTo(-118, 34); ctx.lineTo(-30, 30); ctx.lineTo(-14, 56); ctx.lineTo(-104, 60);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#160818";
  ctx.beginPath(); ctx.ellipse(-112, 46, 9, 13, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(70,10,28,0.55)"; ctx.lineWidth = 2.2;
  for (const px of [-240, -160, -70, 30, 150, 238]) {
    ctx.beginPath();
    ctx.moveTo(px, -52 + Math.abs(px) * 0.05);
    ctx.quadraticCurveTo(px + 8, 0, px, 52 - Math.abs(px) * 0.05);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,220,170,0.75)";
  for (let i = 0; i < 26; i++) {
    ctx.beginPath(); ctx.arc(-270 + i * 23, 38 - Math.sin(i * 0.7) * 3, 2, 0, Math.PI * 2); ctx.fill();
  }
  // gold cheatline + roundel
  ctx.strokeStyle = "#ffc845"; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-288, 12); ctx.bezierCurveTo(-120, 26, 140, 24, 322, 8); ctx.stroke();
  ctx.fillStyle = "#ffd25e";
  ctx.beginPath(); ctx.arc(-196, -8, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#c22440";
  ctx.beginPath(); ctx.arc(-196, -8, 13.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff3d0";
  ctx.beginPath(); ctx.arc(-196, -8, 6.5, 0, Math.PI * 2); ctx.fill();

  // canopy: glass teardrop with pilot silhouette and sun glint
  const glass = ctx.createLinearGradient(60, -96, 210, -30);
  glass.addColorStop(0, "#bdeaff"); glass.addColorStop(0.45, "#3d9fd8"); glass.addColorStop(1, "#123a72");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(46, -50);
  ctx.bezierCurveTo(78, -98, 150, -108, 202, -82);
  ctx.bezierCurveTo(228, -68, 232, -54, 214, -46);
  ctx.bezierCurveTo(160, -34, 84, -36, 46, -50);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(10,24,54,0.8)"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#0d1c3e"; // pilot helmet + shoulders
  ctx.beginPath(); ctx.arc(138, -64, 17, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(138, -40, 24, 12, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#ffb03a";
  ctx.beginPath(); ctx.arc(138, -64, 17, Math.PI * 1.05, Math.PI * 1.85); ctx.lineTo(138, -64); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(84, -86); ctx.quadraticCurveTo(140, -100, 196, -80); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath(); ctx.arc(204, -72, 5, 0, Math.PI * 2); ctx.fill();

  // near wing sweeping toward viewer, gold tip + missile
  const wing = ctx.createLinearGradient(-60, 20, -190, 190);
  wing.addColorStop(0, "#e83e38"); wing.addColorStop(1, "#8e1834");
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(66, 26); ctx.lineTo(-150, 196); ctx.lineTo(-226, 182); ctx.lineTo(-96, 40);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(56,6,22,0.7)"; ctx.lineWidth = 3.2; ctx.stroke();
  ctx.fillStyle = "#ffc845";
  ctx.beginPath();
  ctx.moveTo(-150, 196); ctx.lineTo(-226, 182); ctx.lineTo(-204, 152); ctx.lineTo(-136, 164);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,205,130,0.85)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(58, 30); ctx.lineTo(-144, 190); ctx.stroke();
  // wingtip navigation light
  ctx.fillStyle = "#7ae0ff";
  ctx.beginPath(); ctx.arc(-188, 188, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(122,224,255,0.35)";
  ctx.beginPath(); ctx.arc(-188, 188, 16, 0, Math.PI * 2); ctx.fill();

  // exhaust nozzle
  ctx.fillStyle = "#2a2f42";
  ctx.beginPath();
  ctx.moveTo(-316, -26); ctx.lineTo(-288, -34); ctx.lineTo(-288, 34); ctx.lineTo(-316, 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffb03a";
  ctx.beginPath(); ctx.ellipse(-308, 0, 7, 22, 0, 0, Math.PI * 2); ctx.fill();

  // speed streaks around the airframe
  ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = 3; ctx.lineCap = "round";
  const sr = rng(555);
  for (let i = 0; i < 12; i++) {
    const sy2 = -120 + sr() * 260, sx2 = -420 + sr() * 700, len = 60 + sr() * 130;
    ctx.globalAlpha = 0.16 + sr() * 0.3;
    ctx.beginPath(); ctx.moveTo(sx2, sy2); ctx.lineTo(sx2 - len, sy2 + len * 0.06); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

/* ---------------- weather & particles ---------------- */
function rain(count, seed, slant, alpha) {
  const r = rng(seed);
  ctx.strokeStyle = "rgba(190,220,255," + alpha + ")";
  ctx.lineWidth = 2; ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const x = r() * (W + 300) - 150, y = r() * H, len = 26 + r() * 44;
    ctx.moveTo(x, y);
    ctx.lineTo(x - len * slant, y + len);
  }
  ctx.stroke();
}
function sparks(count, seed, cx, cy, spread, colors) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[Math.floor(r() * colors.length)];
    ctx.globalAlpha = 0.45 + r() * 0.55;
    const x = cx + (r() - 0.5) * spread * 2, y = cy + (r() - 0.5) * spread * 1.2;
    ctx.beginPath(); ctx.arc(x, y, 1.6 + r() * 3.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function vignette() {
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.98);
  v.addColorStop(0, "rgba(4,4,18,0)"); v.addColorStop(1, "rgba(4,4,18,0.5)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

/* ---------------- HUD & banners ---------------- */
function panel(x, y, w, h) {
  ctx.fillStyle = "rgba(8,10,34,0.72)";
  ctx.strokeStyle = "rgba(255,196,92,0.85)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}
function hud(state) {
  ctx.textBaseline = "middle";
  // rings + score, top-left
  panel(26, 24, 300, 86);
  ctx.fillStyle = "#ffc845"; ctx.font = "900 40px 'Arial Black', Arial, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("◎ " + state.rings + " / 12", 48, 56);
  ctx.fillStyle = "#ffe9c4"; ctx.font = "700 21px Arial, sans-serif";
  ctx.fillText("RINGS   SCORE " + state.score, 50, 92);
  // hull, top-right
  panel(W - 326, 24, 300, 86);
  ctx.fillStyle = "#ffe9c4"; ctx.font = "800 20px Arial, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("HULL", W - 300, 48);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath(); ctx.roundRect(W - 300, 66, 248, 22, 8); ctx.fill();
  const hw = 248 * clamp(state.hull, 0, 100) / 100;
  const hg = ctx.createLinearGradient(W - 300, 0, W - 52, 0);
  hg.addColorStop(0, state.hull < 35 ? "#ff4a3c" : "#ff9a2e"); hg.addColorStop(1, "#ffd25e");
  ctx.fillStyle = hg;
  if (hw > 4) { ctx.beginPath(); ctx.roundRect(W - 300, 66, hw, 22, 8); ctx.fill(); }
  ctx.fillStyle = "#ffffff"; ctx.font = "900 24px Arial, sans-serif"; ctx.textAlign = "right";
  ctx.fillText(Math.round(state.hull) + "%", W - 56, 48);
  // flight data, bottom-left
  panel(26, H - 108, 430, 84);
  ctx.textAlign = "left"; ctx.fillStyle = "#bdeaff"; ctx.font = "800 19px Arial, sans-serif";
  ctx.fillText("ALT", 52, H - 84); ctx.fillText("SPEED", 196, H - 84); ctx.fillText("HDG", 356, H - 84);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 36px 'Arial Black', Arial, sans-serif";
  ctx.fillText(state.alt + "m", 50, H - 48);
  ctx.fillText(state.speed + "", 194, H - 48);
  ctx.fillText(state.hdg + "°", 352, H - 48);
  ctx.fillStyle = "#bdeaff"; ctx.font = "700 16px Arial, sans-serif";
  ctx.fillText("km/h", 292, H - 44);
  // compass strip, top-centre
  panel(W / 2 - 210, 24, 420, 52);
  ctx.font = "800 22px Arial, sans-serif"; ctx.textAlign = "center";
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  for (let i = 0; i < 8; i++) {
    const dx = W / 2 - 182 + i * 52;
    ctx.fillStyle = i === 2 ? "#ffc845" : "rgba(220,235,255,0.75)";
    ctx.fillText(dirs[i], dx, 51);
    ctx.fillRect(dx - 1, 64, 2, 7);
  }
  ctx.fillStyle = "#ff5a3c";
  ctx.beginPath();
  ctx.moveTo(W / 2 - 9, 80); ctx.lineTo(W / 2 + 9, 80); ctx.lineTo(W / 2, 94);
  ctx.closePath(); ctx.fill();
  // next-ring arrow
  if (state.arrow) {
    ctx.save();
    ctx.translate(state.arrow.x, state.arrow.y);
    ctx.rotate(state.arrow.a);
    ctx.fillStyle = "#ffc845";
    ctx.beginPath();
    ctx.moveTo(30, 0); ctx.lineTo(-14, -17); ctx.lineTo(-4, 0); ctx.lineTo(-14, 17);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
function banner(lines, y, accent) {
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  let cy = y;
  for (const [text, size, color, weight] of lines) {
    ctx.font = (weight || "900") + " " + size + "px 'Arial Black', Arial, sans-serif";
    ctx.lineWidth = Math.max(4, size / 11);
    ctx.strokeStyle = "rgba(16,6,34,0.92)";
    ctx.strokeText(text, W / 2, cy);
    ctx.fillStyle = color || accent;
    ctx.fillText(text, W / 2, cy);
    cy += size * 1.22;
  }
}

/* ---------------- scene composition ---------------- */
function scene(mode, t, state) {
  const sun = paintSky(mode, t);
  birds(SEED * 13 + 2, 16, "rgba(18,12,44,0.85)");
  cloudBank(220, 40, 1.0, mode === "storm" ? "#101238" : "#2a2064", "rgba(255,140,70,0.4)", 700 + SEED);
  cloudBank(1040, 34, 0.9, mode === "storm" ? "#101238" : "#33246e", "rgba(255,150,80,0.38)", 900 + SEED);
  cloudBank(650, 66, 0.62, "rgba(38,28,88,0.9)", "rgba(255,160,90,0.3)", 1100 + SEED);
  // giant sky-whale silhouette cruising the mid-background, rim-lit
  skyWhale(mode === "victory" ? 360 : 330, mode === "storm" ? 238 : 252, 0.78, mode === "storm" ? 0.85 : 0.96);
  if (mode === "storm") {
    lightning(190, 84, 430, 4242, 5);
    lightning(1090, 70, 360, 777, 3.6);
    lightning(660, 96, 300, 31337, 2.8);
  } else {
    lightning(150, 90, 330, 4242, 3.2);
    if (mode === "play") lightning(1130, 80, 280, 777, 2.6);
  }
  paintGround(mode, sun);

  // receding golden ring course toward the sun
  const course = [
    [920, 452, 110], [1038, 384, 72], [1108, 336, 48], [1152, 306, 32],
  ];
  if (mode === "cover" || mode === "play" || mode === "storm") {
    for (let i = course.length - 1; i >= 0; i--) {
      const [x, y, r] = course[i];
      ring(x, y, r, { dim: i > 1, glowA: i === 0 ? 0.55 : 0.3, chevrons: i === 0 });
    }
  }

  if (mode === "cover") {
    heroJet(520, 408, 1.02, -0.07, 0, true, t);
    cloudBank(150, 696, 0.72, "rgba(32,22,78,0.88)", "rgba(255,150,80,0.5)", 1500);
    cloudBank(1150, 700, 0.68, "rgba(32,22,78,0.86)", "rgba(255,150,80,0.45)", 1700);
    rain(70, 21, 0.42, 0.35);
    sparks(46, 31, 760, 380, 420, ["#ffd98a", "#ffb03a", "#fff3d0"]);
    vignette();
    banner([["STORM VIPER", 118, "#fff3d0"]], 128);
    banner([["— DAWN BREAKER —", 44, "#ffc845"]], 214);
    panel(W / 2 - 330, 616, 660, 58);
    ctx.fillStyle = "#ffe9c4"; ctx.font = "800 25px Arial, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("THREAD 12 GOLDEN RINGS · OUTRUN THE STORM", W / 2, 646);
  } else if (mode === "play") {
    heroJet(state.jetX, state.jetY, 0.94, state.tilt, state.roll, state.boost, t);
    ring(920, 452, 110 + Math.sin(t * 3) * 4, { glowA: 0.6, chevrons: true });
    cloudBank(130, 700, 0.7, "rgba(32,22,78,0.88)", "rgba(255,150,80,0.5)", 1500);
    rain(90, 22, 0.45, 0.4);
    sparks(40, 32, 700, 400, 460, ["#ffd98a", "#ffb03a", "#bdeaff"]);
    vignette();
    hud(state);
    if (state.popup) {
      banner([[state.popup, 54, "#ffd25e"]], 196);
    }
    ctx.fillStyle = "rgba(255,233,196,0.92)"; ctx.font = "700 20px Arial, sans-serif";
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    ctx.fillText("SHIFT boost · SPACE barrel-roll", W - 34, H - 40);
  } else if (mode === "storm") {
    heroJet(state.jetX, state.jetY, 0.98, state.tilt, state.roll, true, t);
    cloudBank(240, 96, 1.05, "rgba(13,14,44,0.95)", "rgba(255,130,70,0.42)", 2100);
    cloudBank(1070, 110, 0.95, "rgba(13,14,44,0.93)", "rgba(255,130,70,0.4)", 2300);
    cloudBank(140, 700, 0.72, "rgba(18,14,58,0.92)", "rgba(255,140,80,0.45)", 2500);
    rain(340, 23, 0.62, 0.55);
    sparks(30, 33, 620, 420, 480, ["#bdeaff", "#ffd98a"]);
    vignette();
    hud(state);
    panel(W / 2 - 300, 108, 600, 64);
    ctx.fillStyle = "#ff5a3c"; ctx.font = "900 38px 'Arial Black', Arial, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("⚡ STORM GATE ⚡", W / 2, 141);
    banner([["BARREL-ROLL THROUGH!", 40, "#ffe9c4"]], 216);
  } else if (mode === "victory") {
    // sunburst rays + ring halo around the climbing jet
    ctx.save();
    ctx.translate(880, 430);
    for (let i = 0; i < 24; i++) {
      ctx.save(); ctx.rotate((i / 24) * Math.PI * 2);
      ctx.fillStyle = i % 2 ? "rgba(255,205,110,0.13)" : "rgba(255,240,190,0.07)";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(760, -26); ctx.lineTo(760, 26); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ring(880, 430, 238, { glowA: 0.5 });
    ring(880, 430, 196, { dim: true, glowA: 0.3 });
    heroJet(600, 392, 1.0, -0.16, 0, true, t);
    birds(SEED * 17 + 4, 22, "rgba(30,16,52,0.9)");
    cloudBank(160, 696, 0.74, "rgba(58,34,102,0.88)", "rgba(255,190,100,0.65)", 1500);
    cloudBank(1140, 700, 0.7, "rgba(58,34,102,0.86)", "rgba(255,190,100,0.6)", 1700);
    sparks(150, 34, 640, 360, 560, ["#ffd25e", "#ff9a2e", "#fff3d0", "#ff7ab0", "#7ae0ff"]);
    vignette();
    banner([["DAWN BROKEN!", 104, "#fff3d0"]], 122);
    banner([["12 / 12 RINGS · THE SKY-WHALE IS HOME", 36, "#ffc845"]], 206);
    panel(W / 2 - 280, 612, 560, 62);
    ctx.fillStyle = "#ffe9c4"; ctx.font = "900 32px 'Arial Black', Arial, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("SCORE " + state.score + " · HULL " + Math.round(state.hull) + "%", W / 2, 644);
  }
}

/* ---------------- gameplay ---------------- */
const game = {
  mode: "cover", t: 0, jetX: 520, jetY: 408, vx: 0, vy: 0, tilt: -0.07,
  roll: 0, rollT: 0, boost: false, rings: 0, score: 0, hull: 100,
  alt: 1240, speed: 640, hdg: 90, ringX: 905, ringY: 452, ringR: 128,
  ringZ: 0, gust: 0, popup: "", popupT: 0, mouse: null, keys: {}, muted: false,
};
function resetGame() {
  Object.assign(game, {
    mode: "play", jetX: 470, jetY: 400, vx: 0, vy: 0, tilt: -0.05, roll: 0,
    rollT: 0, rings: 0, score: 0, hull: 100, ringZ: 0, gust: 0, popup: "",
  });
  placeRing();
}
function placeRing() {
  const r = rng(SEED * 1000 + game.rings * 77 + 9);
  game.ringX = 760 + r() * 360;
  game.ringY = 250 + r() * 260;
  game.ringZ = 0;
}
function step(dt) {
  game.t += dt;
  if (game.mode !== "play" && game.mode !== "storm") return;
  const k = game.keys;
  let ax = 0, ay = 0;
  if (k.ArrowLeft || k.KeyA) ax -= 1;
  if (k.ArrowRight || k.KeyD) ax += 1;
  if (k.ArrowUp || k.KeyW) ay -= 1;
  if (k.ArrowDown || k.KeyS) ay += 1;
  if (game.mouse) {
    ax += clamp((game.mouse.x - game.jetX) / 180, -1, 1);
    ay += clamp((game.mouse.y - game.jetY) / 150, -1, 1);
  }
  game.boost = !!(k.ShiftLeft || k.ShiftRight);
  const power = game.boost ? 1500 : 980;
  game.vx += ax * power * dt;
  game.vy += ay * power * dt;
  // storm gusts shove the jet sideways, harder inside the storm gate
  game.gust = Math.sin(game.t * 0.9) * (game.mode === "storm" ? 260 : 90);
  game.vx += game.gust * dt;
  game.vx *= Math.pow(0.12, dt); game.vy *= Math.pow(0.12, dt);
  game.jetX = clamp(game.jetX + game.vx * dt, 240, 900);
  game.jetY = clamp(game.jetY + game.vy * dt, 190, 580);
  game.tilt = clamp(-0.05 + game.vy * 0.00045, -0.34, 0.3);
  if (game.rollT > 0) {
    game.rollT -= dt;
    game.roll = (1 - Math.max(game.rollT, 0) / 0.65) * Math.PI * 2;
    if (game.rollT <= 0) game.roll = 0;
  }
  game.alt = Math.round(1500 - (game.jetY - 190) * 1.9);
  game.speed = Math.round((game.boost ? 940 : 640) + game.vx * 0.35);
  game.hdg = Math.round(90 + clamp(game.vx * 0.05, -40, 40));

  // the next ring rushes toward the camera; thread it as it passes
  game.ringZ += dt * (game.boost ? 0.42 : 0.3);
  game.ringR = 40 + game.ringZ * 150;
  const noseX = game.jetX + 300, noseY = game.jetY;
  if (game.ringZ >= 1) {
    const dist = Math.hypot(noseX - game.ringX, noseY - game.ringY);
    if (dist < 120) {
      game.rings += 1;
      const perfect = dist < 46;
      const gain = perfect ? 450 : 250;
      game.score += gain;
      game.popup = (perfect ? "PERFECT RING +" : "RING +") + gain;
      game.popupT = 1.4;
      if (game.rings >= 12) { game.mode = "victory"; return; }
      game.mode = game.rings >= 7 && game.rings <= 9 ? "storm" : "play";
      placeRing();
    } else {
      game.hull -= 14;
      game.popup = "MISSED — HULL HIT!";
      game.popupT = 1.4;
      if (game.hull <= 0) { game.hull = 0; game.mode = "cover"; game.popup = ""; return; }
      placeRing();
    }
  }
  // lightning grazes inside the storm gate unless barrel-rolling
  if (game.mode === "storm" && game.rollT <= 0 && Math.random() < dt * 0.16) {
    game.hull -= 6;
    game.popup = "LIGHTNING GRAZE −6";
    game.popupT = 1.1;
    if (game.hull <= 0) { game.hull = 0; game.mode = "cover"; }
  }
  if (game.popupT > 0) { game.popupT -= dt; if (game.popupT <= 0) game.popup = ""; }
}
function drawLive() {
  const state = {
    jetX: game.jetX, jetY: game.jetY, tilt: game.tilt, roll: game.roll,
    boost: game.boost, rings: game.rings, score: game.score, hull: game.hull,
    alt: game.alt, speed: game.speed, hdg: game.hdg, popup: game.popup,
    arrow: game.mode === "play" || game.mode === "storm"
      ? { x: clamp(game.ringX, 90, W - 90), y: 150, a: Math.atan2(game.ringY - game.jetY, game.ringX - game.jetX) }
      : null,
  };
  scene(game.mode, game.t, state);
  if ((game.mode === "play" || game.mode === "storm")) {
    ring(game.ringX, game.ringY, game.ringR, { glowA: 0.55, chevrons: true });
  }
  if (game.mode === "cover" && game.hull <= 0) {
    banner([["LOST IN THE STORM — SPACE TO RETRY", 36, "#ff8a7a"]], 560);
  }
}

/* ---------------- deterministic screenshots ---------------- */
function drawShot(name) {
  const base = {
    jetX: 500, jetY: 404, tilt: -0.06, roll: 0, boost: true, rings: 5,
    score: 1850, hull: 82, alt: 1240, speed: 812, hdg: 94, popup: "", arrow: null,
  };
  if (name === "cover") scene("cover", 3.2, base);
  else if (name === "play") scene("play", 5.1, { ...base, popup: "PERFECT RING +450", arrow: { x: 905, y: 150, a: 0.12 } });
  else if (name === "storm") scene("storm", 7.7, { ...base, rings: 8, score: 3200, hull: 64, speed: 940, alt: 980, hdg: 78, jetX: 520, jetY: 420, tilt: 0.05 });
  else if (name === "victory") scene("victory", 9.3, { ...base, rings: 12, score: 5400, hull: 76 });
  else scene("cover", 3.2, base);
}

if (SHOT) {
  drawShot(SHOT);
} else {
  addEventListener("keydown", (e) => {
    game.keys[e.code] = true;
    if (e.code === "Space") {
      e.preventDefault();
      if (game.mode === "cover" || game.mode === "victory") { game.hull = 100; resetGame(); }
      else if (game.rollT <= 0) game.rollT = 0.65;
    }
    if (e.code === "KeyP") game.mode = game.mode === "cover" ? "play" : "cover";
    if (e.code === "KeyM") game.muted = !game.muted;
  });
  addEventListener("keyup", (e) => { game.keys[e.code] = false; });
  cv.addEventListener("pointermove", (e) => {
    const r = cv.getBoundingClientRect();
    game.mouse = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  });
  cv.addEventListener("pointerdown", () => {
    if (game.mode === "cover" || game.mode === "victory") { game.hull = 100; resetGame(); }
    else if (game.rollT <= 0) game.rollT = 0.65;
  });
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    step(dt);
    drawLive();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
