export const attireGroups = [
  {
    id: "ordinary",
    label: "Ordinary Priest",
    summary: "Plain white linen marked the ordinary priest as clean and consecrated for service.",
    defaultGarment: "linen-tunic"
  },
  {
    id: "high",
    label: "High Priest",
    summary: "Dressed for glory and for beauty, the high priest carried Israel's names and needs before God.",
    defaultGarment: "breastplate"
  },
  {
    id: "atonement",
    label: "Day of Atonement Linen",
    summary: "On the Day of Atonement, the high priest's linen undergarments were plain linen, yet he kept the blue robe, ephod, breastplate and golden plate.",
    defaultGarment: "holy-linen-garments"
  }
];

export const priestlyAttire = [
  {
    id: "linen-tunic",
    group: "ordinary",
    name: "Linen Tunic",
    zone: "tunic",
    accent: "#efe6cf",
    scripture: "KJV references: Exodus 28:39-40; Exodus 39:27; Leviticus 8:7, 13.",
    shortMeaning: "A clean garment for holy service.",
    description:
      "The ordinary priest's basic garment was a woven linen tunic. It covered him plainly and cleanly. He had none of the splendid outer garments the high priest wore.",
    meaning:
      "A priest left his everyday clothes behind for holy service. The tunic showed that he was cleansed and set apart to work in God's presence.",
    typology:
      "Christians looking at the clean linen think of the sinless righteousness of Jesus, who serves before the Father without stain.",
    application:
      "Our service starts with what Christ gives us. His righteousness covers us, and a quiet, holy life grows out of that gift.",
  },
  {
    id: "linen-breeches",
    group: "ordinary",
    name: "Linen Breeches",
    zone: "breeches",
    accent: "#e6dcc4",
    scripture: "KJV references: Exodus 28:42-43; Exodus 39:28.",
    shortMeaning: "Reverence and modesty before God's presence.",
    description:
      "The linen breeches were undergarments reaching from the waist to the thighs. They kept the priest covered as he moved and worked around the altar.",
    meaning:
      "The garment kept the priest modest while he served. God cared about what was hidden as well as what everyone could see.",
    typology:
      "Christ's priesthood has nothing secret or shameful in it. His ministry for us is pure through and through.",
    application:
      "Holiness reaches into private life. Integrity before God matters as much when no one is looking as it does in public ministry.",
  },
  {
    id: "ordinary-sash",
    group: "ordinary",
    name: "Sash or Girdle",
    zone: "sash",
    accent: "#b87931",
    scripture: "KJV references: Exodus 28:39-40; Exodus 39:29; Leviticus 8:7, 13.",
    shortMeaning: "Readiness for ordered service.",
    description:
      "The sash held the tunic in place so the priest could move and work freely. It was woven from fine linen and colored thread.",
    meaning:
      "A priest with his sash tied was ready for service. The garment was beautiful, and it also kept him orderly and ready to work.",
    typology:
      "Jesus is the ready Servant and our High Priest. He came to do the Father's will and is still at work for His people.",
    application:
      "Some think grace makes people careless. In fact it gathers up our scattered attention and trains us for useful, faithful service.",
  },
  {
    id: "head-covering",
    group: "ordinary",
    name: "Linen Head Covering",
    zone: "head",
    accent: "#f7efe0",
    scripture: "KJV references: Exodus 28:40; Exodus 39:28.",
    shortMeaning: "The mind set apart for holy duty.",
    description:
      "The ordinary priests also wore linen caps, part of the garments God appointed for dignity and beauty.",
    meaning:
      "The head covering showed that the priest's attention and judgment were given to sacred duty. Scripture gives it no separate symbolic meaning, but as part of the whole uniform it speaks of a person consecrated entirely.",
    typology:
      "Christ's mind is wholly given to the Father's will and His purpose to save.",
    application:
      "Priestly living includes the inner life. Our thoughts, plans and imagination belong under God's care as much as the things people see us do.",
  },
  {
    id: "ephod",
    group: "high",
    name: "Ephod",
    zone: "ephod",
    accent: "#c78b32",
    scripture: "KJV references: Exodus 28:6-14; Exodus 39:2-7.",
    shortMeaning: "A garment of representation and priestly authority.",
    description:
      "The ephod was skillfully woven from gold, blue, purple, scarlet and fine linen. Shoulder pieces joined it, and a band of the same work held it in place.",
    meaning:
      "This ephod of gold, blue, purple and scarlet belonged to the high priest alone. It marked his office as Israel's representative and gave his service a royal dignity and beauty.",
    typology:
      "Jesus sympathizes with us from close at hand. As our High Priest He has taken on the task of representing His people before the Father.",
    application:
      "We stand before God in Someone stronger and better than we are. Knowing that humbles our self-reliance and gives us real assurance.",
  },
  {
    id: "shoulder-stones",
    group: "high",
    name: "Shoulder Stones",
    zone: "shoulders",
    accent: "#d4ab48",
    scripture: "KJV references: Exodus 28:9-12; Exodus 39:6-7.",
    shortMeaning: "The tribes carried on the priest's strength.",
    description:
      "Two onyx stones were mounted on the shoulders of the ephod, each engraved with six of Israel's tribal names.",
    meaning:
      "Whenever the high priest went in, he carried the names of all Israel before the Lord. Because they sat on his shoulders, they suggest both the weight of representing a people and the strength to do it.",
    typology:
      "Jesus remembers every one of the people He represents. The true High Priest carries His own, and His strength never fails.",
    application:
      "We can pray and serve without pretending we carry everything ourselves. Christ bears the weight that would crush us.",
  },
  {
    id: "breastplate",
    group: "high",
    name: "Breastplate of Judgment",
    zone: "breastplate",
    accent: "#d19a2e",
    scripture: "KJV references: Exodus 28:15-30; Exodus 39:8-21.",
    shortMeaning: "Israel carried over the heart before God.",
    description:
      "The breastpiece was a folded square set with twelve precious stones, one for each tribe. It was fastened firmly to the ephod and lay over the high priest's heart.",
    meaning:
      "He carried the names of the tribes on his shoulders and over his heart. When judgment was in view, God's people had a representative who took responsibility for them and cared for them.",
    typology:
      "In the judgment Jesus carries His people with perfect knowledge, justice and love. The One who represents us is the One who gave Himself for us.",
    application:
      "For those who are in Christ, judgment is good news. We can live honestly before God, because our High Priest knows us and is still on our side.",
  },
  {
    id: "urim-thummim",
    group: "high",
    name: "Urim and Thummim",
    zone: "urim",
    accent: "#f0d36a",
    scripture: "KJV references: Exodus 28:30; Numbers 27:21; Deuteronomy 33:8.",
    shortMeaning: "Guidance sought through appointed mediation.",
    description:
      "The Urim and Thummim were kept in the breastpiece and used when Israel asked God for direction. The Bible does not describe what they looked like, so this visualization shows them as two small stones inside the breastpiece pouch. Ellen White describes them as two stones on the right and left of the breastplate.",
    meaning:
      "When the nation faced a decision, Israel was to seek guidance through the priestly means God had appointed instead of inventing its own course.",
    typology:
      "Jesus is God's clearest and final revelation. In Him we see the truth, wisdom and character we need to walk faithfully.",
    application:
      "We look for direction through Christ, Scripture, prayer, wise counsel and the Spirit's leading. A strong impulse is easily mistaken for certainty.",
  },
  {
    id: "blue-robe",
    group: "high",
    name: "Blue Robe",
    zone: "robe",
    accent: "#396aa2",
    scripture: "KJV references: Exodus 28:31-35; Exodus 39:22-26.",
    shortMeaning: "Heavenly-colored ministry beneath the ephod.",
    description:
      "The robe worn under the ephod was entirely blue. Bells and woven pomegranates lined its hem.",
    meaning:
      "The whole garment was blue, which gave the high priest's service a color tied to the tabernacle and the things of God. Christian readers have often seen in it a reminder of the heavenly ministry the earthly service pointed to.",
    typology:
      "Hebrews shows Jesus as the minister of the true sanctuary in heaven, where He carries human need into the presence of God.",
    application:
      "Faith looks past the ceremonies we can see to the living Christ, who ministers for us in heaven now.",
  },
  {
    id: "bells-pomegranates",
    group: "high",
    name: "Bells and Pomegranates",
    zone: "hem",
    accent: "#b84b3a",
    scripture: "KJV references: Exodus 28:33-35; Exodus 39:24-26.",
    shortMeaning: "Audible ministry and fruitful service.",
    description:
      "Along the robe's hem, small golden bells alternated with woven pomegranates in blue, purple and scarlet.",
    meaning:
      "The bells let people hear the high priest moving. The pomegranates added color and a look of fruitfulness, though Scripture does not say what they symbolized.",
    typology:
      "Christ's priesthood is proclaimed openly as good news, and its fruit can be seen in the lives He changes.",
    application:
      "Healthy service speaks and bears fruit. A clear witness goes with a life that shows the marks of grace.",
  },
  {
    id: "embroidered-tunic",
    group: "high",
    name: "Embroidered Tunic",
    zone: "embroidered",
    accent: "#f5ead2",
    scripture: "KJV references: Exodus 28:39; Exodus 39:27.",
    shortMeaning: "Purity enriched with beauty.",
    description:
      "Under the colored garments, the high priest wore a finely woven linen tunic like the other priests.",
    meaning:
      "Every splendid layer went on over plain linen. Each visible sign of honor rested on consecration.",
    typology:
      "The glory of Jesus belongs with His holiness. His majesty is the beauty of perfect obedience and self-giving love.",
    application:
      "Spiritual beauty grows out of faithfulness and a consecration others may never see.",
  },
  {
    id: "high-priest-sash",
    group: "high",
    name: "Sash (Girdle)",
    zone: "sash",
    accent: "#a35a2c",
    scripture: "KJV references: Exodus 28:39; Exodus 39:29; Leviticus 8:7.",
    shortMeaning: "Glory bound into active service.",
    description:
      "A sash of fine linen, worked in needlework of blue, purple and scarlet, was tied around the high priest's linen tunic. Moses girded Aaron with it before putting on the robe.",
    meaning:
      "It was practical as well as beautiful. The high priest's dignity was tied to active service.",
    typology:
      "Christ's glory is the glory of the One who serves and saves. Exalted as He is, He stays close to His people.",
    application:
      "Gifts, position and honor are safest when they are fastened to service instead of show.",
  },
  {
    id: "mitre",
    group: "high",
    name: "Mitre or Turban",
    zone: "mitre",
    accent: "#f4ead8",
    scripture: "KJV references: Exodus 28:39; Exodus 39:28; Leviticus 8:9.",
    shortMeaning: "The head set apart for holy judgment.",
    description:
      "The high priest wore a linen turban. A blue cord secured the gold plate across its front.",
    meaning:
      "The turban completed the dress of a man whose identity and authority were consecrated to God. He made his judgments as a servant of the covenant.",
    typology:
      "Jesus leads, judges and intercedes with His mind wholly set on the Father's will.",
    application:
      "Consecration includes how we think and decide. Holiness has to shape the way we speak, judge and lead.",
  },
  {
    id: "golden-plate",
    group: "high",
    name: "Golden Plate: Holiness to the Lord",
    zone: "plate",
    accent: "#d5aa3a",
    scripture: "KJV references: Exodus 28:36-38; Exodus 39:30-31.",
    shortMeaning: "Holiness borne on behalf of the people.",
    description:
      "A plate of pure gold, engraved with the words \"HOLINESS TO THE LORD,\" was fastened across the high priest's forehead.",
    meaning:
      "Exodus says the plate let the high priest bear the guilt connected with Israel's holy gifts, so that the gifts could be accepted before the Lord.",
    typology:
      "Jesus bears the flaws even in our worship, and He presents His people as acceptable in His own holiness.",
    application:
      "Even our best devotion needs grace. Our confidence rests in Christ's holiness, because our prayers and service are never flawless.",
  },
  {
    id: "holy-linen-garments",
    group: "atonement",
    name: "Plain Holy Linen Garments",
    zone: "atonement",
    accent: "#f8f2e5",
    scripture: "KJV references: Leviticus 16:4, 23-24; Exodus 28:29-38; Hebrews 9:7-14.",
    shortMeaning: "Humility in the final work of cleansing.",
    description:
      "On the Day of Atonement the high priest's linen undergarments were of plain linen, like those worn to remove the ashes. He still wore the four outer garments, the blue robe, ephod, breastplate and golden plate, because they were worn \"continually\" whenever he went in before the Lord (Exod 28:29-38). After washing, he began the day's solemn ministry of cleansing.",
    meaning:
      "The plain linen kept attention on purity and humility, on the blood, on confession and on the removal of sin. The garments that bore Israel's names stayed on, so the people were still carried before God on the day of judgment.",
    typology:
      "In His final work Christ humbles Himself, as it were in the rough linen of the priest who removed the ashes. Yet He still carries His people on His shoulders, over His heart and in His mind, and works on the basis of His own sacrifice.",
    application:
      "The antitypical Day of Atonement calls us to be humble, to confess honestly and to trust Christ. It asks us to let Him remove the sin we are tempted only to excuse.",
  }
];

