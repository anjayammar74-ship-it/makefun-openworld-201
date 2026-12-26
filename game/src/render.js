// render.js — draws Moonfall Tides: drowned-kingdom terrain under a moving
// sea, landmarks, bells, people, creatures, the chart (minimap + route),
// HUD with the tide gauge, and title / win / lose screens.
import { WORLD, LANDMARKS, ZONES, CONTENT, heightAt, depthAt, hash2 } from "./world.js";

const TILE = 26;
let mapCache = null, mapTide = 99;

function terrainColor(h, x, y) {
  const n = hash2(Math.floor(x / TILE), Math.floor(y / TILE)) * 0.08;
  if (h < -0.55) return `rgb(${38 + n * 60},${62 + n * 60},${78 + n * 60})`;      // deep seabed
  if (h < -0.25) return `rgb(${92 + n * 70},${104 + n * 60},${84 + n * 50})`;    // drowned streets
  if (h < 0.02) return `rgb(${196 + n * 60},${176 + n * 50},${120 + n * 40})`;  // wet sand
  if (h < 0.35) return `rgb(${104 + n * 60},${158 + n * 60},${96 + n * 50})`;   // grass
  if (h < 0.62) return `rgb(${72 + n * 50},${128 + n * 50},${84 + n * 40})`;    // high meadow
  return `rgb(${150 + n * 50},${146 + n * 50},${138 + n * 40})`;                // pale rock
}

