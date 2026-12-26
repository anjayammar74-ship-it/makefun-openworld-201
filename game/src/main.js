// main.js — Moonfall Tides: you are the tide-keeper. Q lowers the sea, E
// raises it; the drowned kingdom opens and closes around your moon.
// Ring the nine tide bells, then walk through the Moon Gate.
import { WORLD, BELLS, PEOPLE, PEARLS, SPECIES, BOATS, LANDMARKS, TIDE_MIN, TIDE_MAX, heightAt, depthAt, zoneAt, hash2 } from "./world.js";
import { draw } from "./render.js";
import { audioInit, toggleMute, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
}
addEventListener("resize", resize); resize();

export const state = {
  mode: "title", // title | play | win | lose | pause
  time: 0, tide: -0.05, tideTarget: -0.05,
  player: { x: 470, y: 470, vx: 0, vy: 0, face: 1, walk: 0, hp: 100, stamina: 100, boat: null, hurtCd: 0 },
  bells: BELLS.map(b => ({ ...b, rung: false, ringT: 0 })),
  pearls: PEARLS.map(p => ({ ...p, taken: false })),
  boats: BOATS.map(b => ({ ...b, angle: hash2(b.x, b.y) * 6.28 })),
  people: PEOPLE.map(p => ({ ...p, line: 0, bob: hash2(p.x, p.y) * 6.28 })),
  creatures: SPECIES.flatMap(sp => Array.from({ length: sp.n }, (_, i) => ({
    kind: sp.kind, color: sp.color, water: sp.water,
    x: sp.home[0] + (hash2(i, sp.home[0]) - 0.5) * 420,
    y: sp.home[1] + (hash2(sp.home[1], i) - 0.5) * 340,
    a: hash2(i * 7, sp.home[0]) * 6.28, seed: i * 13.7 + sp.home[0],
  }))),
  pearlsGot: 0, zone: null, zoneBannerT: 0, dialogue: null, dialogueT: 0,
  toast: "", toastT: 0, moveTarget: null, camX: 470, camY: 470, shake: 0,
  startedAt: 0, muted: false,
};
const keys = new Set();
let mouse = { x: 0, y: 0 };