// The order the Priestly Attire room tells the story in. The high priest is dressed
// in the order Moses clothed Aaron (Leviticus 8:7-9): coat, sash (the girdle of the coat), robe,
// ephod, breastplate, Urim and Thummim, mitre, golden plate.
export const attireStory = [
  {
    id: "ordinary",
    figure: "ordinary",
    label: "Ordinary priest",
    title: "The Ordinary Priest",
    intro: "Every priest wore the same plain linen, clean and simple, set apart for service.",
    garments: ["linen-tunic", "linen-breeches", "ordinary-sash", "head-covering"]
  },
  {
    id: "high",
    figure: "high",
    label: "High priest",
    title: "Aaron Dressed for Glory",
    intro: "Then Moses dressed Aaron in garments “for glory and for beauty”. Scroll to add them layer by layer.",
    garments: [
      "embroidered-tunic",
      "high-priest-sash",
      "blue-robe",
      "bells-pomegranates",
      "ephod",
      "shoulder-stones",
      "breastplate",
      "urim-thummim",
      "mitre",
      "golden-plate"
    ]
  },
  {
    id: "atonement",
    figure: "atonement",
    label: "Day of Atonement",
    title: "The Day of Atonement",
    intro: "Once a year the high priest changed his fine linen for plain linen. He kept the blue robe, ephod, breastplate and golden plate, and entered the Most Holy Place still bearing Israel before God.",
    garments: ["holy-linen-garments"]
  }
];

// Which of the high priest's outer garments are on the figure once a garment has been put on.
export const attireLayerOf = {
  "blue-robe": "blue-robe",
  "bells-pomegranates": "blue-robe",
  ephod: "ephod",
  "shoulder-stones": "ephod",
  breastplate: "breastplate",
  "urim-thummim": "breastplate",
  "golden-plate": "golden-plate"
};