function drawWorld(ctx, s, W, H) {
  const clampCam = (v, world, view) => Math.max(-70, Math.min(world - view + 70, v));
  const camX = clampCam(s.camX - W / 2, WORLD.w, W) + (s.shake ? (Math.random() - 0.5) * 10 * s.shake : 0);
  const camY = clampCam(s.camY - H / 2, WORLD.h, H) + (s.shake ? (Math.random() - 0.5) * 10 * s.shake : 0);
  const x0 = Math.max(0, Math.floor(camX / TILE) * TILE), y0 = Math.max(0, Math.floor(camY / TILE) * TILE);
  const x1 = Math.min(WORLD.w, camX + W + TILE), y1 = Math.min(WORLD.h, camY + H + TILE);
  ctx.fillStyle = "#123a5c"; ctx.fillRect(0, 0, W, H); // open sea beyond the kingdom
  for (let y = y0; y < y1; y += TILE) for (let x = x0; x < x1; x += TILE) {
    const h = heightAt(x + TILE / 2, y + TILE / 2);
    ctx.fillStyle = terrainColor(h, x, y);
    ctx.fillRect(x - camX, y - camY, TILE + 1, TILE + 1);
    const d = s.tide - h;
    if (d > 0) { // the sea itself, deeper = darker, with drifting sparkle
      ctx.fillStyle = `rgba(24,92,150,${Math.min(0.82, 0.30 + d * 0.55)})`;
      ctx.fillRect(x - camX, y - camY, TILE + 1, TILE + 1);
      if (hash2(x / TILE + Math.floor(s.time * 2), y / TILE) > 0.93) {
        ctx.fillStyle = "rgba(220,240,255,0.5)";
        ctx.fillRect(x - camX + 6, y - camY + 11, 13, 2);
      }
    } else if (d > -0.07) { // foam at the waterline
      ctx.fillStyle = "rgba(240,250,255,0.55)";
      ctx.fillRect(x - camX, y - camY + TILE - 4, TILE + 1, 3);
    }
    // Trees and rocks stand on dry high ground.
    const r = hash2(x / TILE * 3.1, y / TILE * 2.7);
    if (h > 0.30 && d < -0.05 && r > 0.82) drawTree(ctx, x - camX + 13, y - camY + 16, 0.8 + r * 0.5);
    else if (h > -0.2 && d < -0.02 && r < 0.05) drawRock(ctx, x - camX + 13, y - camY + 15);
  }
  return { camX, camY };
}
function drawTree(ctx, x, y, sc) {
  ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.beginPath(); ctx.ellipse(x, y + 3, 11 * sc, 4 * sc, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#5a4030"; ctx.fillRect(x - 2, y - 8 * sc, 4, 10 * sc);
  ctx.fillStyle = "#2e6b46"; ctx.beginPath(); ctx.arc(x, y - 16 * sc, 12 * sc, 0, 7); ctx.fill();
  ctx.fillStyle = "#3c8a5a"; ctx.beginPath(); ctx.arc(x - 4 * sc, y - 20 * sc, 8 * sc, 0, 7); ctx.fill();
}
function drawRock(ctx, x, y) {
  ctx.fillStyle = "#8d929c"; ctx.beginPath();
  ctx.moveTo(x - 10, y + 4); ctx.lineTo(x - 4, y - 8); ctx.lineTo(x + 6, y - 6); ctx.lineTo(x + 11, y + 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#aab0ba"; ctx.beginPath(); ctx.moveTo(x - 4, y - 8); ctx.lineTo(x + 6, y - 6); ctx.lineTo(x + 2, y + 2); ctx.closePath(); ctx.fill();
}

function label(ctx, text, x, y, color = "#fff") {
  ctx.font = "600 13px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(6,18,32,0.65)";
  const w = ctx.measureText(text).width + 14;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 12, w, 20, 9); ctx.fill();
  ctx.fillStyle = color; ctx.fillText(text, x, y + 3);
}

function drawLandmark(ctx, lm, x, y, s, gateOpen) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(0, 16, 30, 8, 0, 0, 7); ctx.fill();
  const stone = "#cfc8b8", dark = "#8f8878", gold = "#f2c14e";
  if (lm.kind === "lighthouse") {
    ctx.fillStyle = "#f4efe2"; ctx.fillRect(-11, -86, 22, 102);
    ctx.fillStyle = "#c64b3f"; ctx.fillRect(-11, -66, 22, 16); ctx.fillRect(-11, -34, 22, 16);
    ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0, -96, 10, 0, 7); ctx.fill();
    const a = s.time * 0.7;
    ctx.fillStyle = "rgba(255,230,150,0.20)";
    ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(Math.cos(a) * 190, -96 + Math.sin(a) * 60); ctx.lineTo(Math.cos(a + 0.35) * 190, -96 + Math.sin(a + 0.35) * 60); ctx.closePath(); ctx.fill();
  } else if (lm.kind === "arch" || lm.kind === "gate") {
    const open = lm.kind === "gate" && gateOpen;
    ctx.fillStyle = stone; ctx.fillRect(-34, -78, 14, 94); ctx.fillRect(20, -78, 14, 94);
    ctx.beginPath(); ctx.arc(0, -78, 34, Math.PI, 0); ctx.lineWidth = 13; ctx.strokeStyle = stone; ctx.stroke();
    if (lm.kind === "gate") {
      ctx.fillStyle = open ? "rgba(255,240,190,0.85)" : "rgba(90,110,160,0.55)";
      ctx.beginPath(); ctx.arc(0, -20, 24, Math.PI, 0); ctx.lineTo(24, 16); ctx.lineTo(-24, 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0, -112, 9, 0, 7); ctx.fill();
    }
  } else if (lm.kind === "spire" || lm.kind === "obelisk") {
    ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(-13, 16); ctx.lineTo(0, -118); ctx.lineTo(13, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0, -122, 6, 0, 7); ctx.fill();
  } else if (lm.kind === "crown") {
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.moveTo(-36, 10); ctx.lineTo(-36, -34); ctx.lineTo(-18, -12); ctx.lineTo(0, -48);
    ctx.lineTo(18, -12); ctx.lineTo(36, -34); ctx.lineTo(36, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c64b6b"; [-20, 0, 20].forEach(px => { ctx.beginPath(); ctx.arc(px, -4, 5, 0, 7); ctx.fill(); });
  } else if (lm.kind === "statue") {
    ctx.fillStyle = stone; ctx.fillRect(-16, 2, 32, 14);
    ctx.beginPath(); ctx.arc(0, -52, 11, 0, 7); ctx.fill();
    ctx.fillRect(-9, -44, 18, 48);
    ctx.strokeStyle = dark; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(14, -70); ctx.lineTo(20, 8); ctx.stroke();
  } else if (lm.kind === "wreck") {
    ctx.fillStyle = "#6b4a33"; ctx.beginPath(); ctx.moveTo(-46, 8); ctx.lineTo(40, 8); ctx.lineTo(26, 24); ctx.lineTo(-30, 24); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#54382a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-4, 8); ctx.lineTo(6, -72); ctx.stroke();
    ctx.fillStyle = "rgba(244,239,226,0.85)"; ctx.beginPath(); ctx.moveTo(6, -70); ctx.lineTo(38, -22); ctx.lineTo(8, -18); ctx.closePath(); ctx.fill();
  } else if (lm.kind === "arcade") {
    ctx.fillStyle = stone;
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * 26 - 6, -52, 12, 68);
    ctx.fillRect(-70, -66, 140, 15);
    ctx.fillStyle = "#c64b3f"; ctx.beginPath(); ctx.moveTo(-78, -66); ctx.lineTo(0, -96); ctx.lineTo(78, -66); ctx.closePath(); ctx.fill();
  } else if (lm.kind === "shrine") {
    ctx.fillStyle = stone; ctx.fillRect(-24, -10, 48, 26);
    ctx.fillStyle = "#3c8a5a"; ctx.beginPath(); ctx.moveTo(-32, -10); ctx.lineTo(0, -44); ctx.lineTo(32, -10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0, -20, 6, 0, 7); ctx.fill();
  } else if (lm.kind === "turtle") {
    ctx.fillStyle = "#5fae8a"; ctx.beginPath(); ctx.ellipse(0, 2, 44, 24, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#4a8a6c"; ctx.beginPath(); ctx.ellipse(0, -6, 30, 16, 0, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(48, 4, 10, 0, 7); ctx.fill();
  } else { // cottage
    ctx.fillStyle = "#e8dcc4"; ctx.fillRect(-26, -30, 52, 46);
    ctx.fillStyle = "#a85a3f"; ctx.beginPath(); ctx.moveTo(-33, -30); ctx.lineTo(0, -58); ctx.lineTo(33, -30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = gold; ctx.fillRect(-6, -18, 12, 14);
  }
  ctx.restore();
  label(ctx, lm.name, x, y - 128, "#ffe9b0");
}

function drawBell(ctx, b, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  const bob = Math.sin(s.time * 1.6 + b.x) * 2;
  ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(0, 14, 22, 6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#7a6a55"; ctx.fillRect(-20, -56 + bob, 7, 70); ctx.fillRect(13, -56 + bob, 7, 70);
  ctx.fillRect(-24, -64 + bob, 48, 9);
  ctx.fillStyle = b.rung ? "#ffd94e" : "#b8c4d4";
  ctx.beginPath(); ctx.moveTo(-13, -26 + bob); ctx.quadraticCurveTo(-13, -52 + bob, 0, -54 + bob);
  ctx.quadraticCurveTo(13, -52 + bob, 13, -26 + bob); ctx.lineTo(16, -20 + bob); ctx.lineTo(-16, -20 + bob); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -16 + bob, 4, 0, 7); ctx.fill();
  if (b.rung) {
    ctx.strokeStyle = `rgba(255,217,78,${0.35 + 0.3 * Math.sin(s.time * 3)})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, -34 + bob, 26 + 5 * Math.sin(s.time * 3), 0, 7); ctx.stroke();
  } else {
    ctx.fillStyle = "#fff"; ctx.font = "bold 20px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("!", 0, -74 + bob + Math.sin(s.time * 4) * 3);
  }
  ctx.restore();
}

function drawPerson(ctx, n, x, y, s, isPlayer = false) {
  const bob = Math.sin(s.time * 3 + (n.bob || 0)) * 1.6 + (isPlayer ? Math.abs(Math.sin(n.walk)) * -3 : 0);
  ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(0, 16 - bob, 13, 4.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = isPlayer ? "#274b73" : n.cloak;
  ctx.beginPath(); ctx.moveTo(-11, 16); ctx.quadraticCurveTo(-13, -12, 0, -16);
  ctx.quadraticCurveTo(13, -12, 11, 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f2c9a0"; ctx.beginPath(); ctx.arc(0, -20, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = isPlayer ? "#1b3554" : n.cloak;
  ctx.beginPath(); ctx.arc(0, -23, 9.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill(); // hood
  if (isPlayer) { // lantern of the tide-keeper
    const lx = 15 * n.face;
    ctx.strokeStyle = "#3a2c1c"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(6 * n.face, -4); ctx.lineTo(lx, 4); ctx.stroke();
    const glow = ctx.createRadialGradient(lx, 10, 2, lx, 10, 46);
    glow.addColorStop(0, "rgba(255,214,110,0.55)"); glow.addColorStop(1, "rgba(255,214,110,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, 10, 46, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffd66e"; ctx.fillRect(lx - 4, 4, 8, 11);
    ctx.strokeStyle = "#6b5322"; ctx.lineWidth = 1.6; ctx.strokeRect(lx - 4, 4, 8, 11);
  }
  ctx.restore();
}

function drawBoat(ctx, b, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(b.angle);
  ctx.fillStyle = "rgba(0,0,0,0.20)"; ctx.beginPath(); ctx.ellipse(0, 8, 34, 10, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#8a5a38"; ctx.beginPath();
  ctx.moveTo(-32, -11); ctx.lineTo(38, 0); ctx.lineTo(-32, 11); ctx.lineTo(-24, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#a87448"; ctx.beginPath();
  ctx.moveTo(-26, -7); ctx.lineTo(28, 0); ctx.lineTo(-26, 7); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#54382a"; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(2, -46); ctx.stroke();
  const flap = Math.sin(s.time * 2.4 + b.x) * 4;
  ctx.fillStyle = "#f6efdd"; ctx.beginPath();
  ctx.moveTo(4, -45); ctx.quadraticCurveTo(26 + flap, -26, 6, -6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c64b3f"; ctx.beginPath(); ctx.moveTo(2, -46); ctx.lineTo(16, -42); ctx.lineTo(2, -38); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawCreature(ctx, c, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  const t = s.time * 6 + c.seed;
  ctx.fillStyle = c.color;
  if (c.kind === "crab") {
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 7, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = c.color; ctx.lineWidth = 2.4;
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(sd * 8, -3 + i * 3);
      ctx.lineTo(sd * (16 + Math.sin(t + i) * 2), -6 + i * 6); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(-11, -8, 5, 0, 7); ctx.arc(11, -8, 5, 0, 7); ctx.fill();
  } else if (c.kind === "eel" || c.kind === "ray") {
    ctx.globalAlpha = 0.8;
    if (c.kind === "eel") {
      ctx.strokeStyle = c.color; ctx.lineWidth = 4; ctx.beginPath();
      for (let i = 0; i <= 5; i++) ctx.lineTo(-i * 7, Math.sin(t - i * 1.2) * 5);
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.quadraticCurveTo(0, -16 + Math.sin(t) * 5, -16, 0);
      ctx.quadraticCurveTo(0, 16 - Math.sin(t) * 5, 16, 0); ctx.fill();
    }
  } else if (c.kind === "heron") {
    ctx.strokeStyle = "#5a6577"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-3, 6); ctx.lineTo(-3, 16); ctx.moveTo(3, 6); ctx.lineTo(3, 16); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 12, 7, -0.3, 0, 7); ctx.fill();
    ctx.strokeStyle = c.color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(9, -4); ctx.quadraticCurveTo(16, -14, 20, -16); ctx.stroke();
    ctx.fillStyle = "#f2c14e"; ctx.beginPath(); ctx.moveTo(20, -17); ctx.lineTo(30, -14); ctx.lineTo(20, -13); ctx.closePath(); ctx.fill();
  } else if (c.kind === "turtle") {
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#3f7d5f"; ctx.beginPath(); ctx.ellipse(0, 0, 9, 6.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(17, 0, 5, 0, 7); ctx.fill();
  } else { // firefly
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 15);
    glow.addColorStop(0, "rgba(255,233,138,0.95)"); glow.addColorStop(1, "rgba(255,233,138,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, Math.sin(t) * 4, 15, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function buildMinimap(s) {
  if (mapCache && Math.abs(mapTide - s.tide) < 0.04) return mapCache;
  mapTide = s.tide;
  const mw = 260, mh = 180, c = document.createElement("canvas");
  c.width = mw; c.height = mh;
  const g = c.getContext("2d");
  for (let py = 0; py < mh; py += 3) for (let px = 0; px < mw; px += 3) {
    const wx = px / mw * WORLD.w, wy = py / mh * WORLD.h;
    const h = heightAt(wx, wy);
    g.fillStyle = s.tide - h > 0 ? "#1d5c96" : terrainColor(h, wx, wy);
    g.fillRect(px, py, 3, 3);
  }
  mapCache = c; return c;
}

function drawChart(ctx, s, W, helpers) {
  const mw = 260, mh = 180, x = W - mw - 16, y = 16;
  ctx.save();
  ctx.fillStyle = "rgba(8,22,38,0.82)";
  ctx.beginPath(); ctx.roundRect(x - 8, y - 8, mw + 16, mh + 34, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,233,176,0.5)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.drawImage(buildMinimap(s), x, y);
  const px = wx => x + wx / WORLD.w * mw, py = wy => y + wy / WORLD.h * mh;
  ctx.font = "600 10px Georgia, serif"; ctx.textAlign = "center";
  for (const z of ZONES) { ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fillText(z.name.split(" ").slice(-1)[0], px(z.x), py(z.y)); }
  for (const lm of LANDMARKS) { ctx.fillStyle = "#ffe9b0"; ctx.fillRect(px(lm.x) - 2, py(lm.y) - 2, 4, 4); }
  // Dotted route to the next silent bell (or the open gate).
  const target = helpers.gateOpen() ? LANDMARKS.find(l => l.kind === "gate") : helpers.nearestBell();
  if (target) {
    ctx.strokeStyle = "#ffd94e"; ctx.lineWidth = 2.4; ctx.setLineDash([5, 5]);
    ctx.lineDashOffset = -s.time * 22;
    ctx.beginPath(); ctx.moveTo(px(s.player.x), py(s.player.y));
    ctx.quadraticCurveTo(px((s.player.x + target.x) / 2), py(Math.min(s.player.y, target.y) - 120), px(target.x), py(target.y));
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#ffd94e"; ctx.beginPath(); ctx.arc(px(target.x), py(target.y), 5 + Math.sin(s.time * 4) * 1.6, 0, 7); ctx.fill();
  }
  for (const b of s.bells) { ctx.fillStyle = b.rung ? "#ffd94e" : "#ffffff"; ctx.beginPath(); ctx.arc(px(b.x), py(b.y), 3, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#ff5a4e"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px(s.player.x), py(s.player.y), 5.5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ffe9b0"; ctx.font = "bold 12px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillText("CHART OF THE DROWNED KINGDOM", x, y + mh + 20);
  ctx.restore();
}

function bar(ctx, x, y, w, frac, color, text) {
  ctx.fillStyle = "rgba(8,22,38,0.78)"; ctx.beginPath(); ctx.roundRect(x, y, w, 17, 8); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * frac), 13, 6); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = "bold 11px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillText(text, x + 9, y + 13);
}

function drawHUD(ctx, s, W, H, helpers) {
  const p = s.player;
  ctx.save();
  // Quest card, top-left.
  ctx.fillStyle = "rgba(8,22,38,0.82)"; ctx.beginPath(); ctx.roundRect(14, 14, 330, 92, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,233,176,0.5)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = "#ffe9b0"; ctx.font = "bold 19px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillText("MOONFALL TIDES", 28, 40);
  ctx.fillStyle = "#fff"; ctx.font = "14px Georgia, serif";
  const rung = helpers.bellsRung();
  ctx.fillText(helpers.gateOpen() ? "✦ The Moon Gate stands open — go through it!"
    : `🔔 Tide bells rung: ${rung} / 9   •   ○ Moon pearls: ${s.pearlsGot} / 18`, 28, 64);
  const nb = helpers.nearestBell();
  ctx.fillStyle = "#bfe3ff"; ctx.font = "13px Georgia, serif";
  ctx.fillText(helpers.gateOpen() ? "Follow the golden route on your chart."
    : nb ? `Next: ${nb.name} — ${Math.round(Math.hypot(nb.x - p.x, nb.y - p.y) / 10)} paces (dotted route)`
    : "", 28, 86);
  bar(ctx, 14, 116, 200, p.hp / 100, "#e05a4e", `♥ ${Math.ceil(p.hp)}`);
  bar(ctx, 14, 138, 200, p.stamina / 100, "#5ac8a8", `strength ${Math.round(p.stamina)}`);
  if (p.boat) label(ctx, `⛵ aboard ${p.boat.name} — Space steps ashore`, 168, 182, "#bfe3ff");

  // Tide gauge, bottom-centre: the heart of the game.
  const gx = W / 2 - 190, gy = H - 82, gw = 380;
  ctx.fillStyle = "rgba(8,22,38,0.85)"; ctx.beginPath(); ctx.roundRect(gx - 70, gy - 34, gw + 140, 78, 14); ctx.fill();
  ctx.strokeStyle = "rgba(140,200,255,0.6)"; ctx.stroke();
  ctx.fillStyle = "#bfe3ff"; ctx.font = "bold 13px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("🌙  THE SEA OBEYS YOUR MOON  🌙", W / 2, gy - 14);
  const grad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
  grad.addColorStop(0, "#c9a86a"); grad.addColorStop(0.5, "#3f8fc9"); grad.addColorStop(1, "#144a80");
  ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(gx, gy, gw, 20, 10); ctx.fill();
  const frac = (s.tide - (-0.55)) / 1.1;
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(gx + frac * gw, gy + 10, 13, 0, 7); ctx.fill();
  ctx.fillStyle = "#144a80"; ctx.font = "bold 13px Georgia, serif"; ctx.fillText("☾", gx + frac * gw, gy + 15);
  ctx.fillStyle = "#ffe9b0"; ctx.font = "bold 12px Georgia, serif";
  ctx.fillText("◀ Q  LOW SEA: seabed streets", gx + 84, gy + 38);
  ctx.fillText("HIGH SEA: sail anywhere  E ▶", gx + gw - 84, gy + 38);
  for (const [bx, sym] of [[W / 2 - 228, "−"], [W / 2 + 228, "+"]]) {
    ctx.fillStyle = "rgba(63,143,201,0.9)"; ctx.beginPath(); ctx.arc(bx, H - 64, 24, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 26px Georgia, serif"; ctx.fillText(sym, bx, H - 55);
  }
  ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.font = "12.5px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillText("WASD / click: move   Shift: run   Space: ring bell · board skiff · talk   Wheel: tide   P: pause   M: sound", 16, H - 16);

  if (s.zoneBannerT > 0 && s.zone) {
    ctx.globalAlpha = Math.min(1, s.zoneBannerT);
    ctx.textAlign = "center"; ctx.fillStyle = s.zone.hue;
    ctx.font = "bold 34px Georgia, serif";
    ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 10;
    ctx.fillText(s.zone.name.toUpperCase(), W / 2, 74);
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
  if (s.toastT > 0) {
    ctx.font = "600 16px Georgia, serif"; ctx.textAlign = "center";
    const w = ctx.measureText(s.toast).width + 36;
    ctx.fillStyle = "rgba(8,22,38,0.88)"; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, H - 148, w, 34, 17); ctx.fill();
    ctx.strokeStyle = "rgba(255,217,78,0.65)"; ctx.stroke();
    ctx.fillStyle = "#fff3cf"; ctx.fillText(s.toast, W / 2, H - 126);
  }
  if (s.dialogueT > 0 && s.dialogue) {
    ctx.fillStyle = "rgba(8,22,38,0.92)"; ctx.beginPath(); ctx.roundRect(W / 2 - 330, H - 240, 660, 76, 14); ctx.fill();
    ctx.strokeStyle = "rgba(255,233,176,0.7)"; ctx.stroke();
    ctx.textAlign = "left"; ctx.fillStyle = "#ffe9b0"; ctx.font = "bold 15px Georgia, serif";
    ctx.fillText(s.dialogue.name, W / 2 - 306, H - 212);
    ctx.fillStyle = "#fff"; ctx.font = "16px Georgia, serif";
    ctx.fillText(s.dialogue.text, W / 2 - 306, H - 186);
  }
  ctx.restore();
}

function overlay(ctx, W, H, title, lines, foot) {
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "rgba(6,16,34,0.55)"); g.addColorStop(0.55, "rgba(6,16,34,0.30)"); g.addColorStop(1, "rgba(6,16,34,0.72)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe9b0"; ctx.font = "bold 64px Georgia, serif";
  ctx.shadowColor = "rgba(0,0,0,0.8)"; ctx.shadowBlur = 16;
  ctx.fillText(title, W / 2, H * 0.30);
  ctx.shadowBlur = 8; ctx.fillStyle = "#eaf4ff"; ctx.font = "21px Georgia, serif";
  lines.forEach((ln, i) => ctx.fillText(ln, W / 2, H * 0.30 + 52 + i * 32));
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,217,78,0.95)"; ctx.font = "bold 20px Georgia, serif";
  ctx.fillText(foot, W / 2, H * 0.30 + 52 + lines.length * 32 + 34);
  ctx.restore();
}

export function draw(ctx, s, W, H, helpers) {
  const { camX, camY } = drawWorld(ctx, s, W, H);
  const X = wx => wx - camX, Y = wy => wy - camY;
  const inView = (wx, wy, m = 160) => wx > camX - m && wx < camX + W + m && wy > camY - m && wy < camY + H + m;

  // Dotted route in the world, from keeper to the next bell.
  const target = helpers.gateOpen() ? LANDMARKS.find(l => l.kind === "gate") : helpers.nearestBell();
  if (target && s.mode === "play") {
    ctx.strokeStyle = "rgba(255,217,78,0.85)"; ctx.lineWidth = 3.5; ctx.setLineDash([2, 14]);
    ctx.lineCap = "round"; ctx.lineDashOffset = -s.time * 30;
    ctx.beginPath(); ctx.moveTo(X(s.player.x), Y(s.player.y)); ctx.lineTo(X(target.x), Y(target.y)); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (s.moveTarget) {
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(X(s.moveTarget.x), Y(s.moveTarget.y), 9 + Math.sin(s.time * 6) * 2, 0, 7); ctx.stroke();
  }
  for (const pearl of s.pearls) if (!pearl.taken && inView(pearl.x, pearl.y)) {
    const bob = Math.sin(s.time * 3 + pearl.x) * 3;
    const glow = ctx.createRadialGradient(X(pearl.x), Y(pearl.y) + bob, 1, X(pearl.x), Y(pearl.y) + bob, 22);
    glow.addColorStop(0, "rgba(255,244,200,0.9)"); glow.addColorStop(1, "rgba(255,244,200,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(X(pearl.x), Y(pearl.y) + bob, 22, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff6da"; ctx.beginPath(); ctx.arc(X(pearl.x), Y(pearl.y) + bob, 6, 0, 7); ctx.fill();
  }
  for (const c of s.creatures) if (inView(c.x, c.y)) drawCreature(ctx, c, X(c.x), Y(c.y), s);
  for (const b of s.boats) if (inView(b.x, b.y)) { drawBoat(ctx, b, X(b.x), Y(b.y), s); if (Math.hypot(b.x - s.player.x, b.y - s.player.y) < 300) label(ctx, "⛵ " + b.name, X(b.x), Y(b.y) - 66, "#bfe3ff"); }
  for (const lm of LANDMARKS) if (inView(lm.x, lm.y, 260)) drawLandmark(ctx, lm, X(lm.x), Y(lm.y), s, helpers.gateOpen());
  for (const b of s.bells) if (inView(b.x, b.y)) {
    drawBell(ctx, b, X(b.x), Y(b.y), s);
    if (Math.hypot(b.x - s.player.x, b.y - s.player.y) < 340) label(ctx, (b.rung ? "🔔 " : "🔕 ") + b.name, X(b.x), Y(b.y) + 38, b.rung ? "#ffd94e" : "#fff");
  }
  for (const n of s.people) if (inView(n.x, n.y)) {
    drawPerson(ctx, n, X(n.x), Y(n.y), s);
    if (Math.hypot(n.x - s.player.x, n.y - s.player.y) < 300) label(ctx, n.name, X(n.x), Y(n.y) - 44);
  }
  // Interaction prompt.
  if (s.mode === "play" && !s.player.boat) {
    const near = s.bells.find(b => !b.rung && Math.hypot(b.x - s.player.x, b.y - s.player.y) < 58)
      || s.boats.find(b => Math.hypot(b.x - s.player.x, b.y - s.player.y) < 62)
      || s.people.find(n => Math.hypot(n.x - s.player.x, n.y - s.player.y) < 62);
    if (near) label(ctx, "SPACE", X(s.player.x), Y(s.player.y) - 52, "#ffd94e");
  }
  if (!s.player.boat) drawPerson(ctx, s.player, X(s.player.x), Y(s.player.y), s, true);
  else drawPerson(ctx, { ...s.player, bob: 0 }, X(s.player.x), Y(s.player.y) - 6, s, true);

  // Drifting storm-cloud shadows for depth.
  ctx.fillStyle = "rgba(10,24,44,0.13)";
  for (let i = 0; i < 4; i++) {
    const cx = ((s.time * 14 + i * 620) % (W + 700)) - 350, cy = (i * 260 + 90) % H;
    ctx.beginPath(); ctx.ellipse(cx, cy, 240, 70, 0, 0, 7); ctx.fill();
  }

  if (s.mode === "play" || s.mode === "pause") { drawChart(ctx, s, W, helpers); drawHUD(ctx, s, W, H, helpers); }
  if (s.mode === "title") {
    drawChart(ctx, s, W, helpers);
    overlay(ctx, W, H, "🌙 MOONFALL TIDES 🌙", [
      "You are the tide-keeper of a drowned kingdom. The sea obeys your moon:",
      "Q lowers it to bare the seabed streets — E raises it to sail anywhere.",
      `Cross ${CONTENT.zones} shores and ${CONTENT.landmarks} landmarks, talk to ${CONTENT.people} who stayed,`,
      `gather ${CONTENT.pearls} moon pearls, and ring the ${CONTENT.bells} tide bells to open the Moon Gate.`,
      "WASD / click to move · Space to ring, board and talk · Shift to run",
    ], "Press ENTER or click to take up the moon");
  } else if (s.mode === "win") {
    drawChart(ctx, s, W, helpers);
    overlay(ctx, W, H, "✦ THE MOON GATE OPENS ✦", [
      "Nine bells sing under an obedient sea, and the kingdom breathes again.",
      `Bells rung: 9 / 9      Moon pearls: ${s.pearlsGot} / 18      Health left: ${Math.ceil(s.player.hp)}`,
      "The Prince-Under-Water sends his regards, and dry socks.",
    ], "Press ENTER to play again");
  } else if (s.mode === "lose") {
    overlay(ctx, W, H, "THE SEA KEEPS YOU", [
      "The tide closes over the lantern. Somewhere, a crab applauds.",
      `Bells rung: ${helpers.bellsRung()} / 9      Moon pearls: ${s.pearlsGot} / 18`,
      "Lower the sea before deep water spends your strength.",
    ], "Press ENTER to try again");
  } else if (s.mode === "pause") {
    overlay(ctx, W, H, "PAUSED", ["The moon waits."], "Press P to continue");
  }
}
