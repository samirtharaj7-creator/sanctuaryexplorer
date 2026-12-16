// Staging for the 3D sanctuary: the walk-through tour, camera views for each article,
// and how the guided scenes in scene-paths.js are placed in the new model.
// The scene texts themselves stay in scene-paths.js, unchanged.

// The scene paths were written for the earlier model, whose tent ran from x -45 to -15.
// These points carry each old x position to the same place in the new model.
const X_POINTS = [
  [50, 50],
  [25, 25], // altar
  [5, 12], // laver
  [-15, 0.3], // door of the tent
  [-24, -11], // lampstand and table
  [-33.8, -18.5], // altar of incense
  [-35, -19.8], // inner veil
  [-40, -25], // ark
  [-45, -30] // west wall
];

export function mapX(x) {
  if (x >= X_POINTS[0][0]) return x - X_POINTS[0][0] + X_POINTS[0][1];
  for (let i = 1; i < X_POINTS.length; i++) {
    const [a0, b0] = X_POINTS[i - 1];
    const [a1, b1] = X_POINTS[i];
    if (x >= a1) return b0 + ((x - a0) / (a1 - a0)) * (b1 - b0);
  }
  const [a, b] = X_POINTS[X_POINTS.length - 1];
  return x - a + b;
}
export const mapPoint = p => (p ? [mapX(p[0]), p[1], p[2]] : p);

// views inside the tent, where the old cutaway cameras would now sit outside the gold walls
export const INTERIOR_VIEWS = {
  lampstand: { camera: [-4.6, 4.3, -2.5], target: [-11, 2.4, 3.0] },
  shewbread: { camera: [-4.6, 4.3, 2.5], target: [-11, 1.8, -3.0] },
  incense: { camera: [-9.8, 4.3, 2.7], target: [-18.4, 2.3, 0] },
  innerVeil: { camera: [-10.5, 4.6, 2.4], target: [-19.8, 3.8, 0] },
  // from just inside the veil, so the two cherubim are seen side on, facing each other over the mercy seat
  ark: { camera: [-20.6, 4.0, 2.1], target: [-25, 2.3, -0.2] },
  // when the high priest stands at the ark, look across him from the north-east corner
  arkScene: { camera: [-20.4, 5.0, -4.0], target: [-24.6, 2.0, 0.7] },
  entranceVeil: { camera: [-9.5, 4.4, -2.6], target: [0.3, 4.2, 0] }
};

// camera views for each clickable article (used by clicks and the study paths)
export const ARTICLE_VIEWS = {
  gate: { camera: [74, 5.2, 15], target: [49, 3.2, -1] },
  posts: { camera: [36, 7.5, -10], target: [18, 3.2, -25] },
  altar: { camera: [38, 5.4, -10.5], target: [25, 2.2, 0] },
  laver: { camera: [20, 4.3, 7.8], target: [12, 2.3, 0] },
  priest: { camera: [17.5, 4.2, 6.8], target: [10.2, 2.6, 1.9] },
  entranceVeil: { camera: [16, 5.4, 7.5], target: [0.4, 4.6, 0] },
  coverings: { camera: [18, 6.2, 17], target: [-9, 5, 0] },
  lampstand: INTERIOR_VIEWS.lampstand,
  shewbread: INTERIOR_VIEWS.shewbread,
  incense: INTERIOR_VIEWS.incense,
  innerVeil: INTERIOR_VIEWS.innerVeil,
  ark: INTERIOR_VIEWS.ark
};

// what each guided scene adds to a step, by path and step number (from 0)
export const STEP_EXTRAS = {
  sinner: {
    2: {
      camera: [31.5, 4.4, -15],
      target: [29.8, 1.6, -5.2],
      // on the north side of the altar (Leviticus 1:11), close enough for his hand to rest on its head
      actorStates: { lamb: { position: [30.25, 0, -5.5], lookAt: [23, 0, -1.2], pose: "stand" } }
    }
  },
  daily: {
    4: { camera: [-15.6, 4.3, -2.0], target: [-10.2, 2.5, 2.6] },
    5: { camera: [-15.6, 4.3, 2.0], target: [-10.2, 1.9, -2.6] }
  },
  atonement: {
    1: {
      camera: [31, 6.4, -16.5],
      target: [24, 2.2, -3],
      actors: ["bull"],
      actorStates: { bull: { position: [30.5, 0, -7.5], lookAt: [24, 0, -4], pose: "stand" } }
    },
    3: { poses: { highPriest: "censer" } },
    12: { outfit: { highPriest: "glory" } },
    13: { outfit: { highPriest: "glory" } }
  }
};

