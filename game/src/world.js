// world.js — the drowned kingdom of Moonfall: terrain heights, named zones,
// landmarks, tide bells, people, pearls, creatures and boats. Pure data and
// maths; main.js owns the living state, render.js draws it.

export const WORLD = { w: 2600, h: 1800 };

// Deterministic hash noise so every visit sees the same kingdom.
export function hash2(x, y) {
  let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

// Land height in [-1, 1]. The tide level slides between -0.55 and 0.55;
// wherever height < tide, the sea stands. Raising the moon floods the
// causeways; lowering it bares the seabed streets.
const ISLANDS = [
  [420, 420, 430, 0.95], [1250, 330, 380, 0.85], [2150, 430, 460, 1.0],
  [650, 1050, 420, 0.9], [1500, 950, 360, 0.8], [2280, 1180, 430, 0.95],
  [1050, 1520, 400, 0.85], [1950, 1580, 360, 0.8], [300, 1580, 330, 0.75],
];
export function heightAt(x, y) {
  let h = -0.62
    + 0.34 * Math.sin(x * 0.0016 + 1.7) * Math.cos(y * 0.0019 - 0.6)
    + 0.18 * Math.sin((x + y) * 0.0031)
    + 0.10 * Math.sin(x * 0.008) * Math.sin(y * 0.007);
  for (const [cx, cy, r, peak] of ISLANDS) {
    const d = Math.hypot(x - cx, y - cy) / r;
    if (d < 1.6) h += peak * Math.max(0, 1 - d * d) ** 1.4;
  }
  // A drowned high street runs diagonally: dry at low tide, a canal at high.
  const street = Math.abs((y - 0.42 * x) - 260) / 90;
  if (street < 1) h += 0.34 * (1 - street);
  return Math.max(-1, Math.min(1, h));
}

export const TIDE_MIN = -0.55, TIDE_MAX = 0.55;
export const depthAt = (x, y, tide) => tide - heightAt(x, y);

// 8 named zones of the kingdom.
export const ZONES = [
  { name: "Lantern Shoals", x: 420, y: 420, hue: "#ffd98a" },
  { name: "Gullspire Reach", x: 1250, y: 330, hue: "#bfe3ff" },
  { name: "The Sunken Crown", x: 2150, y: 430, hue: "#ffc4d6" },
  { name: "Eelgrass Hollow", x: 650, y: 1050, hue: "#b8f0c8" },
  { name: "Bellmarket Deep", x: 1500, y: 950, hue: "#ffe9a8" },
  { name: "Stormglass Bluffs", x: 2280, y: 1180, hue: "#c9c2ff" },
  { name: "Turtlemother Bay", x: 1050, y: 1520, hue: "#a8ecd8" },
  { name: "The Moon Gate Shore", x: 1950, y: 1580, hue: "#f6e7ff" },
];
export function zoneAt(x, y) {
  let best = ZONES[0], bd = 1e18;
  for (const z of ZONES) {
    const d = (x - z.x) ** 2 + (y - z.y) ** 2;
    if (d < bd) { bd = d; best = z; }
  }
  return best;
}

// 12 landmarks: tall silhouettes that pull you across the water.
export const LANDMARKS = [
  { name: "First Lantern", kind: "lighthouse", x: 430, y: 360 },
  { name: "Widow's Arch", kind: "arch", x: 880, y: 560 },
  { name: "Gullspire", kind: "spire", x: 1260, y: 280 },
  { name: "The Drowned Crown", kind: "crown", x: 2160, y: 380 },
  { name: "Statue of the Ferryman", kind: "statue", x: 1620, y: 620 },
  { name: "Wreck of the Amaranth", kind: "wreck", x: 700, y: 820 },
  { name: "Eelgrass Shrine", kind: "shrine", x: 620, y: 1080 },
  { name: "Bellmarket Arcade", kind: "arcade", x: 1500, y: 920 },
  { name: "Stormglass Obelisk", kind: "obelisk", x: 2300, y: 1120 },
  { name: "Turtlemother Rock", kind: "turtle", x: 1040, y: 1480 },
  { name: "The Moon Gate", kind: "gate", x: 1980, y: 1520 },
  { name: "Keeper's Cottage", kind: "cottage", x: 330, y: 1560 },
];

// 9 tide bells: the task. Some stand in the seabed (ring them at low tide),
// some on islets only a boat or a high sea can reach.
export const BELLS = [
  { name: "Bell of First Light", x: 520, y: 500 },
  { name: "Bell of Gulls", x: 1180, y: 430 },
  { name: "Bell of the Crown", x: 2060, y: 540 },
  { name: "Bell of Eels", x: 760, y: 980 },
  { name: "Bell of the Market", x: 1430, y: 1030 },
  { name: "Bell of Storms", x: 2200, y: 1280 },
  { name: "Bell of Turtles", x: 1120, y: 1420 },
  { name: "Bell of the Deep Street", x: 960, y: 760 },
  { name: "Bell of the Last Moon", x: 1880, y: 1400 },
];

// 10 people who stayed when the sea came in. Talk with Space.
export const PEOPLE = [
  { name: "Old Marrow, lantern-keeper", x: 470, y: 430, cloak: "#e8b34b",
    lines: ["You hold the moon now, keeper. Q lets the sea fall, E calls it back.",
            "Bells in the seabed want a low sea. Islet bells want a boat, or a high one."] },
  { name: "Sella the net-mender", x: 1210, y: 380, cloak: "#7fc8bc",
    lines: ["Crabs pinch hardest when the flats are bare. Watch your ankles.",
            "Moon pearls wash up where the water turns. They mend a keeper."] },
  { name: "Prince-Under-Water", x: 2120, y: 470, cloak: "#c98ae0",
    lines: ["My crown drowned politely. Ring every bell and the Moon Gate opens.",
            "Nine bells. I counted from my balcony, under the waves."] },
  { name: "Brine, eel-fisher", x: 690, y: 1010, cloak: "#8fd07f",
    lines: ["Eels run when the tide turns. Follow them, they know the deep street.",
            "Deep water eats your strength. A skiff is kinder than swimming."] },
  { name: "Madame Vex, bell-founder", x: 1540, y: 980, cloak: "#e07f9a",
    lines: ["I cast those bells to be rung by hand, not by drowning. Space, dear.",
            "The dotted line on your chart is the nearest silent bell."] },
  { name: "Captain Rook", x: 2240, y: 1210, cloak: "#7f9ae0",
    lines: ["Take any skiff with Space. She sails where the water is deep enough.",
            "Ground her on a falling tide and you'll walk home. Mind the moon."] },
  { name: "Turtlemother's acolyte", x: 1000, y: 1460, cloak: "#6fd0b8",
    lines: ["The turtles migrate with your tide. Raise the sea and watch them come.",
            "Herons mark the shallows. Rays mark the deep. Read the water."] },
  { name: "The Gate Warden", x: 1930, y: 1490, cloak: "#e8e3ff",
    lines: ["Nine bells, then this gate. That is the whole of the law here.",
            "When the last bell rings, come to me. Bring dry feet or a boat."] },
  { name: "Pell, pearl-diver", x: 900, y: 700, cloak: "#f0d07f",
    lines: ["Eighteen moon pearls sleep in this kingdom. I have found... some.",
            "Drop the sea and the seabed gives up its pockets."] },
  { name: "Nixie the map-seller", x: 380, y: 1500, cloak: "#9ae07f",
    lines: ["Eight shores, twelve landmarks, one wet kingdom. Chart's in the corner.",
            "Click anywhere and your feet will argue their way there."] },
];

// 18 moon pearls, seeded onto shores and seabed.
export const PEARLS = (() => {
  const out = [];
  let seed = 204;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  while (out.length < 18) {
    const x = 160 + rnd() * (WORLD.w - 320), y = 160 + rnd() * (WORLD.h - 320);
    const h = heightAt(x, y);
    if (h > -0.75 && h < 0.45) out.push({ x: Math.round(x), y: Math.round(y) });
  }
  return out;
})();

// 6 creature species; each migrates with the tide you command.
export const SPECIES = [
  { name: "pinch crabs", kind: "crab", n: 7, home: [820, 900], water: "low", color: "#e06a4b" },
  { name: "glass eels", kind: "eel", n: 8, home: [1050, 760], water: "any", color: "#bfe8d8" },
  { name: "grey herons", kind: "heron", n: 6, home: [560, 1250], water: "shallow", color: "#cfd8e8" },
  { name: "moon turtles", kind: "turtle", n: 6, home: [1150, 1500], water: "high", color: "#5fae8a" },
  { name: "lantern rays", kind: "ray", n: 6, home: [1750, 800], water: "deep", color: "#8ab8f0" },
  { name: "dusk fireflies", kind: "firefly", n: 9, home: [450, 1450], water: "land", color: "#ffe98a" },
];

// 5 sail skiffs: the vehicle of the drowned kingdom.
export const BOATS = [
  { name: "Skiff Patience", x: 560, y: 640 },
  { name: "Skiff Argument", x: 1330, y: 560 },
  { name: "Skiff Low Water", x: 830, y: 1180 },
  { name: "Skiff Regret", x: 1680, y: 1150 },
  { name: "Skiff Moonrise", x: 2050, y: 1330 },
];

// Honest content count, shown on the title screen and in the README.
export const CONTENT = {
  zones: ZONES.length,
  landmarks: LANDMARKS.length,
  bells: BELLS.length,
  people: PEOPLE.length,
  pearls: PEARLS.length,
  species: SPECIES.length,
  boats: BOATS.length,
};
CONTENT.total = Object.values(CONTENT).reduce((a, b) => a + b, 0);
