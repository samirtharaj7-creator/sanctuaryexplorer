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

// The places of slaying: tables in a row on the north side of the altar (Leviticus 1:11; tables for the work are
// named in Ezekiel 40:39-43). [x of each, from the gate inward], the line they stand on, the height of the top.
export const STATIONS = { x: [33, 27, 21, 15, 9], z: -11, top: 1.5 };
// the second of them, beside the altar, is where the stories' offerings are slain: the animal lies on its side
// along the table with its throat at the gate end, where the priest stands upright and takes the blood in the bowl
const OFFERED = { position: [27.22, 0, -10.65], lookAt: [40, 0, -10.65], pose: "offered", on: STATIONS.top };
const TAKES_BLOOD = { position: [29.75, 0, -11.2], lookAt: [20, 0, -11.2], pose: "collectTable" };
const SLAIN_VIEW = { exact: true, camera: [29.9, 5, -19], target: [28.05, 2, -10.6] };

// Views composed for a tall phone, its card over the lower part: each shows the faces and what the hands do.
// `who` is the actor who serves in it, since several stories share the same acts.
const shot = (camera, target, actorStates, more = {}) => ({ exact: true, camera, target, actorStates, ...more });
const at = (position, lookAt, pose) => ({ position, lookAt, pose });
const washes = who => shot([17.4, 5.5, 2.9], [12.1, 2.7, 1.5], { [who]: at([12.1, 0, 2.4], [12, 0, 0], "wash") });
// seen from within as he comes in by the door, the court and the altar's fire behind him
const entersTent = (who, pose = "stand", x = -0.6, more = {}) => shot([-7.4, 3.7, -1.0], [-0.6, 2.5, 0.5], { [who]: at([x, 0, 0.95], [-12, 0, 0.2], pose), ...more });
const tendsLamps = (who, more) => shot([-16.9, 3.9, -2.1], [-10.8, 2.5, 2.75], { [who]: at([-9.3, 0, 2.0], [-11, 0, 3.0], "tend") }, more);
const setsBread = who => shot([-16.3, 4.2, 1.4], [-10.7, 2.1, -2.6], { [who]: at([-9.6, 0, -1.9], [-11, 0, -3.2], "receive") });
const atIncense = (who, pose) => shot([-18.5, 3.8, -4.7], [-17.85, 2.3, 0.2], { [who]: at([-17.0, 0, 0.5], [-18.6, 0, 0], pose) }, { lens: 68 });
// the anointed priest with the blood of his own or the congregation's offering, sprinkled before the veil (Leviticus 4:6, 17)
const bloodBeforeVeil = () => shot([-14.6, 4.5, 4.5], [-17.5, 2.5, 1.0], { highPriest: at([-16.7, 0, 1.6], [-20, 0, 1.6], "sprinkle") }, { lens: 72 });
// the holy flesh eaten in the court of the tent (Leviticus 6:26)
const eatsPortion = who => shot([14.4, 4.3, -13.2], [12.3, 2.2, -6.6], { [who]: at([12, 0, -6.4], [14, 0, -14], "eat") });
const beforeVeil = (who, pose) => shot([-9.6, 4.4, 1.9], [-18.6, 3.2, -0.1], { [who]: at([-16.2, 0, 1.5], [-20, 0, 1.2], pose) });
// with the fire between him and the evening or morning sky
const byFire = (who, pose, more) => shot([32.4, 4.5, -6.5], [26.2, 2.9, -2.7], { [who]: at([26.2, 0, -4.1], [28.4, 0, 0], pose) }, more);
// the same from the tent's side, looking out to the gate
const byFireWest = (who, pose, more) => shot([17.8, 4.5, -6.5], [23.9, 2.9, -2.7], { [who]: at([23.8, 0, -4.1], [21.6, 0, 0], pose) }, more);
const entersGate = (man, beast) => shot([43.6, 3.6, 2.2], [52, 2.1, 1.1], {
  [man]: at([57, 0, 0.6], [49, 0, 0.2], "walk"), [beast]: at([57.5, 0, 2.1], [49, 0, 1.7], "walk"),
  familyA: at([60, 0, -2.6], [49, 0, 0], "reverent"), familyB: at([61, 0, -1.2], [49, 0, 0], "reverent")
});
const crossesCourt = (man, beast) => shot([48.8, 5, 5.5], [39, 2.1, 2.2], {
  [man]: at([40, 0, 1.5], [27, 0, 0.6], "walk"), [beast]: at([40.5, 0, 2.9], [27, 0, 1.9], "walk"), priestActor: at([31.5, 0, -1], [42, 0, 1.6], "reverent")
});
const goesHome = () => shot([59.8, 4, 3.4], [50.6, 2.0, 0.4], {
  sinner: at([44.5, 0, 0.6], [57, 0, 0.6], "walk"), familyA: at([51.6, 0, -1.2], [47, 0, 0.6], "stand"), familyB: at([53.2, 0, 2.3], [47, 0, 0.6], "stand")
});
// he puts the blood on a horn of the altar with his finger (Leviticus 4:34)
const bloodOnHorn = (who, more) => shot([32.6, 4.9, -6.4], [26.7, 2.8, -2.7], { [who]: at([26.9, 0, -3.9], [27.2, 0, -2.3], "anoint"), ...more });
// on the mercy seat and before it (Leviticus 16:14), from above his shoulder, so the bowl, the mercy seat and the drops are all seen
const SPRINKLES = at([-22.2, 0, 0.5], [-25, 0, 0.1], "sprinkle");
const bullBlood = () => shot([-20.3, 6.1, -4.2], [-23.6, 1.75, 0.2], { highPriest: SPRINKLES }, { lens: 82 });
// the same act from the far side of the ark, his face toward us beyond the cherubim
const goatBlood = more => shot([-28.9, 4.9, -3.3], [-23.4, 2.35, 0], { highPriest: SPRINKLES }, { lens: 80, ...more });
const cloudOverArk = () => shot([-29.5, 5.7, 0.15], [-23.2, 2.5, 0.1], { highPriest: at([-21.9, 0, 0.1], [-25, 0, 0], "censer") }, { lens: 80 });
const twoGoats = () => shot([42.6, 4.7, 0.2], [31, 2.0, 0], {
  highPriest: at([30, 0, 0], [40, 0, 0], "receive"), goatA: at([32.6, 0, -1.6], [42, 0, -0.9], "stand"), liveGoat: at([32.6, 0, 1.6], [42, 0, 0.9], "stand")
});
const bringsBull = () => shot([19.9, 4.9, -9], [28.4, 2.1, -6.6], {
  bull: at([30.5, 0, -7.5], [24, 0, -4], "stand"), highPriest: at([29.31, 0, -5.45], [28.72, 0, -6.54], "handsOnHigh")
}, { actors: ["bull"] });
// both hands on the live goat's head, the people behind with their heads bowed (Leviticus 16:21)
const confesses = more => shot([43.9, 4.6, 10.4], [42.1, 1.9, 1.0], {
  familyA: at([42.2, 0, -4.4], [42.4, 0, 2.1], "reverent"), familyB: at([41.5, 0, -2.9], [42.4, 0, 2.1], "reverent"), ...more
});
// the day's work done, he lifts his hands over the people, the altar and the tent behind him in the evening light
const blesses = more => shot([48.3, 4.3, -5.2], [40.4, 2.2, 1.1], {
  highPriest: at([39.5, 0, 1.8], [44.2, 0, -2], "pray"), familyA: at([42.6, 0, 1.6], [39.5, 0, 1.8], "reverent"), familyB: at([40.9, 0, -1.5], [39.5, 0, 1.8], "reverent"), ...more
}, { night: 0.42 });
const goatLedOut = more => shot([68.4, 3.7, 5.0], [59.6, 1.9, 1.2], {
  fitMan: at([56.6, 0, 0.9], [70, 0, 0.5], "walk"), liveGoat: at([54.6, 0, 2.2], [70, 0, 1.8], "walk"),
  familyA: at([46.4, 0, -2.9], [56, 0, 1], "stand"), familyB: at([47.6, 0, -1.5], [56, 0, 1], "stand"), ...more
});

