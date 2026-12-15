// The Chronicles stories played as 3D guided scenes (a step's `night` sets the light: 0 day, 0.5 sunset, 1 night): one step for each scene of a story, with the
// story's own words on the card. Positions use the same old-model coordinates as scene-paths.js
// (the scene maps them into the new model); a step's `extras` are given in new-model coordinates.
import { documentChronicleStories } from "./chronicles.js";

// an Israelite family's place on the road through the tribal camp, east of the court
const HOME = [134, 0, 4.5];
const HOME_VIEW = { camera: [145, 4.6, 12], target: [132, 1.6, 3.5] };
const FAMILY = {
  familyA: { position: [136.4, 0, 6], lookAt: [134, 0, 4.5], pose: "stand" },
  familyB: { position: [136.8, 0, 3.4], lookAt: [134, 0, 4.5], pose: "stand" }
};
// the whole camp below the cloud, seen from above the tents
const CAMP_VIEW = { camera: [182, 44, 70], target: [10, 6, 0] };
// worshippers waiting outside the gate while the high priest serves within
const AT_GATE = {
  sinner: { position: [57.5, 0, 3.6], lookAt: [30, 0, 0], pose: "reverent" },
  familyA: { position: [58.5, 0, -3.4], lookAt: [30, 0, 0], pose: "reverent" },
  familyB: { position: [60, 0, -1.6], lookAt: [30, 0, 0], pose: "reverent" }
};
// the slaughter place on the north side of the altar (Leviticus 1:11; 4:24, 29, 33), where the
// worshipper's hand rests on the offering
const SLAUGHTER = { camera: [34.5, 5, -15.7], target: [29.4, 1.4, -5.4] };
// beside the goat's lowered head, so the laid-on hand rests on it (worked out from the hands-on pose's reach)
const AT_SLAUGHTER = { position: [29.52, 0, -3.89], lookAt: [29, 0, -4.76] };
const GOAT_DOWN = { position: [30.25, 0, -5.5], lookAt: [23, 0, -1.2], pose: "bow" };
// inside the Holy Place (new-model coordinates)
const LAMPSTAND = { camera: [-15.6, 4.3, -2.0], target: [-10.2, 2.5, 2.6] };