// the walk-through tour that opens the 3D view
export const TOUR_STOPS = [
  {
    short: "The Camp",
    name: "The Camp of Israel",
    ref: "Exodus 25:8 · Numbers 2",
    pos: [168, 58, 128],
    look: [-80, 6, -14],
    orbit: true,
    body: "“And let them make me a sanctuary; that I may dwell among them.” The twelve tribes camped in four companies around the tabernacle, with the Levites closest in. God’s dwelling stood at the centre of His people.",
    stats: [["Court", "100 × 50 cubits"], ["Tribes", "12, in 4 camps"], ["Faces", "East"]]
  },
  {
    short: "The Gate",
    name: "The Gate of the Court",
    ref: "Exodus 27:9–19",
    article: "gate",
    pos: [76, 4.4, 16],
    look: [48, 3.3, -1],
    pin: [50.4, 6.6, 0],
    body: "One way in: a hanging twenty cubits wide of blue, purple, scarlet and fine twined linen. Every worshipper came through the same gate. Jesus said, “I am the door” (John 10:9).",
    stats: [["Width", "20 cubits"], ["Height", "5 cubits"], ["Side", "East"]]
  },
  {
    short: "The Altar",
    name: "The Altar of Burnt Offering",
    ref: "Exodus 27:1–8",
    article: "altar",
    pos: [38, 5.4, -10.5],
    look: [25, 2.2, 0],
    pin: [25, 5.6, 0],
    body: "Acacia wood overlaid with bronze (KJV brass), with a horn at each corner. Its fire was never to go out (Leviticus 6:13). Here an innocent victim died in the sinner’s place, pointing to “the Lamb of God, which taketh away the sin of the world” (John 1:29).",
    stats: [["Size", "5 × 5 × 3 cubits"], ["Metal", "Bronze"], ["Place", "The court"]]
  },
  {
    short: "The Laver",
    name: "The Laver",
    ref: "Exodus 30:17–21; 38:8",
    article: "laver",
    pos: [20, 4.3, 7.8],
    look: [12, 2.3, 0],
    pin: [12, 4.4, 0],
    body: "A basin of bronze, made from the mirrors of the women who served at the door. The priests washed their hands and feet here before they ministered, a picture of the cleansing God gives (Titus 3:5).",
    stats: [["Metal", "Bronze"], ["Use", "Washing"], ["Place", "Before the door"]]
  },
  {
    short: "The Tent",
    name: "The Tabernacle",
    ref: "Exodus 26; Hebrews 8:5",
    article: "coverings",
    pos: [18, 6.2, 17],
    look: [-9, 5, 0],
    pin: [0.6, 12, 0],
    body: "Forty-eight boards of acacia overlaid with gold, under four coverings: fine linen with cherubim, goats’ hair, rams’ skins dyed red, and an outer covering of fine leather (KJV badgers’ skins). Moses built it after the pattern shown him in the mount.",
    stats: [["Size", "30 × 10 × 10 cubits"], ["Rooms", "2"], ["Coverings", "4"]]
  },
  {
    short: "The Lampstand",
    name: "The Golden Candlestick",
    ref: "Exodus 25:31–40",
    article: "lampstand",
    pos: [-5.4, 3.9, -2.6],
    look: [-11, 2.6, 3.2],
    pin: [-11, 3.9, 3.2],
    body: "Beaten from a talent of pure gold, its seven lamps burned with pure olive oil, tended evening and morning (Leviticus 24:2–4). It was the only light in the Holy Place. Christ is “the light of the world” (John 8:12).",
    stats: [["Gold", "1 talent"], ["Lamps", "7"], ["Side", "South"]]
  },
  {
    short: "The Table",
    name: "The Table of Shewbread",
    ref: "Exodus 25:23–30; Leviticus 24:5–9",
    article: "shewbread",
    pos: [-5.4, 3.9, 2.7],
    look: [-11, 1.6, -3.2],
    pin: [-11, 2.7, -3.2],
    body: "Twelve loaves in two stacks of six, one for each tribe, renewed every Sabbath and set “before the LORD continually.” Jesus said, “I am the bread of life” (John 6:35).",
    stats: [["Size", "2 × 1 × 1½ cubits"], ["Loaves", "12"], ["Side", "North"]]
  },
  {
    short: "Incense",
    name: "The Altar of Incense",
    ref: "Exodus 30:1–10",
    article: "incense",
    pos: [-9.6, 4, 1.7],
    look: [-18.5, 2.1, 0],
    pin: [-18.5, 3.1, 0],
    body: "Set before the veil, it burned sweet incense every morning and evening. Its smoke rose with the prayers of the people, a picture of Christ’s merits offered with the prayers of the saints (Revelation 8:3–4).",
    stats: [["Size", "1 × 1 × 2 cubits"], ["Overlay", "Gold"], ["Place", "Before the veil"]]
  },
  {
    short: "The Ark",
    name: "The Ark of the Covenant",
    ref: "Exodus 25:10–22; Hebrews 9:3–5",
    article: "ark",
    pos: [-20.95, 3.9, 4.0],
    look: [-25, 2.45, -0.2],
    pin: [-25, 3.3, 0],
    body: "Inside lay the Ten Commandments; above it, the mercy seat between two cherubim of gold, where God met with His people. Once a year, on the Day of Atonement, the high priest entered with blood (Leviticus 16). Christ now ministers for us in the heavenly sanctuary (Hebrews 8:1–2).",
    stats: [["Size", "2½ × 1½ × 1½ cubits"], ["Inside", "The law"], ["Room", "10 × 10 × 10"]]
  }
];