// what each guided scene adds to a step, by path and step number (from 0)
export const STEP_EXTRAS = {
  sinner: {
    0: entersGate("sinner", "lamb"),
    1: crossesCourt("sinner", "lamb"),
    // by the tables on the north side of the altar (Leviticus 1:11): he kneels with his hands on its head
    2: shot([30.6, 4.5, -17.4], [29.3, 1.9, -8], {
      lamb: at([30.05, 0, -8.6], [22.8, 0, -4.3], "stand"),
      sinner: at([29.75, 0, -7.5], [29.22, 0, -8.1], "kneelHands"),
      priestActor: at([27.95, 0, -7.2], [30, 0, -8.8], "reverent")
    }),
    // the worshipper has slain his lamb on the table (Leviticus 4:33); the priest takes the blood at its throat
    3: { ...SLAIN_VIEW, actorStates: { lamb: OFFERED, priestActor: TAKES_BLOOD, sinner: at([27.85, 0, -9.68], [27.95, 0, -11], "slay") } },
    4: bloodOnHorn("priestActor", { sinner: at([24.2, 0, -6.6], [26.8, 0, -3], "reverent") }),
    5: eatsPortion("priestActor"),
    6: washes("priestActor"),
    // seen from within: the priest comes in by the door, and the man stays behind in the court and watches
    7: entersTent("priestActor", "stand", -0.6, { priestActor: at([-0.6, 0, 0.62], [-12, 0, 0.2], "stand"), sinner: at([9.5, 0, 4.7], [0, 0, 1.2], "reverent") }),
    8: bloodBeforeVeil(),
    9: atIncense("priestActor", "censer"),
    10: beforeVeil("priestActor", "reverent"),
    11: goesHome()
  },
  daily: {
    0: shot([32.6, 3.7, 5.2], [38.6, 2.3, 2.6], { priestActor: at([43, 0, 2.8], [25, 0, 2.2], "walk") }, { night: 0.6 }),
    1: { ...SLAIN_VIEW, actorStates: { lamb: OFFERED, priestActor: TAKES_BLOOD } },
    2: washes("priestActor"),
    3: entersTent("priestActor"),
    4: tendsLamps("priestActor"),
    5: setsBread("priestActor"),
    6: atIncense("priestActor", "censer"),
    7: byFire("priestActor", "reverent", { night: 0.55 })
  },
  atonement: {
    0: washes("highPriest"),
    1: bringsBull(),
    2: twoGoats(),
    3: cloudOverArk(),
    4: bullBlood(),
    5: { ...SLAIN_VIEW, actorStates: { goatA: { ...OFFERED, position: [26.9, 0, -10.65] }, highPriest: TAKES_BLOOD } },
    6: goatBlood(),
    // blood on the horns of the altar of incense, then on those of the altar in the court (Leviticus 16:18; Exodus 30:10)
    7: atIncense("highPriest", "anoint"),
    8: bloodOnHorn("highPriest"),
    9: shot([44.4, 4.6, 11], [42.2, 1.9, 1.3], { highPriest: at([40.5, 0, 1.5], [43, 0, 1.9], "receive") }),
    10: confesses(),
    11: goatLedOut(),
    12: byFire("highPriest", "reverent"),
    13: blesses({})
  }
};

