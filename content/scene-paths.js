export const STUDY_PATHS = {
  sinner: [
    {
      id: "gate",
      text:
        "The sinner enters through the one open gate. There is no climbing the fence and no private route to God. The gate welcomes him, and because there is only one, it teaches that God Himself provides the way home."
    },
    {
      id: "altar",
      text:
        "The altar is the first thing he meets. An innocent life stands in his place and carries what he cannot bear. Mercy is offered freely here, and the blood and the fire show him what it cost."
    },
    {
      id: "laver",
      text:
        "Water follows sacrifice. At the laver, forgiveness leads on into a cleansed life. Having taken away the guilt, God begins to wash the hands that serve and the feet that walk."
    },
    {
      id: "entranceVeil",
      text:
        "The worshiper may not go into the Holy Place himself. The priest carries the ministry on from where he stops, applying blood at the altar and, in appointed offerings, before the veil."
    },
    {
      id: "lampstand",
      text:
        "Within the tent, the lamps keep burning. Salvation reaches past yesterday's guilt, and God gives light for the road ahead."
    },
    {
      id: "shewbread",
      text:
        "Bread remains before the Lord as a sign of covenant fellowship and daily provision. The restored life is fed, day by day, from what God Himself gives."
    },
    {
      id: "incense",
      text:
        "Near the veil, incense rises with prayer. The priest stands where the worshiper cannot, and confessed sin is taken up and carried by a mediator."
    },
    {
      id: "innerVeil",
      text:
        "The inner curtain marks the distance sin has made between humanity and unveiled glory. Yet the curtain also promises that God is opening a way toward His throne."
    },
    {
      id: "ark",
      text:
        "The ark is hidden during the daily service, but it gives meaning to everything outside it: God's law beneath the mercy seat, justice met by atoning blood, and a final cleansing still to come."
    }
  ],
  daily: [
    { id: "altar", text: "Morning and evening, the continual offering kept God's mercy before the camp." },
    { id: "laver", text: "Before serving at the altar and before entering the tent, the priest washed, joining holy ministry with a cleansed life." },
    { id: "lampstand", text: "He tended the lampstand so the Holy Place never stood in darkness." },
    { id: "shewbread", text: "Bread remained before the Lord, a quiet sign of covenant fellowship and daily care." },
    { id: "incense", text: "Incense rose at dawn and dusk, carrying the people's prayers into God's presence." },
    { id: "priest", text: "Day after day, the priest's work taught Israel to depend on a mediator." }
  ],
  atonement: [
    { id: "priest", text: "On the Day of Atonement, the high priest carried the solemn needs of the whole camp." },
    { id: "altar", text: "Sacrificial blood was prepared before he entered within the veil." },
    { id: "incense", text: "A cloud of incense covered the mercy seat as he approached." },
    { id: "innerVeil", text: "Only on this day, and only by the high priest, was the inner veil crossed." },
    { id: "ark", text: "Before the ark, judgment, cleansing, and mercy met." },
    { id: "gate", text: "Outside, the camp waited for the promise of sin removed and fellowship restored." }
  ],
  christ: [
    { id: "gate", text: "Jesus is the living way into the Father's presence." },
    { id: "altar", text: "Jesus is the Lamb who gives His life for sinners." },
    { id: "laver", text: "Jesus washes His people through the Spirit and the Word." },
    { id: "lampstand", text: "Jesus is the Light who shines in and through His people." },
    { id: "shewbread", text: "Jesus is the living Bread who sustains the covenant family." },
    { id: "incense", text: "Jesus is the interceding Priest through whom our prayers are welcomed." },
    { id: "innerVeil", text: "Jesus opens the new and living way through the veil." },
    { id: "ark", text: "Jesus ministers before the throne where mercy upholds, rather than cancels, God's law." }
  ]
};