const STAGING = {
  "commoner-daily": [
    // The cloud above us
    { ...CAMP_VIEW, focusId: "gate", hold: 9000, actors: ["sinner", "familyA", "familyB"], actorStates: { sinner: { position: HOME, lookAt: [0, 0, 0], pose: "reverent" }, ...FAMILY } },
    // The swallowed testimony
    { ...HOME_VIEW, actors: ["sinner", "familyA", "familyB"], actorStates: { sinner: { position: HOME, lookAt: [140, 0, 4], pose: "bow" }, ...FAMILY } },
    // The law names me
    { camera: [123.5, 4.6, 9.5], target: [134, 2.2, 4.5], actors: ["sinner"], actorStates: { sinner: { position: HOME, lookAt: [0, 0, 0], pose: "pray" } } },
    // The goat from my flock
    { ...HOME_VIEW, actors: ["sinner", "ram"], actorStates: { sinner: { position: [133, 0, 4], lookAt: [131, 0, 5.2], pose: "receive" }, ram: { position: [131, 0, 5.2], lookAt: [133, 0, 4], pose: "stand" } } },
    // The walk inward
    { camera: [68, 8, 13], target: [49, 2.2, 0], focusId: "gate", hold: 11000, actors: ["sinner", "ram", "familyA", "familyB"], actorStates: { sinner: { position: [57, 0, 1.8], lookAt: [49, 0, 0], pose: "walk" }, ram: { position: [54.5, 0, 2.2], lookAt: [49, 0, 0], pose: "walk" }, familyA: { position: [62, 0, -4.4], lookAt: [55, 0, 1], pose: "reverent" }, familyB: { position: [63.4, 0, -2.6], lookAt: [55, 0, 1], pose: "reverent" } } },
    // The court
    { camera: [55, 6.2, 9], target: [32, 2, 0], focusId: "altar", actors: ["sinner", "ram", "priestActor"], actorStates: { sinner: { position: [42, 0, 1.6], lookAt: [27, 0, 0], pose: "walk" }, ram: { position: [40.4, 0, 2.2], lookAt: [27, 0, 0], pose: "walk" }, priestActor: { position: [20.4, 0, -4.1], lookAt: [25, 0, 0], pose: "carryBasin" } } },
    // The place of slaughter
    { ...SLAUGHTER, focusId: "altar", actors: ["sinner", "ram", "priestActor"], actorStates: { sinner: { ...AT_SLAUGHTER, pose: "stand" }, ram: { ...GOAT_DOWN, pose: "stand" }, priestActor: { position: [27.6, 0, -6.6], lookAt: [30.25, 0, -5.5], pose: "lead" } } },
    // My hand upon her head
    { ...SLAUGHTER, focusId: "altar", hold: 11000, actors: ["sinner", "ram", "priestActor"], actorStates: { sinner: { ...AT_SLAUGHTER, pose: "handsOn" }, ram: GOAT_DOWN, priestActor: { position: [27.6, 0, -6.6], lookAt: [30.25, 0, -5.5], pose: "reverent" } } },
    // The confession
    { camera: [27.5, 5.4, -16.7], target: [31, 2, -5.7], focusId: "altar", hold: 11600, actors: ["sinner", "ram", "priestActor"], actorStates: { sinner: { ...AT_SLAUGHTER, pose: "handsOn" }, ram: GOAT_DOWN, priestActor: { position: [27.6, 0, -6.6], lookAt: [30.25, 0, -5.5], pose: "reverent" } } },
    // The stroke
    { camera: [35, 6.8, -11.6], target: [27.5, 1.5, -4.5], focusId: "altar", actors: ["sinner", "priestActor"], actorStates: { sinner: { position: [31.8, 0, -6], lookAt: [30, 0, -5.2], pose: "bow" }, priestActor: { position: [28.4, 0, -6.4], lookAt: [31.8, 0, -6], pose: "carryBasin" } } },
    // The priest's work
    { camera: [34, 7.2, -8.8], target: [25, 2.4, 0], focusId: "altar", hold: 11000, actors: ["sinner", "priestActor"], actorStates: { sinner: { position: [35, 0, 4.9], lookAt: [25, 0, 0], pose: "reverent" }, priestActor: { position: [20.4, 0, -4.1], lookAt: [25, 0, 0], pose: "carryBasin" } } },
    // The word that held me
    { camera: [36, 5.2, 10], target: [50, 1.6, -0.5], focusId: "gate", hold: 12000, actors: ["sinner", "familyA", "familyB", "priestActor"], actorStates: { sinner: { position: [44.5, 0, 1.5], lookAt: [57, 0, 0], pose: "walk" }, familyA: { position: [52.6, 0, -3.8], lookAt: [44, 0, 1], pose: "stand" }, familyB: { position: [54.2, 0, -2.4], lookAt: [44, 0, 1], pose: "stand" }, priestActor: { position: [28, 0, 3.4], lookAt: [44, 0, 1], pose: "reverent" } } }
  ],

  "commoner-atonement": [
    // The evening begins
    { night: 0.55, ...CAMP_VIEW, focusId: "gate", hold: 9000, actors: ["sinner", "familyA", "familyB"], actorStates: { sinner: { position: HOME, lookAt: [0, 0, 0], pose: "stand" }, ...FAMILY } },
    // A quieter camp
    { night: 0.72, ...HOME_VIEW, actors: ["sinner", "familyA", "familyB"], actorStates: { sinner: { position: HOME, lookAt: [0, 0, 0], pose: "reverent" }, familyA: { ...FAMILY.familyA, pose: "reverent" }, familyB: { ...FAMILY.familyB, pose: "bow" } } },
    // Old sins remembered
    { camera: [123.5, 4.6, 9.5], target: [134, 2.2, 4.5], actors: ["sinner"], actorStates: { sinner: { position: HOME, lookAt: [0, 0, 0], pose: "pray" } } },
    // Soul laid low
    { camera: [124, 5, 11], target: [135, 2, 4.8], actors: ["sinner", "familyA", "familyB"], actorStates: { sinner: { position: HOME, lookAt: [0, 0, 0], pose: "bow" }, familyA: { ...FAMILY.familyA, pose: "bow" }, familyB: { ...FAMILY.familyB, pose: "reverent" } } },
    // What we knew: the high priest washes
    { camera: [16, 6.4, 8.4], target: [5, 1.8, 0], focusId: "laver", hold: 11000, actors: ["highPriest", "goatA", "liveGoat", "bull"], actorStates: { highPriest: { position: [6.2, 0, 1.25], lookAt: [5, 0, 0], pose: "wash" }, goatA: { position: [34, 0, -4.1], lookAt: [25, 0, 0], pose: "stand" }, liveGoat: { position: [36, 0, 4.2], lookAt: [25, 0, 0], pose: "stand" }, bull: { position: [31, 0, -9], lookAt: [24, 0, -4], pose: "stand" } } },
    // The lots
    { camera: [44, 6.4, 10.4], target: [33, 1.5, 0], focusId: "gate", hold: 11000, actors: ["highPriest", "goatA", "liveGoat", "sinner", "familyA", "familyB"], actorStates: { highPriest: { position: [30.5, 0, 0], lookAt: [35, 0, 0], pose: "receive" }, goatA: { position: [34, 0, -4], lookAt: [30, 0, 0], pose: "stand" }, liveGoat: { position: [34, 0, 4], lookAt: [30, 0, 0], pose: "stand" }, ...AT_GATE } },
    // The Lord's goat
    { camera: [34, 6.8, -8.6], target: [25, 2.4, 0], focusId: "altar", hold: 11000, actors: ["highPriest", "goatA", "liveGoat"], actorStates: { highPriest: { position: [20.6, 0, -3.9], lookAt: [25, 0, 0], pose: "carryBasin" }, goatA: { position: [31.2, 0, -4.2], lookAt: [25, 0, 0], pose: "stand" }, liveGoat: { position: [38, 0, 4.2], lookAt: [30, 0, 0], pose: "stand" } } },
    // Behind the veil: the tent from the gate, the people waiting
    { camera: [65, 3.4, 7.5], target: [30, 3.2, 0], focusId: "entranceVeil", hold: 11000, actors: ["sinner", "familyA", "familyB", "liveGoat"], actorStates: { ...AT_GATE, liveGoat: { position: [38, 0, 4.2], lookAt: [30, 0, 0], pose: "stand" } } },
    // The burden confronted: the altar is cleansed
    { camera: [34, 7.4, -8.4], target: [25, 2.4, 0], focusId: "altar", hold: 11000, actors: ["highPriest", "liveGoat"], actorStates: { highPriest: { position: [20.6, 0, 3.9], lookAt: [25, 0, 0], pose: "carryBasin" }, liveGoat: { position: [38, 0, 3], lookAt: [50, 0, 0], pose: "stand" } } },
    // Our sins confessed
    { camera: [46, 6.4, 13.5], target: [45, 1.8, 1], focusId: "gate", hold: 12000, actors: ["highPriest", "liveGoat", "fitMan", "sinner", "familyA", "familyB"], actorStates: { highPriest: { position: [40.91, 0, 1.14], lookAt: [40.95, 0, 2.15], pose: "handsOn" }, liveGoat: { position: [42.4, 0, 2.1], lookAt: [39.6, 0, 2.2], pose: "bow" }, fitMan: { position: [45.6, 0, 1.4], lookAt: [42.4, 0, 2.1], pose: "reverent" }, sinner: { position: [46, 0, -4.6], lookAt: [42.4, 0, 2.1], pose: "bow" }, familyA: { position: [47.4, 0, -3.4], lookAt: [42.4, 0, 2.1], pose: "reverent" }, familyB: { position: [48.6, 0, -2], lookAt: [42.4, 0, 2.1], pose: "reverent" } } },
    // Carried away
    { camera: [50, 6.2, 11.5], target: [62, 1.8, 0.5], focusId: "gate", hold: 11000, actors: ["highPriest", "liveGoat", "fitMan", "sinner", "familyA", "familyB"], actorStates: { highPriest: { position: [39, 0, 1.8], lookAt: [54, 0, 1.5], pose: "reverent" }, fitMan: { position: [56, 0, 1.3], lookAt: [70, 0, 0], pose: "walk" }, liveGoat: { position: [58.2, 0, 1.6], lookAt: [70, 0, 0], pose: "walk" }, sinner: { position: [46, 0, -4.6], lookAt: [56, 0, 1], pose: "stand" }, familyA: { position: [47.4, 0, -3.4], lookAt: [56, 0, 1], pose: "stand" }, familyB: { position: [48.6, 0, -2], lookAt: [56, 0, 1], pose: "stand" } } },
    // Relief like cool water
    { camera: [58, 7.4, 12.5], target: [42, 2.2, 0], focusId: "gate", hold: 12000, actors: ["highPriest", "sinner", "familyA", "familyB"], actorStates: { highPriest: { position: [39, 0, 1.8], lookAt: [46, 0, -2], pose: "reverent" }, sinner: { position: [45.4, 0, -1.6], lookAt: [39, 0, 1.8], pose: "stand" }, familyA: { position: [46.5, 0, -4], lookAt: [39, 0, 1.8], pose: "stand" }, familyB: { position: [48, 0, -2.5], lookAt: [39, 0, 1.8], pose: "stand" } } }
  ],

  "priest-daily": [
    // Gift and burden: before dawn (inside the gate, aimed at the priest so phones show him above the card)
    { night: 0.82, camera: [48, 4.6, 7.4], target: [40.5, 3.4, 2.2], focusId: "altar", actors: ["priestActor"], actorStates: { priestActor: { position: [43, 0, 2.8], lookAt: [25, 0, 0], pose: "walk" } } },
    // The night's offering: the ashes, carried to the place of the ashes on the east side (Leviticus 1:16),
    // the side that faces the camera, so the altar does not hide him
    { night: 0.6, camera: [36, 6.4, 8.8], target: [27, 2.2, 0.6], focusId: "altar", actors: ["priestActor"], actorStates: { priestActor: { position: [29.5, 0, 1.9], lookAt: [25, 0, 0], pose: "carryBasin" } } },
    // Fresh wood on the fire (beside the altar's west corner, clear of the ramp)
    { night: 0.35, camera: [28.2, 7.4, 11.4], target: [23.8, 2.4, 0.8], focusId: "altar", actors: ["priestActor"], actorStates: { priestActor: { position: [19.3, 0, 2.4], lookAt: [25, 0, 0], pose: "receive" } } },
    // The morning lamb
    { camera: [25, 5.8, -16.7], target: [26.6, 2, -5.6], focusId: "altar", actors: ["priestActor", "lamb"], actorStates: { priestActor: { position: [25.89, 0, -4.37], lookAt: [25.22, 0, -4.79], pose: "handsOnLow" }, lamb: { position: [25.6, 0, -5.4], lookAt: [23, 0, -1.2], pose: "stand" } } },
    // Cold water at the basin
    { camera: [14, 6.6, 8.6], target: [5, 1.8, 0], focusId: "laver", actors: ["priestActor"], actorStates: { priestActor: { position: [6.2, 0, 1.25], lookAt: [5, 0, 0], pose: "wash" } } },
    // Inside the Holy Place: the lamps
    { camera: [-18.8, 5.4, 8.4], target: [-24, 2.2, 3.15], focusId: "lampstand", hold: 11000, extras: LAMPSTAND, actors: ["priestActor"], actorStates: { priestActor: { position: [-22.1, 0, 1.9], lookAt: [-24, 0, 3.2], pose: "tend" } } },
    // Incense
    { camera: [-26.8, 5.8, 7.2], target: [-33.8, 2.6, 0], focusId: "incense", hold: 11000, actors: ["priestActor"], actorStates: { priestActor: { position: [-32.1, 0, 1.4], lookAt: [-33.8, 0, 0], pose: "censer" } } },
    // Tears before blood: worshippers arrive
    { camera: [50, 6, 10], target: [38, 1.6, 1], focusId: "gate", actors: ["priestActor", "sinner", "goatA", "familyA", "familyB"], actorStates: { priestActor: { position: [36, 0, 0.4], lookAt: [42, 0, 1.4], pose: "receive" }, sinner: { position: [42, 0, 1.4], lookAt: [36, 0, 0.4], pose: "walk" }, goatA: { position: [43.6, 0, 2.6], lookAt: [36, 0, 0.4], pose: "walk" }, familyA: { position: [46, 0, -4], lookAt: [36, 0, 0], pose: "reverent" }, familyB: { position: [47.4, 0, -2.6], lookAt: [36, 0, 0], pose: "stand" } } },
    // A man with a she-goat
    { ...SLAUGHTER, focusId: "altar", hold: 11000, actors: ["priestActor", "sinner", "goatA"], actorStates: { sinner: { ...AT_SLAUGHTER, pose: "handsOn" }, goatA: GOAT_DOWN, priestActor: { position: [27.6, 0, -6.6], lookAt: [30.25, 0, -5.5], pose: "reverent" } } },
    // Blood and fat
    { camera: [29, 6.5, 12.5], target: [23.6, 2, 2.2], focusId: "altar", actors: ["priestActor", "sinner"], actorStates: { priestActor: { position: [21, 0, 3.9], lookAt: [25, 0, 0], pose: "carryBasin" }, sinner: { position: [35, 0, 4.9], lookAt: [25, 0, 0], pose: "reverent" } } },
    // Eating the holy flesh within the court
    { camera: [22, 4.8, -14], target: [12, 1.6, -6], focusId: "laver", actors: ["priestActor"], actorStates: { priestActor: { position: [12, 0, -6.4], lookAt: [12, 0, 0], pose: "receive" } } },
    // Twilight again
    { night: 0.6, camera: [-18.8, 5.4, 8.4], target: [-24, 2.2, 3.15], focusId: "lampstand", hold: 11000, extras: LAMPSTAND, actors: ["priestActor"], actorStates: { priestActor: { position: [-22.1, 0, 1.9], lookAt: [-24, 0, 3.2], pose: "tend" } } }
  ],

  "priest-atonement": [
    // Memory of fire: before the door of the tent
    { camera: [-7, 6.6, 10.2], target: [-15, 2.8, 0], focusId: "entranceVeil", hold: 10000, actors: ["highPriest"], actorStates: { highPriest: { position: [-12.3, 0, 1.4], lookAt: [-15, 0, 0], pose: "reverent" } } },
    // Linen and water
    { camera: [16, 6.4, 8.4], target: [5, 1.8, 0], focusId: "laver", actors: ["highPriest"], actorStates: { highPriest: { position: [6.2, 0, 1.25], lookAt: [5, 0, 0], pose: "wash" } } },
    // Animals and lots
    { camera: [41, 6.2, 9.2], target: [31, 1.5, -1], focusId: "gate", hold: 11000, actors: ["highPriest", "goatA", "liveGoat", "bull"], actorStates: { highPriest: { position: [30.5, 0, 0], lookAt: [35, 0, 0], pose: "receive" }, goatA: { position: [34, 0, -4], lookAt: [30, 0, 0], pose: "stand" }, liveGoat: { position: [34, 0, 4], lookAt: [30, 0, 0], pose: "stand" }, bull: { position: [30.5, 0, -7.5], lookAt: [24, 0, -4], pose: "stand" } } },
    // First for my own house: the bull
    { camera: [31, 6.4, -16.5], target: [24, 2.2, -3], focusId: "altar", extras: { camera: [31, 6.4, -16.5], target: [24, 2.2, -3] }, actors: ["highPriest", "bull"], actorStates: { highPriest: { position: [29.31, 0, -5.45], lookAt: [28.72, 0, -6.54], pose: "handsOnHigh" }, bull: { position: [30.5, 0, -7.5], lookAt: [24, 0, -4], pose: "bow" } } },
    // Coals and incense: at the inner veil
    { camera: [-28.2, 5.8, 6.8], target: [-34.4, 2.5, 0], focusId: "innerVeil", hold: 10400, actors: ["highPriest"], actorStates: { highPriest: { position: [-32.4, 0, 1.2], lookAt: [-34.4, 0, 0], pose: "censer" } } },
    // The covered mercy seat
    { camera: [-32.5, 5.8, 6.6], target: [-39.2, 2.3, 0], focusId: "ark", hold: 10400, actors: ["highPriest"], actorStates: { highPriest: { position: [-37.2, 0, 1.15], lookAt: [-40, 0, 0], pose: "censer" } } },
    // Blood for the priesthood
    { camera: [-34, 5.7, 5.7], target: [-40, 2.1, 0], focusId: "ark", hold: 10400, actors: ["highPriest"], actorStates: { highPriest: { position: [-38.1, 0, 1.1], lookAt: [-40, 0, 0], pose: "carryBasin" } } },
    // Blood for the people: the Lord's goat, then within
    { camera: [34, 6.8, -8.6], target: [25, 2.4, 0], focusId: "altar", hold: 10400, actors: ["highPriest", "goatA", "liveGoat"], actorStates: { highPriest: { position: [20.6, 0, -3.9], lookAt: [25, 0, 0], pose: "carryBasin" }, goatA: { position: [31.2, 0, -4.2], lookAt: [25, 0, 0], pose: "stand" }, liveGoat: { position: [38, 0, 4.2], lookAt: [30, 0, 0], pose: "stand" } } },
    // From inner shrine to altar
    { camera: [34, 7.4, -8.4], target: [25, 2.4, 0], focusId: "altar", hold: 10400, actors: ["highPriest", "liveGoat"], actorStates: { highPriest: { position: [20.6, 0, 3.9], lookAt: [25, 0, 0], pose: "carryBasin" }, liveGoat: { position: [38, 0, 3], lookAt: [50, 0, 0], pose: "stand" } } },
    // Both hands on the live goat
    { camera: [46, 6.4, 13.5], target: [45, 1.8, 1], focusId: "gate", hold: 12000, actors: ["highPriest", "liveGoat", "fitMan", "familyA", "familyB"], actorStates: { highPriest: { position: [40.91, 0, 1.14], lookAt: [40.95, 0, 2.15], pose: "handsOn" }, liveGoat: { position: [42.4, 0, 2.1], lookAt: [39.6, 0, 2.2], pose: "bow" }, fitMan: { position: [45.6, 0, 1.4], lookAt: [42.4, 0, 2.1], pose: "reverent" }, familyA: { position: [47, 0, -4], lookAt: [42.4, 0, 2.1], pose: "reverent" }, familyB: { position: [48.5, 0, -2.5], lookAt: [42.4, 0, 2.1], pose: "reverent" } } },
    // Sent away and finished
    { camera: [50, 6.2, 11.5], target: [62, 1.8, 0.5], focusId: "gate", hold: 11600, actors: ["highPriest", "liveGoat", "fitMan", "familyA", "familyB"], actorStates: { highPriest: { position: [39, 0, 1.8], lookAt: [54, 0, 1.5], pose: "reverent" }, fitMan: { position: [54, 0, 1.3], lookAt: [70, 0, 0], pose: "walk" }, liveGoat: { position: [56.2, 0, 1.6], lookAt: [70, 0, 0], pose: "walk" }, familyA: { position: [46.5, 0, -4], lookAt: [54, 0, 1], pose: "stand" }, familyB: { position: [48, 0, -2.5], lookAt: [54, 0, 1], pose: "stand" } } },
    // When evening falls
    { night: 0.55, camera: [58, 7.4, 12.5], target: [42, 2.2, 0], focusId: "gate", hold: 12000, actors: ["highPriest", "familyA", "familyB"], actorStates: { highPriest: { position: [39, 0, 1.8], lookAt: [46, 0, -2], pose: "reverent" }, familyA: { position: [46.5, 0, -4], lookAt: [39, 0, 1.8], pose: "stand" }, familyB: { position: [48, 0, -2.5], lookAt: [39, 0, 1.8], pose: "stand" } } }
  ]
};

export const CHRONICLE_PATHS = Object.fromEntries(
  documentChronicleStories
    .filter(story => STAGING[story.id])
    .map(story => [
      story.id,
      {
        label: story.title,
        transition: 3,
        hold: 10400,
        steps: story.scenes.map((scene, i) => ({
          title: scene.title,
          text: scene.narrative,
          scripture: String(scene.scripture || "").replace(/^KJV:\s*/, "").replace(/\.$/, ""),
          ...STAGING[story.id][i]
        }))
      }
    ])
);