// the Chronicles tell the same acts in the worshipper's and the priest's own words, so they are staged the same way
STEP_EXTRAS["commoner-daily"] = {
  // he puts the silver in his neighbour's hands (Leviticus 6:4-5)
  2: shot([128.2, 4, 10.8], [134, 2.2, 4.4], { sinner: at([132.8, 0, 3.4], [135.2, 0, 5.5], "receive"), fitMan: at([135.1, 0, 5.4], [132.8, 0, 3.4], "receive") }, { actors: ["fitMan"] }),
  1: shot([129.4, 4.1, 9.6], [135, 2.1, 4.8], { sinner: at([134, 0, 4.5], [130, 0, 8], "bow") }),
  4: entersGate("sinner", "ram"),
  5: crossesCourt("sinner", "ram"),
  9: {
    ...STEP_EXTRAS.sinner[3],
    actors: ["ram"],
    actorStates: { ram: { ...OFFERED, position: [26.7, 0, -10.65] }, priestActor: TAKES_BLOOD, sinner: STEP_EXTRAS.sinner[3].actorStates.sinner }
  },
  // a trespass offering's blood went round about on the altar's sides, not on its horns (Leviticus 7:2)
  10: shot([32.6, 4.9, -6.4], [26.7, 2.6, -2.9], { priestActor: at([26.6, 0, -4.1], [26, 0, 0], "carryBasin"), sinner: at([24.2, 0, -6.6], [26.8, 0, -3], "reverent") }),
  11: goesHome()
};
STEP_EXTRAS["commoner-atonement"] = {
  4: washes("highPriest"),
  5: twoGoats(),
  // early, with the whole family before the tent
  1: shot([126.4, 4.3, 10.4], [134.6, 2.1, 4.9], { familyB: at([133.6, 0, 6.6], [130, 0, 8], "reverent") }, { night: 0.6 }),
  2: shot([128.4, 4, 9.2], [133.8, 2.2, 4.6], { sinner: at([134, 0, 4.5], [126, 0, 8.4], "reverent") }),
  9: confesses({ sinner: at([40.7, 0, -4.6], [42.4, 0, 2.1], "reverent") }),
  6: STEP_EXTRAS.atonement[5],
  8: STEP_EXTRAS.atonement[8],
  10: goatLedOut({ sinner: at([44.9, 0, -1.9], [56, 0, 1], "stand") }),
  11: blesses({ sinner: at([43.9, 0, 0.1], [39.5, 0, 1.8], "reverent") })
};
STEP_EXTRAS["priest-daily"] = {
  0: shot([32.6, 3.7, 5.2], [38.6, 2.3, 2.6], { priestActor: at([43, 0, 2.8], [25, 0, 2.2], "walk") }, { night: 0.6 }),
  // the ashes are laid beside the altar on its east side (Leviticus 1:16)
  1: shot([34.4, 4.4, -5.6], [29.2, 2.6, 0.4], { priestActor: at([29.2, 0, 0.8], [25, 0, 0.4], "receive") }, { night: 0.6 }),
  2: byFireWest("priestActor", "receive", { night: 0.35 }),
  4: washes("priestActor"),
  5: tendsLamps("priestActor"),
  6: atIncense("priestActor", "censer"),
  7: shot([38.2, 4.8, 12.2], [39.4, 2.0, 1.2], { priestActor: at([37.7, 0, 0.6], [42, 0, 1.4], "receive"), sinner: at([40.3, 0, 0.8], [36, 0, 0.6], "reverent"), goatA: at([40.6, 0, 2.4], [36, 0, 1.7], "stand") }),
  9: STEP_EXTRAS.sinner[4],
  10: eatsPortion("priestActor"),
  11: tendsLamps("priestActor")
};
STEP_EXTRAS["priest-atonement"] = {
  0: entersTent("highPriest", "reverent", 1.6),
  1: washes("highPriest"),
  2: twoGoats(),
  3: bringsBull(),
  4: atIncense("highPriest", "censer"),
  5: cloudOverArk(),
  6: bullBlood(),
  7: goatBlood({ without: ["goatA", "liveGoat"] }),
  8: STEP_EXTRAS.atonement[8],
  9: confesses(),
  10: goatLedOut(),
  11: STEP_EXTRAS.atonement[13]
};

// each article by itself shows its meaning without people; these are shown in use
STEP_EXTRAS.christ = {
  0: { ...entersGate("sinner", "lamb"), actors: ["sinner", "lamb", "familyA", "familyB"] },
  2: { ...washes("priestActor"), actors: ["priestActor"] },
  6: shot([-10.2, 4.4, 0.9], [-19.8, 4.6, 0], {}),
  7: shot([-20.2, 5.1, 0], [-25, 2.2, 0], {}, { lens: 80 })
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