export const CINEMATIC_PATHS = {
  // One day at the tabernacle. `hour` (0 to 24) moves the sun; `time` is what the card calls it.
  day: {
    label: "Follow One Day",
    transition: 4.2,
    hold: 10400,
    steps: [
      {
        title: "The Fire Burns Through the Night",
        time: "Before dawn",
        hour: 4,
        text:
          "The camp is asleep. The evening lamb has been burning on the altar all night, because God said this fire must never go out. Above the tabernacle, the pillar of fire gives light to anyone who wakes.",
        scripture: "Leviticus 6:9, 13; Numbers 9:15-16",
        camera: [92, 25, 34],
        target: [2, 13, 0],
        actors: []
      },
      {
        title: "The Ashes Are Taken Up",
        time: "First light",
        hour: 5.75,
        text:
          "A priest in plain linen takes up the ashes from the night and lays them beside the altar. Then he puts new wood on the fire, as he does every morning. His day starts with this humble work.",
        scripture: "Leviticus 6:10-12",
        camera: [34.4, 4.4, -5.6],
        target: [29.2, 2.6, 0.4],
        actors: ["priestActor"]
      },
      {
        title: "The Morning Lamb",
        time: "Sunrise",
        hour: 6.9,
        text:
          "As the sun comes up over the gate, a lamb is offered for all Israel, with flour, oil and wine. Before anyone in the camp has done a day's work, the offering has already been made for them.",
        scripture: "Exodus 29:38-42",
        camera: [30, 5, -19],
        target: [28, 2, -10.6],
        actors: ["priestActor", "lamb"]
      },
      {
        title: "Lamps and Incense",
        time: "Morning",
        hour: 8.2,
        text:
          "In the Holy Place, the priest tends the lamps and burns sweet incense before the veil. The people outside cannot see him, but he is there for them. Hebrews says that Jesus now lives to intercede for us.",
        scripture: "Exodus 30:7; Hebrews 7:25",
        camera: [-16.9, 3.9, -2.1],
        target: [-10.8, 2.5, 2.75],
        actors: ["priestActor"]
      },
      {
        title: "Bread for Today",
        time: "The sun grows hot",
        hour: 9.6,
        text:
          "Each family went out early to gather manna, enough for this one day. Now the sun is hot, and what was left on the ground has melted. Jesus called Himself the living bread that came down from heaven.",
        scripture: "Exodus 16:14-21; John 6:51",
        camera: [128.4, 4, 9.2],
        target: [133.8, 2.2, 4.6],
        actors: ["sinner", "familyA", "familyB"]
      },
      {
        title: "The People Bring Their Offerings",
        time: "Midday",
        hour: 12.2,
        text:
          "Between the morning lamb and the evening lamb, people come with offerings of their own. This man has sinned, and he brings a lamb. The priest comes to meet him and will make atonement for him.",
        scripture: "Leviticus 4:32-35",
        camera: [48.8, 5, 5.5],
        target: [39, 2.1, 2.2],
        actors: ["sinner", "lamb", "priestActor"]
      },
      {
        title: "The Evening Lamb",
        time: "Late afternoon",
        hour: 15.6,
        text:
          "Toward evening a second lamb is offered, just like the first. Jesus died at about the ninth hour, three in the afternoon, near the time of this offering. Every evening lamb had been pointing to Him.",
        scripture: "Exodus 29:39-41; Mark 15:34-37; John 1:29",
        camera: [32.6, 4.9, -6.4],
        target: [26.7, 2.6, -2.9],
        actors: ["priestActor"]
      },
      {
        title: "Prayer at Sunset",
        time: "Sunset",
        hour: 17.75,
        text:
          "The sun goes down behind the tabernacle. The lamps are lit, and incense is burned again. David asked that his prayer would rise to God like incense, and his lifted hands like the evening sacrifice.",
        scripture: "Exodus 30:8; Psalm 141:2",
        camera: [44.2, 3.4, 4.4],
        target: [35.6, 3.0, 1.2],
        actors: ["priestActor"]
      },
      {
        title: "The Cloud Shines as Fire",
        time: "Night",
        hour: 21,
        text:
          "After dark, the cloud over the tabernacle looks like fire until morning. In Israel the new day begins at evening, so tomorrow has already begun. The people sleep, but the One who keeps Israel does not.",
        scripture: "Numbers 9:15-16; Leviticus 23:32; Psalm 121:3-4",
        camera: [84, 20, -40],
        target: [2, 14, 0],
        actors: []
      }
    ]
  },
  sinner: {
    transition: 3.25,
    hold: 10400,
    steps: [
      {
        title: "The Sinner Enters the Gate",
        text:
          "A worshiper approaches from the camp with a lamb at his side. His pace slows near the entrance. The gate is open, but beyond it stands the altar. God has made a way back, and that way begins with sacrifice.",
        scripture: "Leviticus 4:32; John 10:9",
        camera: [68, 8, 13],
        target: [49, 2.2, 0],
        focusId: "gate",
        actors: ["sinner", "lamb", "familyA", "familyB"],
        actorStates: {
          sinner: { position: [57, 0, 1.8], lookAt: [49, 0, 0], pose: "walk" },
          lamb: { position: [54.5, 0, 2.2], lookAt: [49, 0, 0], pose: "stand" },
          familyA: { position: [60, 0, -3.8], lookAt: [49, 0, 0], pose: "reverent" },
          familyB: { position: [61.4, 0, -2.2], lookAt: [49, 0, 0], pose: "reverent" }
        }
      },
      {
        title: "He Walks Through the Appointed Way",
        text:
          "He passes through the woven gate, leaving the open wilderness behind for the ordered court within. Access to God is a gift, and it comes through the entrance He provides.",
        scripture: "Exodus 27:16",
        camera: [55, 6.2, 9],
        target: [41, 1.8, 0],
        focusId: "gate",
        actors: ["sinner", "lamb", "priestActor", "familyA", "familyB"],
        actorStates: {
          sinner: { position: [44, 0, 1.2], lookAt: [27, 0, 0], pose: "walk" },
          lamb: { position: [41.8, 0, 1.4], lookAt: [27, 0, 0], pose: "stand" },
          priestActor: { position: [30.4, 0, -4.1], lookAt: [42, 0, 1], pose: "stand" },
          familyA: { position: [54.5, 0, -3.8], lookAt: [44, 0, 0], pose: "reverent" },
          familyB: { position: [56, 0, -2.4], lookAt: [44, 0, 0], pose: "reverent" }
        }
      },
      {
        title: "Hands Rest on the Substitute",
        text:
          "North of the altar, the worshiper kneels by the lamb and lays his hand on its head. He confesses what he has done, and an innocent substitute now stands in his place.",
        scripture: "Leviticus 4:33; 5:5; Isaiah 53:6",
        camera: [35, 6.8, -11.6],
        target: [27.5, 1.5, -4.5],
        focusId: "altar",
        actors: ["sinner", "lamb", "priestActor"],
        hold: 11600,
        actorStates: {
          sinner: { position: [30.03, 0, -4.45], lookAt: [29.63, 0, -5.13], pose: "handsOnLow" },
          lamb: { position: [29.1, 0, -5.2], lookAt: [23, 0, -1.2], pose: "bow" },
          priestActor: { position: [21.7, 0, 3.8], lookAt: [29, 0, -5.2], pose: "reverent" }
        }
      },
      {
        title: "The Priest Receives the Ministry",
        text:
          "The worshiper himself must take the life of the substitute (Leviticus 4:33); the priest then takes up the blood. He has confessed his sin, yet he cannot carry the service to its end. From here he must trust the mediator God has appointed.",
        scripture: "Leviticus 4:32-35; Hebrews 5:1",
        camera: [32, 7.2, 7.6],
        target: [26.6, 1.9, -2.9],
        focusId: "altar",
        actors: ["sinner", "priestActor", "lamb"],
        actorStates: {
          sinner: { position: [32, 0, -6.1], lookAt: [29, 0, -5.1], pose: "reverent" },
          priestActor: { position: [28.8, 0, 3.4], lookAt: [29, 0, -5.1], pose: "receive" },
          lamb: { position: [29, 0, -5.1], lookAt: [28.8, 0, 3.4], pose: "stand" }
        }
      },
      {
        title: "Blood and Fire Speak of Costly Mercy",
        text:
          "With his finger the priest puts the blood on the horns of the bronze altar. The rest he pours out at its base, and he burns the fat on the fire. Together the blood and the fire tell the man his pardon is free, because God has accepted the cost of a substitute.",
        scripture: "Leviticus 4:34-35; Romans 3:24-25",
        camera: [31, 8.3, 10.2],
        target: [25, 2.4, 0],
        focusId: "altar",
        actors: ["sinner", "priestActor"],
        hold: 11200,
        actorStates: {
          sinner: { position: [35, 0, 4.9], lookAt: [25, 0, 0], pose: "reverent" },
          priestActor: { position: [20, 0, -4.2], lookAt: [25, 0, 0], pose: "carryBasin" }
        }
      },
      {
        title: "The Priest Bears the Guilt",
        text:
          "Because this lamb's blood was not carried into the Holy Place, the priest eats its flesh here in the court. God gave him this portion \"to bear the iniquity of the congregation\" (Leviticus 10:17). The sin the man confessed is now carried by the priest who serves for him.",
        scripture: "Leviticus 6:25-26, 30; 10:17",
        camera: [22, 4.8, -14],
        target: [5, 1.6, -6],
        focusId: "laver",
        actors: ["priestActor"],
        hold: 11600,
        actorStates: {
          priestActor: { position: [5, 0, -6.4], lookAt: [7, 0, -14], pose: "eat" }
        }
      },
      {
        title: "The Priest Washes for Holy Work",
        text:
          "The priest washes again before entering the tent. He washed before touching the altar, and he must wash before every holy task. The God who forgives at the altar also cleanses at the laver.",
        scripture: "Exodus 30:18-21; Titus 3:5",
        camera: [15, 6.4, 8.6],
        target: [5, 1.7, 0],
        focusId: "laver",
        actors: ["sinner", "priestActor"],
        actorStates: {
          sinner: { position: [34.5, 0, 4.2], lookAt: [5, 0, 0], pose: "stand" },
          priestActor: { position: [6.2, 0, 1.3], lookAt: [5, 0, 0], pose: "wash" }
        }
      },
      {
        title: "The Ministry Continues Beyond Sight",
        text:
          "The worshiper remains in the court while the priest approaches the veil. Much of the ministry now passes beyond his sight. He must learn to trust what God is doing through the mediator he can no longer follow.",
        scripture: "Hebrews 8:1-2; Hebrews 9:6",
        camera: [-7, 6.6, 10.2],
        target: [-15, 2.8, 0],
        focusId: "entranceVeil",
        actors: ["sinner", "priestActor"],
        actorStates: {
          sinner: { position: [34.5, 0, 4.2], lookAt: [-15, 0, 0], pose: "reverent" },
          priestActor: { position: [-12.3, 0, 1.4], lookAt: [-15, 0, 0], pose: "reverent" }
        }
      },
      {
        title: "The Blood Carried Inside",
        text:
          "This lamb's blood stayed at the altar in the court. When the anointed priest or the whole congregation sinned, the blood was carried in here, sprinkled seven times before the veil, and put on the horns of the altar of incense. Either way, confessed sin was borne into the sanctuary until the Day of Atonement.",
        scripture: "Leviticus 4:5-7, 16-18; 16:16",
        camera: [-26.5, 5.8, 7.4],
        target: [-33.8, 2.6, 0],
        focusId: "innerVeil",
        actors: ["priestActor"],
        hold: 13200,
        actorStates: {
          priestActor: { position: [-32.4, 0, 1.4], lookAt: [-35, 0, 1.3], pose: "reverent" }
        }
      },
      {
        title: "Prayer Rises Where He Cannot Follow",
        text:
          "Incense rises close to the inner veil. The sinner waiting outside is remembered here. His confession, his sacrifice and his prayer are gathered into the priest's ministry, and mercy goes on where he cannot see.",
        scripture: "Exodus 30:7-8; Revelation 8:3-4",
        camera: [-26.5, 5.8, 7.4],
        target: [-33.8, 2.6, 0],
        focusId: "incense",
        actors: ["sinner", "priestActor"],
        hold: 11600,
        actorStates: {
          sinner: { position: [34.5, 0, 4.2], lookAt: [-33, 0, 0], pose: "reverent" },
          priestActor: { position: [-32.1, 0, 1.4], lookAt: [-33.8, 0, 0], pose: "reverent" }
        }
      },
      {
        title: "The Priest Stops Before the Curtain",
        text:
          "The priest ministers before the inner curtain but does not cross it in the daily service. The worshiper is truly forgiven, yet while the veil stays closed, the sanctuary still awaits its appointed cleansing.",
        scripture: "Exodus 30:6-8; Hebrews 9:6-7",
        camera: [-28.2, 5.8, 6.8],
        target: [-34.4, 2.5, 0],
        focusId: "innerVeil",
        actors: ["sinner", "priestActor"],
        hold: 12000,
        actorStates: {
          sinner: { position: [34.5, 0, 4.2], lookAt: [-34, 0, 0], pose: "reverent" },
          priestActor: { position: [-32.4, 0, 1.2], lookAt: [-34.4, 0, 0], pose: "reverent" }
        }
      },
      {
        title: "He Leaves Under Promise",
        text:
          "The worshiper turns back toward the camp with an easier step. He has not seen behind the curtain, but he has seen enough to trust God's promise. His sin was real and costly, and the mercy he met was greater. He goes home because God has accepted the sacrifice He provided.",
        scripture: "Leviticus 4:31; 1 John 1:9",
        camera: [36, 5.2, 10],
        target: [50, 1.6, -0.5],
        focusId: "gate",
        actors: ["sinner", "familyA", "familyB", "priestActor"],
        hold: 12400,
        actorStates: {
          sinner: { position: [44.5, 0, 1.5], lookAt: [57, 0, 0], pose: "walk" },
          familyA: { position: [52.6, 0, -3.8], lookAt: [44, 0, 1], pose: "stand" },
          familyB: { position: [54.2, 0, -2.4], lookAt: [44, 0, 1], pose: "stand" },
          priestActor: { position: [8, 0, 2.2], lookAt: [44, 0, 1], pose: "reverent" }
        }
      }
    ]
  },
  daily: {
    transition: 2.15,
    hold: 6800,
    steps: [
      {
        title: "The Priest Comes Before Dawn",
        text:
          "Before sunrise, the priest enters the quiet court. He comes as a servant, because every morning the people depend on the mercy he ministers.",
        scripture: "Exodus 29:38-39",
        // inside the gate, so no gate post stands in front of the lens, and aimed at the priest
        // rather than the altar, so a phone shows him above the story card
        camera: [48, 4.6, 7.4],
        target: [40.5, 3.4, 2.2],
        focusId: "altar",
        actors: ["priestActor"],
        actorStates: {
          priestActor: { position: [43, 0, 2.8], lookAt: [25, 0, 0], pose: "walk" }
        }
      },
      {
        title: "The Continual Fire Is Tended",
        text:
          "He tends the altar fire and ministers the morning lamb. Blood and flame tell the camp that grace is constant, and already in place before Israel's day has fully begun.",
        scripture: "Exodus 29:38-42; Leviticus 6:12-13",
        camera: [34, 6.8, 8.4],
        target: [25, 2.4, 0],
        focusId: "altar",
        actors: ["priestActor", "lamb"],
        actorStates: {
          priestActor: { position: [20.4, 0, -4.1], lookAt: [25, 0, 0], pose: "carryBasin" },
          lamb: { position: [31.4, 0, 4.2], lookAt: [25, 0, 0], pose: "stand" }
        }
      },
      {
        title: "Hands and Feet Are Washed",
        text:
          "At the laver, the priest washes his hands and feet again. Holy work asks for clean hands and careful steps, and it keeps him leaning on God day after day.",
        scripture: "Exodus 30:20",
        camera: [14, 6.6, 8.6],
        target: [5, 1.8, 0],
        focusId: "laver",
        actors: ["priestActor"],
        actorStates: {
          priestActor: { position: [6.2, 0, 1.25], lookAt: [5, 0, 0], pose: "wash" }
        }
      },
      {
        title: "He Passes the Entrance Veil",
        text:
          "He draws aside the entrance curtain and passes into the Holy Place. The people remain outside, yet his movement assures them that the ministry continues in God's presence.",
        scripture: "Exodus 30:7-8; Hebrews 9:6",
        camera: [-7, 6.8, 10.5],
        target: [-15, 2.8, 0],
        focusId: "entranceVeil",
        actors: ["priestActor"],
        actorStates: {
          priestActor: { position: [-13.2, 0, 1.2], lookAt: [-18, 0, 0], pose: "reverent" }
        }
      },
      {
        title: "The Lampstand Is Kept Burning",
        text:
          "Inside the tent, he trims and tends the lamps. Having forgiven His people, God keeps a light burning before Him so they are not left in the dark.",
        scripture: "Exodus 27:20-21; John 8:12",
        camera: [-18.8, 5.4, 8.4],
        target: [-24, 2.2, 3.15],
        focusId: "lampstand",
        actors: ["priestActor"],
        actorStates: {
          priestActor: { position: [-22.1, 0, 1.9], lookAt: [-24, 0, 3.2], pose: "tend" }
        }
      },
      {
        title: "Bread Remains Before the Lord",
        text:
          "He turns toward the table, where the bread remains before the Lord. It is a sign that Israel lives each day on what God provides.",
        scripture: "Leviticus 24:5-9; John 6:35",
        camera: [-19.2, 5.5, 8.2],
        target: [-24, 2, -2.8],
        focusId: "shewbread",
        actors: ["priestActor"],
        actorStates: {
          priestActor: { position: [-22.1, 0, -1.9], lookAt: [-24, 0, -3.2], pose: "receive" }
        }
      },
      {
        title: "Incense Rises Near the Veil",
        text:
          "At the golden altar, incense curls upward near the veil. Prayer reaches God's presence wrapped in that fragrance, carried by a mediation He has already accepted.",
        scripture: "Exodus 30:7-8; Revelation 8:3-4",
        camera: [-26.8, 5.8, 7.2],
        target: [-33.8, 2.6, 0],
        focusId: "incense",
        actors: ["priestActor"],
        actorStates: {
          priestActor: { position: [-32.1, 0, 1.4], lookAt: [-33.8, 0, 0], pose: "reverent" }
        }
      },
      {
        title: "Evening Grace Closes the Day",
        text:
          "At evening the priest returns to the bronze altar. The second offering closes the day as the first one opened it, so Israel goes to sleep with a sacrifice at each end of its day.",
        scripture: "Exodus 29:41-42",
        camera: [36, 7, -8.5],
        target: [25, 2.3, 0],
        focusId: "altar",
        actors: ["priestActor"],
        hold: 7800,
        actorStates: {
          priestActor: { position: [20.4, 0, -4.2], lookAt: [25, 0, 0], pose: "reverent" }
        }
      }
    ]
  },
  atonement: {
    transition: 2.55,
    hold: 9600,
    steps: [
      {
        title: "The High Priest Washes and Dresses in Linen",
        text:
          "The high priest lays aside his garments of glory, bathes, and puts on the holy linen: the coat, the breeches, the girdle and the mitre. Before he can represent the camp, he too must stand under God's mercy.",
        scripture: "Leviticus 16:4",
        camera: [16, 6.4, 8.4],
        target: [5, 1.8, 0],
        focusId: "laver",
        actors: ["highPriest", "goatA", "liveGoat"],
        hold: 9800,
        actorStates: {
          highPriest: { position: [6.2, 0, 1.25], lookAt: [5, 0, 0], pose: "wash" },
          goatA: { position: [34, 0, -4.1], lookAt: [25, 0, 0], pose: "stand" },
          liveGoat: { position: [36, 0, 4.2], lookAt: [25, 0, 0], pose: "stand" }
        }
      },
      {
        title: "The Bull Is Presented for the Priest",
        text:
          "The bull is presented for the high priest and his household; it will be slain after the lots are cast. He needs mercy himself, and he receives it first, before he carries it on behalf of others.",
        scripture: "Leviticus 16:6, 11",
        camera: [31, 6.4, -16.5],
        target: [24, 2.2, -3],
        focusId: "altar",
        actors: ["highPriest", "bull"],
        actorStates: {
          highPriest: { position: [29.31, 0, -5.45], lookAt: [28.72, 0, -6.54], pose: "handsOnHigh" },
          bull: { position: [30.5, 0, -7.5], lookAt: [24, 0, -4], pose: "bow" }
        }
      },
      {
        title: "Two Goats Are Presented",
        text:
          "Two goats are presented before the Lord and the lots are cast. One will supply sacrificial blood; the other will later carry the confessed sins away. Together they show that God means to forgive sin and also to remove it.",
        scripture: "Leviticus 16:7-10",
        camera: [41, 6.2, 9.2],
        target: [31, 1.5, 0],
        focusId: "gate",
        actors: ["highPriest", "goatA", "liveGoat"],
        actorStates: {
          highPriest: { position: [30.5, 0, 0], lookAt: [35, 0, 0], pose: "receive" },
          goatA: { position: [34, 0, -4], lookAt: [30, 0, 0], pose: "stand" },
          liveGoat: { position: [34, 0, 4], lookAt: [30, 0, 0], pose: "stand" }
        }
      },
      {
        title: "Incense Covers the Approach Within the Veil",
        text:
          "The bull has been slain. Carrying coals and incense, the high priest first crosses the inner veil. A fragrant cloud forms over the mercy seat before blood is sprinkled. No one approaches the Holy One on personal merit.",
        scripture: "Leviticus 16:11-13",
        camera: [-32.5, 5.8, 6.6],
        target: [-39.2, 2.3, 0],
        focusId: "ark",
        actors: ["highPriest"],
        actorStates: {
          highPriest: { position: [-37.2, 0, 1.15], lookAt: [-40, 0, 0], pose: "carryBasin" }
        }
      },
      {
        title: "Bull Blood Before the Mercy Seat",
        text:
          "Within the Most Holy Place, he sprinkles the bull's blood on and before the mercy seat. Mercy must first cover the priestly household before he can represent the people.",
        scripture: "Leviticus 16:14; Hebrews 9:7",
        camera: [-34, 5.7, 5.7],
        target: [-40, 2.1, 0],
        focusId: "ark",
        hold: 9800,
        actors: ["highPriest"],
        actorStates: {
          highPriest: { position: [-38.1, 0, 1.1], lookAt: [-40, 0, 0], pose: "reverent" }
        }
      },
      {
        title: "The Lord's Goat Is Given for the People",
        text:
          "The goat on which the Lord's lot fell is slain for Israel, and the high priest takes its blood in a basin. He will carry it behind the veil, as he did the blood of the bull. The people's cleansing depends on a life God has provided.",
        scripture: "Leviticus 16:15; Hebrews 9:22",
        camera: [34, 6.8, -8.6],
        target: [25, 2.4, 0],
        focusId: "altar",
        actors: ["highPriest", "goatA", "liveGoat"],
        hold: 10400,
        actorStates: {
          highPriest: { position: [20.6, 0, -3.9], lookAt: [25, 0, 0], pose: "carryBasin" },
          goatA: { position: [31.2, 0, -4.2], lookAt: [25, 0, 0], pose: "stand" },
          liveGoat: { position: [38, 0, 4.2], lookAt: [30, 0, 0], pose: "stand" }
        }
      },
      {
        title: "The Lord's Goat Blood Is Brought Within",
        text:
          "The high priest brings the Lord's goat blood within the veil and sprinkles it as he did the bull's blood. This is the blood that makes atonement for the people. The live goat has no part in supplying it.",
        scripture: "Leviticus 16:15-16; Hebrews 9:23-24",
        camera: [-34, 5.7, 5.9],
        target: [-40, 2.1, 0],
        focusId: "ark",
        actors: ["highPriest"],
        hold: 10400,
        actorStates: {
          highPriest: { position: [-38.1, 0, 1.1], lookAt: [-40, 0, 0], pose: "carryBasin" }
        }
      },
      {
        title: "The Holy Place Is Cleansed",
        text:
          "The ministry now extends from the ark to the Holy Place and the tent itself. Israel's impurities, transgressions, and sins have touched the sanctuary through God's work of forgiveness, and in this cleansing mercy and truthful judgment work together.",
        scripture: "Leviticus 16:16-17; Daniel 8:14",
        camera: [-26.2, 5.9, 7.7],
        target: [-33.8, 2.6, 0],
        focusId: "incense",
        actors: ["highPriest"],
        hold: 10600,
        actorStates: {
          highPriest: { position: [-32.1, 0, 1.35], lookAt: [-33.8, 0, 0], pose: "carryBasin" }
        }
      },
      {
        title: "The Altar Is Cleansed",
        text:
          "Back in the court, the high priest places blood on the altar's horns and sprinkles it seven times. What the sanctuary has carried through the year will not remain there forever. The service points toward an end to sin's record and presence.",
        scripture: "Leviticus 16:18-19, 30",
        camera: [34, 7.4, -8.4],
        target: [25, 2.4, 0],
        focusId: "altar",
        actors: ["highPriest", "liveGoat"],
        actorStates: {
          highPriest: { position: [20.6, 0, 3.9], lookAt: [25, 0, 0], pose: "carryBasin" },
          liveGoat: { position: [38, 0, 3], lookAt: [50, 0, 0], pose: "stand" }
        }
      },
      {
        title: "The Live Goat Is Brought After Atonement",
        text:
          "Only after atonement has been completed for the sanctuary and altar is the live goat brought forward. It supplies no cleansing blood. It receives the confessed sins for removal from the camp.",
        scripture: "Leviticus 16:20",
        camera: [48, 6.8, 9.8],
        target: [38, 1.8, 2],
        focusId: "gate",
        actors: ["highPriest", "liveGoat", "fitMan", "familyA", "familyB"],
        hold: 10800,
        actorStates: {
          highPriest: { position: [39, 0, 2.3], lookAt: [42, 0, 2], pose: "reverent" },
          liveGoat: { position: [42.6, 0, 2.1], lookAt: [39, 0, 2.2], pose: "stand" },
          fitMan: { position: [43.5, 0, -0.1], lookAt: [41.4, 0, 2.1], pose: "stand" },
          familyA: { position: [47, 0, -4], lookAt: [42.6, 0, 2], pose: "stand" },
          familyB: { position: [48.5, 0, -2.5], lookAt: [42.6, 0, 2], pose: "stand" }
        }
      },
      {
        title: "Both Hands Confess the Sins of Israel",
        text:
          "The high priest rests both hands on the live goat and confesses Israel's iniquities, transgressions, and sins. The animal is not a savior. It bears away what sacrificial blood has already answered before God.",
        scripture: "Leviticus 16:21",
        camera: [48, 6.4, 8.8],
        target: [41.5, 1.7, 2],
        focusId: "gate",
        actors: ["highPriest", "liveGoat", "fitMan", "familyA", "familyB"],
        hold: 11600,
        actorStates: {
          highPriest: { position: [40.91, 0, 1.14], lookAt: [40.95, 0, 2.15], pose: "handsOn" },
          liveGoat: { position: [42.4, 0, 2.1], lookAt: [39.6, 0, 2.2], pose: "bow" },
          fitMan: { position: [43.5, 0, -0.1], lookAt: [41.4, 0, 2.1], pose: "reverent" },
          familyA: { position: [47, 0, -4], lookAt: [42.4, 0, 2.1], pose: "reverent" },
          familyB: { position: [48.5, 0, -2.5], lookAt: [42.4, 0, 2.1], pose: "reverent" }
        }
      },
      {
        title: "A Fit Man Leads the Goat Away",
        text:
          "An appointed man leads the goat beyond the tents and into the wilderness. With the goat, the confessed sins are carried away from God's dwelling and His people.",
        scripture: "Leviticus 16:21-22",
        camera: [50, 6.2, 11.5],
        target: [62, 1.8, 0.5],
        focusId: "gate",
        actors: ["highPriest", "liveGoat", "fitMan", "familyA", "familyB"],
        hold: 10800,
        actorStates: {
          highPriest: { position: [39, 0, 1.8], lookAt: [54, 0, 1.5], pose: "reverent" },
          fitMan: { position: [56.6, 0, 0.9], lookAt: [70, 0, -0.4], pose: "walk" },
          liveGoat: { position: [54.3, 0, 1.7], lookAt: [70, 0, 0.2], pose: "walk" },
          familyA: { position: [46.5, 0, -4], lookAt: [54, 0, 1], pose: "stand" },
          familyB: { position: [48, 0, -2.5], lookAt: [54, 0, 1], pose: "stand" }
        }
      },
      {
        title: "The Priest Washes, Changes, and Offers Burnt Offerings",
        text:
          "After the goat has gone, the high priest takes off the linen, bathes, puts his usual garments on again, and returns to offer burnt offerings. The day closes with a people newly devoted to God.",
        scripture: "Leviticus 16:23-25",
        camera: [34, 7, -8.5],
        target: [25, 2.3, 0],
        focusId: "altar",
        actors: ["highPriest"],
        hold: 10200,
        actorStates: {
          highPriest: { position: [20.4, 0, -4.2], lookAt: [25, 0, 0], pose: "reverent" }
        }
      },
      {
        title: "The Camp Breathes Under Cleansing",
        text:
          "At last the camp hears the promise of the day: before the Lord, they are clean from all their sins. Leviticus 16 takes evil seriously and lifts the people out from under it. God forgives them, cleanses them, takes their sins away and restores them.",
        scripture: "Leviticus 16:30; Revelation 21:4",
        camera: [58, 7.4, 12.5],
        target: [42, 2.2, 0],
        focusId: "gate",
        actors: ["highPriest", "familyA", "familyB"],
        hold: 11200,
        actorStates: {
          highPriest: { position: [39, 0, 1.8], lookAt: [46, 0, -2], pose: "reverent" },
          familyA: { position: [46.5, 0, -4], lookAt: [39, 0, 1.8], pose: "stand" },
          familyB: { position: [48, 0, -2.5], lookAt: [39, 0, 1.8], pose: "stand" }
        }
      }
    ]
  }
};