function toast(msg, secs = 3.2) { state.toast = msg; state.toastT = secs; }
function bellsRung() { return state.bells.filter(b => b.rung).length; }
export function nearestBell() {
  let best = null, bd = 1e18;
  for (const b of state.bells) if (!b.rung) {
    const d = (b.x - state.player.x) ** 2 + (b.y - state.player.y) ** 2;
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}
export const gateOpen = () => bellsRung() === state.bells.length;

function startGame() {
  if (state.mode === "title") { state.mode = "play"; state.startedAt = state.time; audioInit(); toast("Ring the nine tide bells. Q lowers the sea, E raises it.", 5); }
  else if (state.mode === "win" || state.mode === "lose") location.reload();
}

addEventListener("keydown", e => {
  audioInit();
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  if (k === "enter") startGame();
  if (k === "m") { state.muted = toggleMute(); toast(state.muted ? "Sound off" : "Sound on", 1.2); }
  if (k === "p" && (state.mode === "play" || state.mode === "pause")) state.mode = state.mode === "play" ? "pause" : "play";
  if (k === "r" && state.mode !== "title") location.reload();
  if (k === " " && state.mode === "play") interact();
  keys.add(k);
});
addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));
canvas.addEventListener("pointermove", e => { mouse = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener("pointerdown", e => {
  audioInit();
  if (state.mode !== "play") { startGame(); return; }
  // Tide buttons live bottom-centre of the HUD (drawn by render.js).
  const bx = W / 2, by = H - 64;
  if (Math.hypot(e.clientX - (bx - 228), e.clientY - by) < 30) return nudgeTide(-0.22);
  if (Math.hypot(e.clientX - (bx + 228), e.clientY - by) < 30) return nudgeTide(0.22);
  state.moveTarget = { x: e.clientX - W / 2 + state.camX, y: e.clientY - H / 2 + state.camY };
});
addEventListener("wheel", e => { if (state.mode === "play") nudgeTide(e.deltaY < 0 ? 0.08 : -0.08); }, { passive: true });

function nudgeTide(d) {
  const before = state.tideTarget;
  state.tideTarget = Math.max(TIDE_MIN, Math.min(TIDE_MAX, state.tideTarget + d));
  if (state.tideTarget !== before) sfx.tide(d > 0);
}

function interact() {
  const p = state.player;
  if (p.boat) { // step ashore / overboard
    const b = p.boat; p.boat = null;
    p.x = b.x + 34; p.y = b.y + 10; sfx.splash();
    toast(`You leave the ${b.name}.`, 1.6); return;
  }
  for (const b of state.bells) {
    if (!b.rung && Math.hypot(b.x - p.x, b.y - p.y) < 58) {
      b.rung = true; b.ringT = 1; sfx.bell(bellsRung());
      toast(`${b.name} rings across the water — ${bellsRung()} of 9 bells.` +
        (gateOpen() ? " The Moon Gate is open!" : ""), 4);
      return;
    }
  }
  for (const b of state.boats) {
    if (Math.hypot(b.x - p.x, b.y - p.y) < 62) {
      p.boat = b; p.x = b.x; p.y = b.y; sfx.splash();
      toast(`Aboard the ${b.name}. Sail with WASD; Space steps ashore.`, 3);
      return;
    }
  }
  for (const n of state.people) {
    if (Math.hypot(n.x - p.x, n.y - p.y) < 62) {
      state.dialogue = { name: n.name, text: n.lines[n.line % n.lines.length] };
      n.line++; state.dialogueT = 6; sfx.talk(); return;
    }
  }
}

function update(dt) {
  state.time += dt;
  const p = state.player;
  // The sea answers slowly: your moon drags it.
  state.tide += (state.tideTarget - state.tide) * Math.min(1, dt * 0.55);
  if (state.mode !== "play") return;

  if (keys.has("q")) nudgeTide(-dt * 0.35);
  if (keys.has("e")) nudgeTide(dt * 0.35);

  let dx = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
  let dy = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
  if (dx || dy) state.moveTarget = null;
  else if (state.moveTarget) {
    const tx = state.moveTarget.x - p.x, ty = state.moveTarget.y - p.y, d = Math.hypot(tx, ty);
    if (d < 14) state.moveTarget = null; else { dx = tx / d; dy = ty / d; }
  }
  const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
  const depth = depthAt(p.x, p.y, state.tide);
  const sprint = keys.has("shift");
  let speed;
  if (p.boat) {
    const bd = depthAt(p.boat.x, p.boat.y, state.tide);
    speed = bd > 0.10 ? 300 : 40; // aground on a falling tide
    if (bd <= 0.10 && (dx || dy) && state.toastT <= 0) toast("Aground! Raise the sea with E to float free.", 2);
    p.boat.x = clamp(p.boat.x + dx * speed * dt, 30, WORLD.w - 30);
    p.boat.y = clamp(p.boat.y + dy * speed * dt, 30, WORLD.h - 30);
    if (dx || dy) p.boat.angle = Math.atan2(dy, dx);
    p.x = p.boat.x; p.y = p.boat.y;
  } else {
    speed = depth > 0.45 ? 95 : depth > 0.12 ? 150 : 235; // swim / wade / walk
    if (sprint && depth <= 0.12 && p.stamina > 1) { speed *= 1.55; p.stamina -= 22 * dt; }
    p.x = clamp(p.x + dx * speed * dt, 24, WORLD.w - 24);
    p.y = clamp(p.y + dy * speed * dt, 24, WORLD.h - 24);
    if (depth > 0.45) { // deep water eats strength, then health
      p.stamina -= 13 * dt;
      if (p.stamina <= 0) { p.hp -= 7 * dt; if (state.toastT <= 0) toast("You are drowning — lower the sea (Q) or reach shore!", 2.5); }
    } else p.stamina = Math.min(100, p.stamina + 16 * dt);
  }
  p.stamina = Math.max(0, Math.min(100, p.stamina));
  if (dx) p.face = dx > 0 ? 1 : -1;
  if (dx || dy) p.walk += dt * (p.boat ? 2 : 9);
  p.hurtCd = Math.max(0, p.hurtCd - dt);

  // Pearls mend the keeper.
  for (const pearl of state.pearls) {
    if (!pearl.taken && Math.hypot(pearl.x - p.x, pearl.y - p.y) < 34) {
      pearl.taken = true; state.pearlsGot++; p.hp = Math.min(100, p.hp + 12); sfx.pearl();
      toast(`Moon pearl ${state.pearlsGot} of 18 — the sea mends you (+12).`, 2.4);
    }
  }
  // Creatures migrate with your tide; crabs defend the bare flats.
  for (const c of state.creatures) {
    const cd = depthAt(c.x, c.y, state.tide);
    const happy = c.water === "any" ? true
      : c.water === "low" ? cd < 0.08
      : c.water === "shallow" ? cd > -0.05 && cd < 0.35
      : c.water === "high" ? cd > 0.05
      : c.water === "deep" ? cd > 0.35
      : cd < 0; // land
    c.a += Math.sin(state.time * 0.4 + c.seed) * dt * 0.9 + (happy ? 0 : dt * 2.2);
    const sp = c.kind === "firefly" ? 26 : c.kind === "heron" ? 14 : 44;
    c.x = clamp(c.x + Math.cos(c.a) * sp * dt, 30, WORLD.w - 30);
    c.y = clamp(c.y + Math.sin(c.a) * sp * dt, 30, WORLD.h - 30);
    if (c.kind === "crab" && !p.boat && p.hurtCd <= 0 && Math.hypot(c.x - p.x, c.y - p.y) < 30) {
      p.hp -= 6; p.hurtCd = 1.1; state.shake = 0.35; sfx.pinch();
      toast("A pinch crab objects to your ankles (−6).", 1.8);
    }
  }
  for (const b of state.bells) b.ringT = Math.max(0, b.ringT - dt * 0.25);

  const zone = zoneAt(p.x, p.y);
  if (!state.zone || zone.name !== state.zone.name) { state.zone = zone; state.zoneBannerT = 3; }
  state.zoneBannerT = Math.max(0, state.zoneBannerT - dt);
  state.toastT = Math.max(0, state.toastT - dt);
  state.dialogueT = Math.max(0, state.dialogueT - dt);
  state.shake = Math.max(0, state.shake - dt);

  // The Moon Gate ends the story.
  const gate = LANDMARKS.find(l => l.kind === "gate");
  if (gateOpen() && Math.hypot(gate.x - p.x, gate.y - p.y) < 70) {
    state.mode = "win"; sfx.win();
  }
  if (p.hp <= 0) { p.hp = 0; state.mode = "lose"; sfx.lose(); }

  state.camX += (p.x - state.camX) * Math.min(1, dt * 4);
  state.camY += (p.y - state.camY) * Math.min(1, dt * 4);
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Screenshot presets (?shot=start|play|high|end) stage real scenes of the
// game's own state so screenshots are honest renders, per the kit.
function stageShot(name) {
  const p = state.player;
  if (name === "play") {
    state.mode = "play"; state.tide = state.tideTarget = -0.28;
    state.bells.slice(0, 4).forEach(b => { b.rung = true; });
    state.pearlsGot = 6; state.pearls.slice(0, 6).forEach(x => x.taken = true);
    p.x = 1300; p.y = 870; // Bellmarket Deep: arcade, Madame Vex, next bell
    state.zone = zoneAt(p.x, p.y); state.zoneBannerT = 3;
    toast("Bell of the Market is near — the dotted route leads to it.", 9);
  } else if (name === "high") {
    state.mode = "play"; state.tide = state.tideTarget = 0.48;
    state.bells.slice(0, 6).forEach(b => { b.rung = true; });
    state.pearlsGot = 11;
    const boat = state.boats[3]; p.boat = boat; boat.x = 1760; boat.y = 900; boat.angle = -0.5;
    p.x = boat.x; p.y = boat.y;
    state.zone = zoneAt(p.x, p.y); state.zoneBannerT = 3;
    toast("High sea: the whole kingdom is a harbour now.", 9);
  } else if (name === "end") {
    state.mode = "win"; state.tide = state.tideTarget = 0.1;
    state.bells.forEach(b => { b.rung = true; });
    state.pearlsGot = 14; p.x = 1980; p.y = 1560;
    state.zone = zoneAt(p.x, p.y);
  } else { // start
    state.mode = "title"; state.tide = state.tideTarget = -0.12;
    p.x = 560; p.y = 560; state.zone = zoneAt(p.x, p.y);
  }
  state.camX = p.x; state.camY = p.y;
}
const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);
window.__moonfall = state; // play-test hook

// Scripted play-test (?test=1): exercises tide, bell, boat, talk and win,
// then writes the result into the status line for headless verification.
function runSelfTest() {
  const out = {};
  state.mode = "play";
  nudgeTide(0.4); for (let i = 0; i < 240; i++) update(1 / 60);
  out.tideRaised = +state.tide.toFixed(2);
  nudgeTide(-0.9); for (let i = 0; i < 240; i++) update(1 / 60);
  out.tideLowered = +state.tide.toFixed(2);
  const p = state.player, bell = state.bells[0];
  p.x = bell.x + 20; p.y = bell.y; interact();
  out.bellRung = bell.rung;
  const boat = state.boats[0]; p.x = boat.x + 20; p.y = boat.y; interact();
  out.aboard = !!p.boat; interact(); out.ashore = !p.boat;
  const npc = state.people[0]; p.x = npc.x + 20; p.y = npc.y; interact();
  out.dialogue = state.dialogue ? state.dialogue.name : null;
  state.bells.forEach(b => { b.rung = true; });
  const gate = LANDMARKS.find(l => l.kind === "gate");
  p.x = gate.x; p.y = gate.y + 30; update(1 / 60);
  out.mode = state.mode;
  document.getElementById("status").textContent = "SELFTEST " + JSON.stringify(out);
  document.title = "SELFTEST " + JSON.stringify(out);
}
if (new URLSearchParams(location.search).get("test")) runSelfTest();


let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  draw(ctx, state, W, H, { nearestBell, gateOpen, bellsRung });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
