export const chroniclePerspectiveInfo = {
  "priest": {
    "label": "Priest's Perspective",
    "title": "The Ministering Priest",
    "text": "Spend a day with the priests as they wash, tend the fire, handle the blood and burn the incense, answerable for the people waiting outside."
  },
  "commoner": {
    "label": "Commoner's Perspective",
    "title": "The Commoner of Israel",
    "text": "Walk with ordinary Israelite families as they bring their questions, guilt, tears and offerings to the God who has opened a way back to Himself."
  }
};

const chronicleScene = (timeLabel, title, narrative, scripture) => ({ timeLabel, title, narrative, scripture });

export const chronicleStories = [
  {
    "id": "priest-daily",
    "perspective": "priest",
    "serviceType": "daily",
    "serviceLabel": "Daily Service",
    "title": "Eliab and the Morning Fire",
    "subtitle": "A young priest discovers how easily familiar service can lose its holy weight.",
    "scenes": [
      {
        "timeLabel": "Before dawn",
        "title": "The Linen Wall in the Dark",
        "narrative": "My name is Eliab. I slip out before my little boy wakes, while the camp is still washed in the blue of early morning. In the half-light, the sanctuary wall seems almost to glow. My wife once asked whether I am still afraid when I serve there. I told her I am, and that I pray I never get too comfortable.",
        "scripture": "KJV: Exodus 27:9-19; Leviticus 6:8-13."
      },
      {
        "timeLabel": "At the gate",
        "title": "Do Not Hurry Holy Things",
        "narrative": "My father served before me. At the gate he would lay a hand on my shoulder and say, \"Do not rush what is holy.\" His voice returns to me every morning. The duties grow familiar. God does not. A careless priest could teach the whole camp that sin is small and mercy costs little.",
        "scripture": "KJV: Leviticus 10:3; Hebrews 12:28."
      },
      {
        "timeLabel": "First light",
        "title": "Water for a Priest",
        "narrative": "I wash slowly at the laver. Water runs over the same fingers that will soon receive blood. My family name does not make me clean, and priestly clothing cannot wash the heart. Before I serve mercy to anyone else, the water reminds me that I live by mercy too.",
        "scripture": "KJV: Exodus 30:18-21; Hebrews 5:1-3."
      },
      {
        "timeLabel": "Morning embers",
        "title": "The Fire That Stayed Alive",
        "narrative": "The altar fire has survived the night. I stir the coals until heat presses against my face. Yesterday closed with sacrifice; this day opens the same way. While Israel sleeps, wakes, works, and fails, God keeps the sign of His provision burning in the center of the camp.",
        "scripture": "KJV: Leviticus 6:12-13; Exodus 29:38-42."
      },
      {
        "timeLabel": "Sunrise",
        "title": "The Morning Lamb",
        "narrative": "The morning lamb is led forward without noise. Nothing in its clear eyes belongs to guilt, and that is what makes the sight painful. Before anyone has argued a case or offered an excuse, the lamb already stands for the camp. God has provided a way for sinners to live.",
        "scripture": "KJV: Exodus 29:38-39; John 1:29."
      },
      {
        "timeLabel": "At the altar",
        "title": "Blood That Tells the Truth",
        "narrative": "I receive the blood and make myself look at it. It tells the truth without softening it: sin takes life. It says just as plainly that God has given a life to answer death. The guilty are safe because a substitute has been accepted. Heaven has not looked away from their guilt.",
        "scripture": "KJV: Leviticus 17:11; Romans 6:23."
      },
      {
        "timeLabel": "Rising smoke",
        "title": "A Sign Above the Camp",
        "narrative": "Smoke rises above the linen wall into the brightening sky. Somewhere outside, a child may point and ask what it means. I hope a mother answers, \"The offering has been received.\" Israel begins the morning under a mercy anyone in the tents can see.",
        "scripture": "KJV: Leviticus 1:9; Ephesians 5:2."
      },
      {
        "timeLabel": "Later morning",
        "title": "A Man at the Gate",
        "narrative": "Later, a man appears at the gate leading a goat. His eyes stay fixed on the ground. I recognize the stoop that guilt gives a person. \"I have sinned,\" he says, barely above a whisper. His wife stands beside him with a child who cannot understand why her father's voice is breaking.",
        "scripture": "KJV: Leviticus 4:27-29; Psalm 32:3-5."
      },
      {
        "timeLabel": "Confession",
        "title": "Hands on the Head",
        "narrative": "He rests his hands on the goat. The confession begins in fragments, then pours out as though a door has finally opened. The animal remains quiet beneath the burden of another person's story. God is bringing the sin into the light before it can do him any more harm.",
        "scripture": "KJV: Leviticus 4:29; Proverbs 28:13."
      },
      {
        "timeLabel": "The knife",
        "title": "No One Laughs Here",
        "narrative": "The blade falls, and the child buries her face against her mother. Everything in me wants to soften the moment, and the sanctuary will not let me. Sin wounds the innocent and costs more than the sinner imagined, and only someone who has seen that can feel how wonderful forgiveness is.",
        "scripture": "KJV: Leviticus 4:33; Isaiah 53:5."
      },
      {
        "timeLabel": "Blood ministry",
        "title": "I Go Where He Cannot",
        "narrative": "I take the blood and follow the command of God. With my finger I put it on the horns of the altar and pour the rest at its base. Later I will eat the holy portion in the sanctuary court, bearing what he could not bear for himself. The priest must carry it for him. As I serve, I remember that I am only a faint outline of the greater Priest who will carry sinners upon His own heart.",
        "scripture": "KJV: Leviticus 4:30-31; Leviticus 6:26; Leviticus 10:17; Hebrews 9:11-14."
      },
      {
        "timeLabel": "Assurance",
        "title": "You May Go in Peace",
        "narrative": "When the rite is complete, I speak the promise God has attached to it: he is forgiven and may go in peace. His face folds with relief. He came carrying what he could neither undo nor hide. He leaves because God received the substitute. For a man in his place, news like that is life given back.",
        "scripture": "KJV: Leviticus 4:31; Romans 5:1."
      },
      {
        "timeLabel": "Afterward",
        "title": "Small Hands, Heavy Work",
        "narrative": "After he goes, I look at my hands. They have been washed, yet they still tremble. I cannot renew a heart, restore the life that was taken, or erase guilt by wishing it away. Perhaps God lets priests feel their limits so we will long for the Priest who can truly finish the work.",
        "scripture": "KJV: Hebrews 7:26-28; Hebrews 10:11-14."
      },
      {
        "timeLabel": "Holy Place",
        "title": "Gold in the Quiet Room",
        "narrative": "Inside the tent, the sounds of the court fall away and the room glows softly with gold and lamplight. God's purpose goes on past pardon. He draws forgiven people near, gives them light and bread, and receives their prayers.",
        "scripture": "KJV: Exodus 26:33-35; Hebrews 9:2."
      },
      {
        "timeLabel": "Lampstand",
        "title": "A Flame for Tired Hearts",
        "narrative": "I trim a lamp whose wick has begun to smoke. A little neglect can dim the whole room. I think of mothers too exhausted to find words for prayer and men too ashamed to raise their eyes. God keeps light burning for people who have none in themselves. One day the true Light will come close enough for human hands to touch Him.",
        "scripture": "KJV: Exodus 27:20-21; John 8:12."
      },
      {
        "timeLabel": "Table",
        "title": "Bread for Every Tribe",
        "narrative": "The bread rests before the Lord, twelve loaves for twelve tribes, all remembered in His presence. I think of the hungry children scattered through the camp. The God who pardons also nourishes. A greater Bread will come, and no hungry soul who receives Him will find Him insufficient.",
        "scripture": "KJV: Leviticus 24:5-9; John 6:35."
      },
      {
        "timeLabel": "Incense",
        "title": "Prayers Made Sweet",
        "narrative": "At the golden altar, incense thickens the air. Israel has prayed today in anger, fear, grief, gratitude, and sometimes in silence because no words would come. Still the fragrance rises. God welcomes weak prayers because He has set mediation beside His throne.",
        "scripture": "KJV: Exodus 30:7-8; Revelation 8:3-4."
      },
      {
        "timeLabel": "Afternoon",
        "title": "The People Outside",
        "narrative": "When I step back into the court, faces turn toward me. The people cannot see the lamps, bread, or incense, yet they trust that the ministry inside has been carried on for them. Much of what God does for them happens where they cannot look, and they have His word for it.",
        "scripture": "KJV: Luke 1:10; Hebrews 4:14-16."
      },
      {
        "timeLabel": "Evening",
        "title": "The Second Lamb",
        "narrative": "At sunset we offer the second lamb. The day ends where it began, with a life given for the guilty. Soon children will sleep and laborers will lie down weary. Above the tents, the evening smoke seems to say that the camp is held through the night by mercy.",
        "scripture": "KJV: Exodus 29:39; Psalm 4:8."
      },
      {
        "timeLabel": "Nightfall",
        "title": "Enough for Today",
        "narrative": "I return home tired enough to feel the weight in my bones. My little boy runs to me and asks, \"Papa, did God forgive anyone today?\" I gather him into my arms. \"Yes,\" I say. \"And one day He will send the Priest and Lamb who can complete what we only show in pictures.\" He falls asleep quickly. I remain awake for a while, grateful and very small.",
        "scripture": "KJV: Hebrews 7:25; Hebrews 9:24-28."
      }
    ]
  },
  {
    "id": "priest-atonement",
    "perspective": "priest",
    "serviceType": "atonement",
    "serviceLabel": "Day of Atonement",
    "title": "Shalem Behind the Veil",
    "subtitle": "A high priest trembles beneath the mercy of God.",
    "scenes": [
      {
        "timeLabel": "Night before",
        "title": "A Sleepless Tent",
        "narrative": "My name is Shalem. The camp has gone quiet, but sleep will not come to me. My wife hears me turn again. \"Are you afraid?\" she asks. I tell her the truth. Tomorrow I must enter where no man walks casually and stand for all Israel. Yet I need mercy as surely as the youngest child beyond the gate.",
        "scripture": "KJV: Leviticus 16:2-6; Hebrews 5:1-3."
      },
      {
        "timeLabel": "Before sunrise",
        "title": "Plain Linen",
        "narrative": "Today the plain linen goes on first, next to my body, and over it the robe, the ephod and the breastplate with Israel's names. The linen searches me. Before the Holy One, office and beauty cannot carry a man. He comes low, through the mercy God has provided.",
        "scripture": "KJV: Leviticus 16:4; Philippians 2:5-8."
      },
      {
        "timeLabel": "Washing",
        "title": "Cold Water and Prayer",
        "narrative": "The water is cold enough to make me catch my breath. I bathe carefully while a younger priest watches in silence. I can almost hear his question: if the high priest trembles, where can anyone find hope? The only answer I have is the God who appointed the sacrifice and the cleansing.",
        "scripture": "KJV: Leviticus 16:4; Psalm 24:3-4."
      },
      {
        "timeLabel": "For my house",
        "title": "My Own Offering",
        "narrative": "The bull is brought for my household and me. As I look at it, memories come: impatience at home, pride hidden beneath sacred clothing, prayers spoken while the mind wandered elsewhere. I cannot carry Israel before God until I have first stood beneath mercy myself.",
        "scripture": "KJV: Leviticus 16:6, 11; Hebrews 7:27."
      },
      {
        "timeLabel": "Blood bowl",
        "title": "The Vessel in My Hands",
        "narrative": "The blood lies dark and warm in the bowl, and I grip the vessel more tightly than I mean to. It is life poured out, and I hold it that way. A priest who forgets that is unfit to serve. Sin has brought death, yet God has made the blood of another speak on behalf of the guilty.",
        "scripture": "KJV: Leviticus 17:11; Hebrews 9:7."
      },
      {
        "timeLabel": "The goats",
        "title": "Two Animals, One Heavy Lesson",
        "narrative": "The two goats stand before the Lord. One will be slain; the other will be led away. Near the court, a boy asks his father why both are needed. The man bends down and answers, \"Because God intends to remove what He has forgiven.\" I carry that sentence into the rest of the day.",
        "scripture": "KJV: Leviticus 16:7-10; Psalm 103:12."
      },
      {
        "timeLabel": "Incense",
        "title": "A Cloud to Live In",
        "narrative": "I fill the censer with coals and take the incense in both hands. Soon the fragrance rises thick around me, forming the cloud God commanded for my protection. Knowing that He provided it steadies my breathing. Even at His throne, the Lord remembers that we are dust.",
        "scripture": "KJV: Leviticus 16:12-13; Psalm 103:13-14."
      },
      {
        "timeLabel": "The veil",
        "title": "The Curtain Before Me",
        "narrative": "The inner curtain hangs motionless in the dim light, its blue, purple, scarlet, and white threads bright against the shadows. I reach toward it, then pause. Beyond it stand the ark, the law, and the mercy seat. I have no strength equal to that room. Only God's command and compassion carry me forward.",
        "scripture": "KJV: Exodus 26:31-34; Hebrews 9:3-5."
      },
      {
        "timeLabel": "Inside",
        "title": "The Silence of Gold",
        "narrative": "I pass through the veil. The room is small, yet it feels wider than the wilderness outside. Before me is the ark, with the law beneath and the mercy seat above. Here blood will speak where law has been broken. What holds me upright is obedience, and grace.",
        "scripture": "KJV: Exodus 25:21-22; Hebrews 9:4-5."
      },
      {
        "timeLabel": "Sprinkling",
        "title": "Blood Before the Mercy Seat",
        "narrative": "I sprinkle the bull's blood exactly as commanded. Each drop seems to say that sin is real and God's law is holy, and that mercy has found a righteous way through. God already knows Israel's history. Here He shows how He can cleanse His people without pretending evil never mattered.",
        "scripture": "KJV: Leviticus 16:14; Daniel 7:9-10."
      },
      {
        "timeLabel": "For the Lord",
        "title": "The Goat That Dies",
        "narrative": "With the bull's blood now before the mercy seat, I come out and the goat chosen for the Lord is slain. The watching people become completely still. Even the children seem to sense that this death concerns the whole camp. I carry its blood within the veil and sprinkle it as I did the bull's. No excuse will stand before that judgment, only the life God accepts.",
        "scripture": "KJV: Leviticus 16:15-16; Romans 3:24-26."
      },
      {
        "timeLabel": "The record",
        "title": "What the Sanctuary Has Carried",
        "narrative": "Throughout the year I have watched forgiven worshipers walk home with lighter faces. Their pardon was real. Yet the sanctuary carried the history of those confessed sins, and today God deals with what His dwelling has borne.",
        "scripture": "KJV: Leviticus 16:16; Daniel 8:14."
      },
      {
        "timeLabel": "Coming out",
        "title": "Still Alive",
        "narrative": "When I step back through the veil, strength drains from my legs. I am still alive. The congregation cannot see me yet, but I can feel the weight of their waiting. I want to reach every anxious mother and frightened child with the news that God has not cast His people away.",
        "scripture": "KJV: Leviticus 16:17; Hebrews 9:8."
      },
      {
        "timeLabel": "The altar",
        "title": "Mercy Cleans Its Own House",
        "narrative": "I place the blood on the altar's horns. All year this altar has heard the sobs and confessions of sinners; now it too is cleansed. God is setting His dwelling right because He wants to live among His people with no sin standing between them.",
        "scripture": "KJV: Leviticus 16:18-19; Revelation 21:3."
      },
      {
        "timeLabel": "The live goat",
        "title": "Both Hands",
        "narrative": "The live goat is brought, and I rest both hands on its head. As I name Israel's iniquities, transgressions, and sins, the words feel almost too heavy to speak. I mean every word. The Lord is showing the camp that what sacrificial blood has answered will not remain forever in His house.",
        "scripture": "KJV: Leviticus 16:20-21; Micah 7:19."
      },
      {
        "timeLabel": "Away from camp",
        "title": "The Goat Disappears",
        "narrative": "The appointed man begins the long walk toward the wilderness. Children rise on their toes; parents shade their eyes. The goat becomes a speck and then disappears into the desert. \"Will it come back?\" a little girl asks. \"No,\" her father says. The answer seems to let the entire camp breathe.",
        "scripture": "KJV: Leviticus 16:22; Psalm 103:12."
      },
      {
        "timeLabel": "The people",
        "title": "Tears Without Terror",
        "narrative": "Tears move through the people, and they are tears of relief. Their fear has been answered. The service has made sin look as terrible as it is, and God more wonderful than we had dared to hope. He has provided sacrifice, priesthood, cleansing, and removal.",
        "scripture": "KJV: Leviticus 16:30; Romans 8:33-34."
      },
      {
        "timeLabel": "Garments changed",
        "title": "Beauty After Cleansing",
        "narrative": "In the tent I lay aside the linen I wore next to my body, bathe, and dress again for the rest of the day's service. The garments of glory feel different after the day behind the veil. I know more clearly than ever that they cannot make me worthy. God clothes weak people for service once His cleansing work is done.",
        "scripture": "KJV: Leviticus 16:23-24; Revelation 19:8."
      },
      {
        "timeLabel": "Blessing",
        "title": "Hands Over Israel",
        "narrative": "I raise my hands over Israel, and my voice trembles as I speak the blessing. I am no savior; I can only bear witness. The Lord is the One who blesses, keeps, and turns His face toward His people. They will go home in peace. Mercy carried this day, and my strength had little to do with it.",
        "scripture": "KJV: Numbers 6:24-26; Hebrews 9:13-14."
      },
      {
        "timeLabel": "Night",
        "title": "Waiting for the Last Day",
        "narrative": "After sunset I sit outside my tent beneath a sky that seems newly washed. Yet I know how soon sin will appear again among us. My heart reaches beyond this yearly service toward the true High Priest and the final cleansing, and toward a world where no child will ever need to ask why blood must be shed.",
        "scripture": "KJV: Hebrews 9:23-28; Revelation 21:3-4."
      }
    ]
  },
  {
    "id": "commoner-daily",
    "perspective": "commoner",
    "serviceType": "daily",
    "serviceLabel": "Daily Service",
    "title": "Liora at the Gate",
    "subtitle": "A family learns how costly forgiveness is, and how gently God provides it.",
    "scenes": [
      {
        "timeLabel": "Morning",
        "title": "The Secret in My Hand",
        "narrative": "My name is Liora. I took a small bronze pin from our neighbor because sunlight flashed across it. In my hand it seemed like almost nothing. By the next morning, it felt heavier than a stone. I pushed it beneath my sleeping mat, but there was nowhere inside me where I could hide it.",
        "scripture": "KJV: Psalm 32:3-5; Leviticus 5:5."
      },
      {
        "timeLabel": "At home",
        "title": "Mama Knows",
        "narrative": "Mama found me crying before anyone had eaten. She sat down beside me without pressing for an answer and waited until I could speak. When the whole story came out, tears filled her eyes too. \"Sin never hurts only the person who does it,\" she said. \"But the Lord has made a way for hidden things to come into the light.\"",
        "scripture": "KJV: Proverbs 28:13; 1 John 1:9."
      },
      {
        "timeLabel": "The fold",
        "title": "Not That Ram",
        "narrative": "Papa went to the fold and chose a young ram without blemish that often followed my brother around. \"A guilt offering,\" he said, \"because you took what belonged to another.\" \"Please, not that one,\" I said. He knelt until we were eye to eye. \"This is why sin brings sorrow,\" he answered. \"The innocent teaches us what guilt truly costs.\"",
        "scripture": "KJV: Leviticus 6:1-7; Isaiah 53:6."
      },
      {
        "timeLabel": "The walk",
        "title": "No One Scolds the Ram",
        "narrative": "The ram pulled against the rope as we walked, stopping once to smell a dry bush. My brother reached out to stroke it, remembered where we were going, and drew his hand back. Nobody could be angry with the ram. It had done nothing wrong.",
        "scripture": "KJV: Leviticus 1:3-4; 1 Peter 1:18-19."
      },
      {
        "timeLabel": "The gate",
        "title": "A Door for Guilty People",
        "narrative": "The gate curtain of blue, purple, scarlet and white stirred in the wind. I had imagined it would seem angry when I arrived, but it stood open. Mama tightened her hand around mine. \"God does not open the way because sin is harmless,\" she said. \"He opens it because He is merciful.\"",
        "scripture": "KJV: Exodus 27:16; John 10:9."
      },
      {
        "timeLabel": "Waiting",
        "title": "Not Alone",
        "narrative": "Other people waited near the court. One man held two birds. A weary woman carried a child against her shoulder. Until then, I had thought I was the only person in the camp with something hidden. At the sanctuary I learned that every family needs mercy, and God does not turn needy people away.",
        "scripture": "KJV: Leviticus 5:7; Romans 3:23-24."
      },
      {
        "timeLabel": "Hands",
        "title": "Telling the Truth",
        "narrative": "Papa covered my hand with his and helped me rest it on the ram's head. The wool was warm beneath my fingers. I said aloud what I had done. The words were bitter, but once they were spoken, breath came more freely. Hiding had made my world narrow. Confession brought me to the place where mercy could meet me.",
        "scripture": "KJV: Numbers 5:6-7; Psalm 32:5."
      },
      {
        "timeLabel": "Transfer",
        "title": "The Ram Stood Still",
        "narrative": "The ram remained quiet under my hand. It knew nothing of my secret, yet it now bore the sign of my guilt. I cried harder, and Papa let me. \"Do not forget this,\" he whispered. \"The one who stands in your place is innocent. That is why forgiveness can break your heart and heal it at the same time.\"",
        "scripture": "KJV: Leviticus 6:6-7; 2 Corinthians 5:21."
      },
      {
        "timeLabel": "Death",
        "title": "When I Understood a Little",
        "narrative": "When the knife was raised, I turned away, but I could not close my ears. My legs trembled. Yesterday the bronze pin had seemed so small. Now I understood that no sin remains small when its cost falls on the innocent. The ram died, and my heart learned what explanations had never taught it.",
        "scripture": "KJV: Leviticus 7:2; Romans 6:23."
      },
      {
        "timeLabel": "Blood",
        "title": "Life for Life",
        "narrative": "The priest received the blood. It was not beautiful to look at, but Papa told me it was precious because life is in the blood. I gripped the pin and wished with all my strength that I could undo yesterday. I could not. Yet God had accepted a life where my guilt had stood.",
        "scripture": "KJV: Leviticus 17:11; Ephesians 1:7."
      },
      {
        "timeLabel": "The priest",
        "title": "Someone Went Near for Me",
        "narrative": "The priest took the blood farther than I was allowed to go. I followed him with my eyes until distance stopped me. I remained outside, but the ministry continued for me. Years later I would understand that the whole scene was teaching us to trust a greater Priest who could carry sinners into the very presence of God.",
        "scripture": "KJV: Leviticus 7:1-7; Hebrews 9:12."
      },
      {
        "timeLabel": "Smoke",
        "title": "A Smell I Remembered",
        "narrative": "Smoke climbed from the altar. I had expected it to smell only of sadness, but to me it also smelled like the end of secrecy. Mama dried my face. \"The offering has been accepted,\" she said. The ram was gone, and somehow hope had drawn closer.",
        "scripture": "KJV: Leviticus 7:5; Psalm 51:17."
      },
      {
        "timeLabel": "Forgiven",
        "title": "The Word That Opened My Chest",
        "narrative": "The priest spoke gently: \"The Lord has provided atonement.\" I did not understand every part of his sentence, but I understood the kindness in his face. Nobody was driving me away as a thief. I was being sent home forgiven, and told to set right what I had damaged.",
        "scripture": "KJV: Leviticus 6:7; Romans 5:1."
      },
      {
        "timeLabel": "Restitution",
        "title": "Returning the Pin",
        "narrative": "We went directly to our neighbor. My hand shook as I returned the pin, and Papa added a fifth of its worth, as the law required. The neighbor looked at me for a long time before accepting it. Repairing the wrong was painful, but mercy had made me brave enough to do it.",
        "scripture": "KJV: Leviticus 6:1-5; Numbers 5:6-7."
      },
      {
        "timeLabel": "Questions",
        "title": "My Brother Asks Why",
        "narrative": "On the road home, my brother asked, \"Was the ram angry with Liora?\" Papa stopped and answered carefully. \"No. It did not choose her wrong. God used its innocence to show that another can carry what the guilty person cannot.\" My brother reached for my hand and held it the rest of the way.",
        "scripture": "KJV: Isaiah 53:7; John 1:29."
      },
      {
        "timeLabel": "Afternoon",
        "title": "The Mat Feels Different",
        "narrative": "Back in our tent, the empty place beneath my sleeping mat kept drawing my eyes. The secret was no longer there. I still hurt when I remembered the ram, but it was a clean ache now. Guilt had made me afraid of being known. Forgiveness let me sit among my family without hiding.",
        "scripture": "KJV: Psalm 32:1; Romans 8:1."
      },
      {
        "timeLabel": "Evening smoke",
        "title": "Mercy for the Whole Camp",
        "narrative": "At sunset, smoke from the evening offering rose beyond the tents. Papa lifted me high enough to see it. \"That is for all Israel,\" he said. I laid my head on his shoulder. The God who had met one guilty child was holding the entire camp beneath His mercy.",
        "scripture": "KJV: Exodus 29:38-42; Lamentations 3:22-23."
      },
      {
        "timeLabel": "Night",
        "title": "Safe Enough to Sleep",
        "narrative": "That night Mama tucked the blanket around me. \"Will I always remember the ram?\" I asked. She brushed my hair away from my eyes. \"I hope you remember,\" she said, \"but remember most of all why the Lord provided it. He wanted you to come near instead of running away.\"",
        "scripture": "KJV: Psalm 4:8; Psalm 103:11-12."
      },
      {
        "timeLabel": "Dreaming",
        "title": "A Better Lamb",
        "narrative": "As sleep came, I wondered whether God would one day provide a sacrifice so great that no other ram or lamb would ever have to die. I did not know the Savior's name, but the sanctuary had planted the hope in me: God Himself would provide the Lamb.",
        "scripture": "KJV: John 1:29; Revelation 5:12."
      },
      {
        "timeLabel": "Morning after",
        "title": "Light in the Tent",
        "narrative": "The next morning our tent was full of ordinary sounds: grain grinding, my brother humming, Mama laughing at something Papa said. Ordinary life felt newly precious. Sin had locked me inside fear; mercy had opened the door, and I stepped into the day forgiven.",
        "scripture": "KJV: 2 Corinthians 5:17; Psalm 116:7."
      }
    ]
  },
  {
    "id": "commoner-atonement",
    "perspective": "commoner",
    "serviceType": "atonement",
    "serviceLabel": "Day of Atonement",
    "title": "Noam and the Silent Camp",
    "subtitle": "A family waits through the solemn day and learns that forgiven sin will not remain forever.",
    "scenes": [
      {
        "timeLabel": "Before sunrise",
        "title": "No Breakfast Fire",
        "narrative": "My name is Noam. Most mornings our tent smells of warm bread, but today no cooking fire has been lit. Even my little sister speaks in a whisper. Papa says this is the Day of Atonement, when Israel remembers that sin cannot be allowed to live forever among the people of God.",
        "scripture": "KJV: Leviticus 16:29-31; Leviticus 23:27."
      },
      {
        "timeLabel": "Inside the tent",
        "title": "The Family Talks Low",
        "narrative": "We sit together on the woven mat while Mama asks whether anything needs to be confessed. At first the tent is silent. Then my sister admits she held on to anger, and I tell them how I mocked a smaller boy. Papa closes his eyes. \"The Lord already knows,\" he says. \"We confess because it is time for hiding to end.\"",
        "scripture": "KJV: Psalm 139:23-24; 1 John 1:9."
      },
      {
        "timeLabel": "Papa prays",
        "title": "Even Grown Men Need Mercy",
        "narrative": "Papa prays for each of us and then begins to confess his own harshness and pride. His voice breaks, and I stare at him. I had thought strength meant never appearing weak. That morning I learned something better: strong people need mercy too, and a home becomes safer when truth can be spoken without fear.",
        "scripture": "KJV: Psalm 130:3-4; James 5:16."
      },
      {
        "timeLabel": "The quiet camp",
        "title": "Walking Without Songs",
        "narrative": "We join other families walking toward the sanctuary. No one sings or bargains; only the sound of many feet moves through the sand. Ahead, the white court wall comes into view. I think of all the offerings carried there during the year. Worshipers returned home forgiven, while the sanctuary held their cases until this day of cleansing.",
        "scripture": "KJV: Leviticus 16:16; Daniel 8:14."
      },
      {
        "timeLabel": "The high priest",
        "title": "Plain Clothes for a Holy Day",
        "narrative": "The high priest appears, and Mama leans close and tells me that under his robes today he wears plain linen. \"Today even the high priest comes low,\" she says. Something inside me grows still. No one enters God's presence by showing how great he is.",
        "scripture": "KJV: Leviticus 16:4; Hebrews 5:1-3."
      },
      {
        "timeLabel": "His offering",
        "title": "The Priest Is Not the Savior",
        "narrative": "A bull is offered for the high priest and his household. \"Does he need mercy too?\" I whisper. Papa nods. \"Yes. That is why every earthly priest points beyond himself to Someone greater.\" The thought stays with me: priests may serve the plan, but only God can save.",
        "scripture": "KJV: Leviticus 16:6, 11; Hebrews 7:27."
      },
      {
        "timeLabel": "Two goats",
        "title": "One for Death, One for Away",
        "narrative": "Two goats are brought before the Lord and the lots are cast, one for the Lord and one for Azazel. My sister asks which goat is fortunate. Papa shakes his head. \"This is not chance,\" he says. \"God is teaching us that sin must be atoned for and then taken away.\"",
        "scripture": "KJV: Leviticus 16:7-10; Psalm 103:12."
      },
      {
        "timeLabel": "The first goat",
        "title": "For All of Us",
        "narrative": "The goat chosen for the Lord is slain, and silence settles over everyone. I remember how proud I felt when the other children laughed at the boy I mocked. Yesterday it seemed clever. In the shadow of the sacrifice, it looks cruel. The blood is for the whole camp because mercy is needed by us all.",
        "scripture": "KJV: Leviticus 16:15; Isaiah 53:6."
      },
      {
        "timeLabel": "The priest disappears",
        "title": "Behind the Curtain",
        "narrative": "The high priest disappears inside the tent and beyond the curtain. I rise on my toes, trying to see, until Mama draws me back. We cannot follow him or help with the work. We can only wait because God has promised that ministry is taking place beyond our sight.",
        "scripture": "KJV: Leviticus 16:17; Hebrews 9:24."
      },
      {
        "timeLabel": "Waiting",
        "title": "The Long Quiet",
        "narrative": "The silence becomes heavy enough to make every memory louder. Mean words, neglected duties, secret pride: things I had packed away in the mind begin to surface. It feels as though a chest has been opened after I had sat on the lid for months. I want it emptied, but I know I cannot empty it myself.",
        "scripture": "KJV: Jeremiah 17:9; Romans 3:19."
      },
      {
        "timeLabel": "Mama holds my hand",
        "title": "Still While Mercy Works",
        "narrative": "Mama takes my hand. \"Is the high priest safe?\" my sister asks. \"The Lord is merciful,\" Mama answers. We remain still. That day I learn that faith sometimes looks like waiting, trusting the work God has commanded when there is nothing our own hands can add.",
        "scripture": "KJV: Exodus 14:13; Hebrews 10:19-22."
      },
      {
        "timeLabel": "The mercy seat",
        "title": "Papa Explains the Ark",
        "narrative": "Papa kneels beside us and explains the ark: God's law inside, the mercy seat above it. \"Blood is sprinkled there,\" he says. \"Mercy does not throw the law away; it answers the broken law through a life given.\" In my mind I see red drops before gold and begin to understand why forgiveness can be both merciful and right.",
        "scripture": "KJV: Exodus 25:21-22; Romans 3:25-26."
      },
      {
        "timeLabel": "Cleansing",
        "title": "God Finishes What Forgiveness Began",
        "narrative": "Papa tells us the sanctuary is being cleansed. \"But weren't the people already forgiven?\" I ask. \"Yes,\" he says. \"Their forgiveness was real. Today God shows that the sins He has forgiven will not remain forever. He is carrying the story toward a clean ending.\"",
        "scripture": "KJV: Leviticus 16:16; Acts 3:19."
      },
      {
        "timeLabel": "Return",
        "title": "He Comes Out Alive",
        "narrative": "At last the high priest comes out. The whole congregation seems to exhale together, like wind moving through the camp. My sister lets out a small laugh, then covers her mouth because the day is still solemn. I feel the laugh inside me too. The priest is alive, so the blood has been accepted, and we still have hope.",
        "scripture": "KJV: Leviticus 16:20; Hebrews 9:12."
      },
      {
        "timeLabel": "The altar",
        "title": "Even Mercy Places Are Cleansed",
        "narrative": "Blood is applied to cleanse the altar, and the sight puzzles me. This is where sinners have found help all year; why would it need cleansing? Papa explains, \"The altar has carried the ministry of our confessed sins. God is showing that His whole dwelling will be made clean.\" I look at the sanctuary and begin to long for that kind of world.",
        "scripture": "KJV: Leviticus 16:18-19; Revelation 21:27."
      },
      {
        "timeLabel": "The live goat",
        "title": "All the Names of Sin",
        "narrative": "The live goat is brought forward. The high priest places both hands on its head and confesses over it. I cannot hear every word, but I know some of those sins belong to me. My chest tightens as they are named, then loosens. What is brought fully into the open can now be carried away.",
        "scripture": "KJV: Leviticus 16:21; Micah 7:19."
      },
      {
        "timeLabel": "Into the desert",
        "title": "Will It Come Back?",
        "narrative": "The goat is led toward the wilderness. My sister asks before anyone else can: \"Will it come back?\" Papa answers, \"No.\" I watch until the animal becomes a dark speck and then disappears. For the first time that day, the empty desert seems kind.",
        "scripture": "KJV: Leviticus 16:22; Psalm 103:12."
      },
      {
        "timeLabel": "Relief",
        "title": "The Camp Breathes",
        "narrative": "People begin to stir and whisper. Some weep; others hold each other without speaking. I feel as tired as if I had carried water across the camp, yet strangely light. The day has shown me how ugly sin is and how much more beautiful is the God who removes it.",
        "scripture": "KJV: Leviticus 16:30; Romans 8:33-34."
      },
      {
        "timeLabel": "Evening meal",
        "title": "Bread After Silence",
        "narrative": "When the solemn hours are over, Mama lights the cooking fire. The smell of bread returns like a promise. We eat slowly, still carrying the weight of the day. Then flour appears on my sister's cheek, and Papa laughs softly for the first time all day.",
        "scripture": "KJV: Leviticus 23:32; Psalm 30:5."
      },
      {
        "timeLabel": "Night",
        "title": "A World Without the Burden",
        "narrative": "That night I lie awake imagining a camp with no stolen goods, cruel laughter, angry fathers, frightened children, or animals led away to die. Papa says a day is coming when God will live with His people and nothing unclean will remain. I fall asleep wanting that world more than anything I have ever wanted.",
        "scripture": "KJV: Revelation 21:3-4; Hebrews 9:28."
      }
    ]
  }
];

export const chronicleCompanionNotes = {
  "priest-daily": [
    { promise: "Before Eliab can earn or accomplish anything, the day is already framed by God's mercy.", meaning: "The courtyard invites sinners near, but its ordered entrance teaches them to approach with reverence." },
    { promise: "Holy fear is healthy when it keeps the heart tender toward God.", meaning: "Priestly routines were meant to keep wonder alive in sacred service." },
    { promise: "The person who serves grace must remember that he also lives beneath it.", meaning: "At the laver, priests received cleansing before they ministered on behalf of anyone else." },
    { promise: "The altar fire survives the night because God's mercy does not go dark when the camp sleeps.", meaning: "Its fire, never allowed to go out, stood for God's continuing provision of atonement and covenant care." },
    { promise: "God provides the substitute before the sinner has found the words to explain the guilt.", meaning: "The morning lamb placed the entire camp beneath grace and pointed beyond itself to Christ." },
    { promise: "Blood tells the hard truth that sin kills, and the hopeful truth that a life has been given for the guilty.", meaning: "The blood ministry grounded forgiveness in a surrendered life standing in the sinner's place." },
    { promise: "Because the offering is accepted, Israel wakes beneath the kindness of God.", meaning: "The rising smoke showed that God had received the sacrifice." },
    { promise: "Guilty people are not chased from the gate; God has made a place where their burden can be brought.", meaning: "Personal offerings carried individual guilt into the process of confession, sacrifice, and atonement." },
    { promise: "Confession is truth spoken in hope, and it is where hidden sin finally meets mercy.", meaning: "The hand laid on the victim expressed identification, transfer, and genuine repentance." },
    { promise: "God makes the cost of sin visible so grace will never be mistaken for indifference.", meaning: "The substitute's death shows that forgiveness answers actual guilt with an actual life." },
    { promise: "When the worshiper can go no farther, the appointed mediator continues on his behalf.", meaning: "The priest's blood ministry taught representation and anticipated Christ's work in heaven." },
    { promise: "Peace rests on what God has accepted. Nobody can talk himself out of guilt.", meaning: "The worshiper leaves forgiven because sacrifice and priestly ministry have fulfilled God's word." },
    { promise: "Eliab's limitations awaken hope for a Priest greater than any son of Aaron.", meaning: "Earthly priests were signs, and their weakness kept pointing past them to the Savior." },
    { promise: "God does not leave forgiven people at the gate; He draws them into light, nourishment, and prayer.", meaning: "The Holy Place reveals grace sustaining the life it has already pardoned." },
    { promise: "Christ supplies light to people who cannot kindle spiritual life from within themselves.", meaning: "The lampstand pictured the Spirit's light and a witness meant to keep shining." },
    { promise: "The God who pardons His people also feeds them with the bread of life.", meaning: "The bread of the Presence kept all Israel represented and nourished before the Lord." },
    { promise: "Even halting prayers are welcomed because mediation stands near the throne.", meaning: "Incense taught that prayer is received through what God provides, however poorly it is spoken." },
    { promise: "God continues working for His people in places their eyes cannot enter.", meaning: "The hidden ministry trained Israel to trust the priest who represented them." },
    { promise: "The evening closes beneath the same mercy that opened the morning.", meaning: "Morning and evening sacrifice placed the whole rhythm of Israel's day within atonement." },
    { promise: "A weary earthly priest can rest in the promise that the true Priest and Lamb will complete the work.", meaning: "Every part of the daily ministry reached forward to Christ's complete sacrifice and living intercession." }
  ],
  "priest-atonement": [
    { promise: "The high priest's fear becomes faith only when he rests his weight on God's mercy.", meaning: "The Day of Atonement opens with human need standing before divine provision." },
    { promise: "Near God's throne, humble dependence is the safest place to stand.", meaning: "The plain linen next to the high priest's body taught cleansing and dependence, while the garments of glory over it carried Israel's names." },
    { promise: "Israel's hope rested in the God who opened the way.", meaning: "The bath before service showed that entrance into holy space required cleansing appointed by God." },
    { promise: "Before the priest can serve sinners, he must confess his own need for mercy.", meaning: "The bull offered for the priest exposed the need and imperfection of every earthly mediator." },
    { promise: "Where human worth cannot speak, the life poured out in blood can.", meaning: "Blood carried the meaning of atonement into the sanctuary's most solemn ministry." },
    { promise: "God's purpose reaches beyond pardon to the complete departure of sin.", meaning: "Together, the two goats pictured atonement made and sin finally removed." },
    { promise: "God Himself provides the covering cloud for the servant who approaches in weakness.", meaning: "Incense shielded the high priest and pictured mediation in the presence of the throne." },
    { promise: "The veil inspires fear, yet God has not left His people without an appointed way through.", meaning: "The inner curtain guarded access to the place of God's throne and covenant law." },
    { promise: "At the heart of holiness, the mercy seat rests above the law humanity has broken.", meaning: "Ark and mercy seat hold together God's justice, covenant, and saving presence." },
    { promise: "God brings the truth into the open so that His mercy can be seen to be righteous.", meaning: "Blood before the mercy seat joined cleansing, judgment, and vindication in one scene." },
    { promise: "Before the court of heaven, only an accepted life answers for the guilty.", meaning: "The goat chosen for the Lord supplied the sacrificial blood used in sanctuary cleansing." },
    { promise: "Pardon is moving toward a clean conclusion, and sin will not be stored up forever.", meaning: "The sanctuary carried the record associated with confessed sin until the annual cleansing." },
    { promise: "The high priest's return alive assures the congregation that God has not rejected them.", meaning: "His emergence from the tent gives the waiting people visible reassurance." },
    { promise: "God intends His dwelling with humanity to be free from every trace of sin.", meaning: "The cleansing of the altar showed that the sanctuary's own burden had to be resolved." },
    { promise: "What sacrificial blood has answered will not remain forever in God's house.", meaning: "Confession over the live goat made the transfer of sin for removal visible to the camp." },
    { promise: "What God carries away must not be welcomed back into the life.", meaning: "The goat disappearing into the wilderness pictured sin leaving the camp." },
    { promise: "When mercy has answered fear, even the deepest tears can turn into relief.", meaning: "For the congregation, cleansing was both solemn judgment and gracious release." },
    { promise: "Once the cleansing is complete, God clothes His servant again for service.", meaning: "When the atoning ministry was finished, the high priest bathed and dressed again, and the change pictured restoration." },
    { promise: "The priest only announces a blessing that comes from God.", meaning: "The priestly blessing declared God's favor over a people who had passed through atonement and cleansing." },
    { promise: "The true High Priest will end the need for sacrificial blood and bring His people home cleansed.", meaning: "The yearly service looked ahead to Christ's closing work of sanctuary cleansing." }
  ],
  "commoner-daily": [
    { promise: "The secret that grows heavy in the heart can still be carried to the place where mercy waits.", meaning: "Personal guilt begins to loosen its grip when it moves toward confession and sacrifice." },
    { promise: "God's way home allows sinners to speak the truth without being destroyed by it.", meaning: "Confession restores honesty before God and begins restoring honesty with the person who was harmed." },
    { promise: "The innocent substitute reveals both the grief sin causes and the tenderness of God's provision.", meaning: "The unblemished victim symbolically bore the guilt of the repentant worshiper." },
    { promise: "The ram's innocence teaches the conscience what the stolen object never could.", meaning: "The walk to the sanctuary turns the cost of sin from an idea into a personal reality." },
    { promise: "The open gate announces mercy before the sinner feels deserving of it.", meaning: "The entrance marked the one way God had appointed into the court of atonement." },
    { promise: "At the sanctuary, no guilty person discovers that his family alone needs grace.", meaning: "Many kinds of sorrow and guilt gather within the same gracious court." },
    { promise: "Confession opens a heart that secrecy had cramped and darkened.", meaning: "Resting the hand on the victim while naming the wrong joined repentance to symbolic transfer." },
    { promise: "The innocent substitute stands quietly in the place the guilty person cannot safely occupy.", meaning: "Substitution shows that forgiveness is at once costly and compassionate." },
    { promise: "Mercy first hurts by telling the truth, then heals by providing another life.", meaning: "The victim's death revealed both the wages of sin and the answer God supplied." },
    { promise: "A life is given at the very place where guilt had stood.", meaning: "Because the life is in the blood, God appointed it as the means of sacrificial atonement." },
    { promise: "Mercy can continue acting for the sinner after the sinner has reached the limit of approach.", meaning: "The priest carried the sacrifice forward within the order God had established." },
    { promise: "Once God accepts the offering, even the altar's smoke can speak of hope.", meaning: "The burning on the altar signaled that the sacrifice had been received." },
    { promise: "A forgiven child returns home to live in the truth, no longer afraid.", meaning: "Atonement gives assurance and calls the forgiven person into a changed life." },
    { promise: "Mercy supplies the courage required to repair what sin has damaged.", meaning: "Restitution shows that forgiveness reaches relationships as well as the conscience." },
    { promise: "A child's difficult question can become the beginning of understanding substitution.", meaning: "Families help the next generation grasp grace by explaining what the sanctuary rite means." },
    { promise: "When secrecy ends, the home can become a safe place again.", meaning: "Forgiveness restores belonging without pretending the wrong was unimportant." },
    { promise: "The mercy that reaches one child is the same mercy surrounding the entire camp.", meaning: "The evening lamb placed corporate grace around the whole community of Israel." },
    { promise: "Remembering the ram protects the heart from treating forgiveness cheaply.", meaning: "After the worshiper returns home, the sacrifice continues shaping conscience and gratitude." },
    { promise: "God's promise moves toward a greater Lamb who will bring the long age of animal sacrifice to its goal.", meaning: "The continual offering pointed forward to Jesus, the Lamb of God." },
    { promise: "Forgiveness gives ordinary life back as something precious again.", meaning: "Atonement returns the worshiper to daily life with peace and assurance." }
  ],
  "commoner-atonement": [
    { promise: "The silent day proclaims that sin will not always remain among God's people.", meaning: "The Day of Atonement called Israel into sacred rest, honest self-examination, and hope." },
    { promise: "God is safe enough for an entire family to stop hiding.", meaning: "Humbling the soul included bringing concealed wrong into honest confession before God." },
    { promise: "Mercy is needed by fathers and children, leaders and ordinary people alike.", meaning: "The whole household stands in need of God, not only the person whose failure is most visible." },
    { promise: "God carries the history of forgiven sin toward cleansing.", meaning: "The sanctuary's accumulated record explains why a yearly work of cleansing was necessary." },
    { promise: "Nobody opens God's presence by display; every person comes by mercy.", meaning: "The plain linen the high priest wore next to his body expressed humility on the annual cleansing day." },
    { promise: "Every earthly priest points beyond himself to the One who is truly able to save.", meaning: "The priest's own offering revealed the limits of all human mediation." },
    { promise: "God has provided an answer both for guilt's penalty and for sin's final removal.", meaning: "The two goats pictured sacrificial atonement and the ultimate banishment of sin." },
    { promise: "The blood is offered for the whole camp because mercy is needed by everyone.", meaning: "The goat chosen for the Lord supplied the blood used to cleanse people and sanctuary." },
    { promise: "God's saving ministry continues even when worried eyes can no longer follow it.", meaning: "The high priest's hidden work trained Israel to trust the mediator God had appointed." },
    { promise: "The burden we cannot empty from ourselves can still be opened in God's presence.", meaning: "The long wait exposes the weight of sin and awakens the desire for cleansing." },
    { promise: "Waiting can itself be an act of faith when mercy is working beyond sight.", meaning: "The people remain outside while the priest carries out the central atoning ministry." },
    { promise: "Mercy answers the broken law's claims through a life given, and the law still stands.", meaning: "The ark brings together the covenant law and the mercy seat placed above it." },
    { promise: "God carries forgiveness forward until the work it began is complete.", meaning: "The cleansing service promised that sin's record would not remain forever." },
    { promise: "When the priest returns alive, hope moves through the waiting congregation.", meaning: "His return signals that the ministry within the veil has been accepted." },
    { promise: "God's purpose is a clean dwelling with His people, where consciences are relieved for good.", meaning: "The cleansing of the altar extended the atoning work to the sanctuary itself." },
    { promise: "Sin is named fully because God intends to send it away.", meaning: "The live goat received the confessed sins so they could be removed from the camp." },
    { promise: "What God has sent away should never be invited back into the heart.", meaning: "The goat's journey into the wilderness dramatized final separation from confessed sin." },
    { promise: "Relief becomes holy when it follows truth, judgment, and cleansing.", meaning: "The camp's release held judgment, mercy, and assurance together." },
    { promise: "Once cleansing has done its work, joy can return without denial.", meaning: "As the solemn day ends, ordinary life resumes beneath renewed assurance." },
    { promise: "God's final purpose is a world where no burden of sin remains between Him and His people.", meaning: "The Day of Atonement looked ahead to final restoration and God's unbroken dwelling with humanity." }
  ]
};

export const documentChronicleStories = [
  {
    id: "commoner-daily",
    perspective: "commoner",
    serviceType: "daily",
    serviceLabel: "Daily Service",
    title: "The Common Israelite Who Has Sinned",
    subtitle: "A man who stole from his neighbor and lied about it repays him, confesses over a substitute and goes home forgiven.",
    scenes: [
      chronicleScene(
        "The cloud above us",
        "The Cloud Did Not Comfort Me",
        "Our tents stood in their places around the tabernacle, each tribe under its own banner, with the Levites camped nearest the court. From my doorway I could see the cloud resting over the sanctuary, white in the daytime and glowing like fire after dark. Most mornings I glanced up at it on my way out to the flock and felt steadier for it. On the day my hidden sin came into the light, I could hardly lift my eyes. The God who had chosen to live among us had been there over the tent the whole time, close enough to see every lie I told.",
        "KJV: Numbers 2; Exodus 40:34-38; Numbers 9:15-16."
      ),
      chronicleScene(
        "The silver I kept",
        "What I Took",
        "My neighbor had to go away to trade, and before he left he brought me a pouch of silver to keep for him. He did not count it in front of me. He did not think he needed to. While he was gone a ewe died and the grazing was thin, and I told myself I was only borrowing. When he came back for the pouch, I said thieves had broken in at night. The elders heard the matter, and I swore before the Lord that I had not touched it. He believed me. I watched him walk home poorer and said nothing. I had robbed a man who trusted me, and then I had used God's name to cover it.",
        "KJV: Leviticus 6:2-3; Exodus 22:7-11."
      ),
      chronicleScene(
        "Paying it back",
        "Paying Back What I Took",
        "For weeks I went over my excuses. I would have paid it back one day. He had more than I did. Nobody had really been hurt. Not one of them lasted through a sleepless night. When I finally made up my mind to go to the sanctuary, I found the law would not let me start there. The man I had wronged came first. I counted out every piece of silver I had taken, added a fifth part more as Moses commanded, and that same day carried it to my neighbor's tent. I put it in his hands and told him the truth. He weighed the pouch for a long time before he looked at me, and I watched his face change as he understood.",
        "KJV: Leviticus 6:4-5; Matthew 5:23-24."
      ),
      chronicleScene(
        "The ram from my flock",
        "A Ram from My Own Flock",
        "The law asked a ram of me for a trespass offering, a ram without blemish, valued in silver by the shekel of the sanctuary. For this sin there was no cheaper choice. It had to be a ram. I went out to the fold before light and walked among my animals a long while. I passed over the one with the torn ear and the one that went a little lame in the cold. In the end I chose the best I had, broad in the chest and sound in every leg. He came to my hand without any fuss. There was nothing wrong with him at all, and I knew the wrong I was taking him to answer for was mine.",
        "KJV: Leviticus 6:6; Leviticus 5:15."
      ),
      chronicleScene(
        "The walk inward",
        "Toward the Gate",
        "I led the ram through the lanes between the tents. Women at the cooking fires looked up, and a few men I knew nodded and then looked away. Everyone knows what a man is doing when he walks a single ram toward the sanctuary on an ordinary morning. The smell reached me long before the court did, wood smoke and burning fat, the smell that hangs over the whole middle of the camp. Then the white linen wall rose ahead of me, higher than a man's head, and on its east side the gate curtain of blue, purple and scarlet, drawn open. Through the opening I could see the altar, standing between me and the tent of God.",
        "KJV: Exodus 27:9-19; Leviticus 1:3; Exodus 27:16."
      ),
      chronicleScene(
        "The court",
        "The Crowded Court",
        "Inside, the bronze altar filled my sight. It was square and stood as high as my chest, its four horns dark from years of blood and smoke, and the heat came off it in waves. Past it stood the laver, made from the bronze mirrors the women had given, and the priests stopped there to wash their hands and feet before going on. They went back and forth between the court and the tent, sure of every step, and I felt clumsy just watching them. All around us people waited with their offerings. A family stood with a young bull. A woman held two doves against her chest. Over the crackle of the fire I could hear low prayers and restless animals, and someone near me trying to keep their grief quiet.",
        "KJV: Exodus 27:1-8; Exodus 30:18-21; Exodus 38:8."
      ),
      chronicleScene(
        "The place of slaughter",
        "Where Words Ran Out",
        "A priest came over, looked the ram up and down, and asked what offering I had brought. I told him a trespass offering. He walked me to the north side of the altar, where the burnt offerings are killed and where this offering must be killed too. The ground there was dark and trampled. My hand tightened on the ram's rope before I knew it had. Until then I had talked about my sin, even inside my own head, as if it were a private matter between me and my conscience. Standing on that ground I understood that it was going to cost a life, and I had nothing left to say.",
        "KJV: Leviticus 7:1-2; Leviticus 1:11."
      ),
      chronicleScene(
        "My hand upon his head",
        "The Innocent Beneath My Palm",
        "I laid my hand on the ram's head, between his horns. The wool was thick and warm, and I could feel him breathing. He pushed his head a little against my palm, the way he did in the fold when I fed him. He had stolen nothing. He had sworn no false oath before the elders. I was the guilty one, and he was standing where I should have stood. I kept my hand there.",
        "KJV: Leviticus 7:7; Isaiah 53:6, 10."
      ),
      chronicleScene(
        "The confession",
        "What I Confessed",
        "Then I prayed, quietly at first and then loud enough for the priest to hear. \"Lord, my neighbor trusted me with his silver, and I took it. When he came for it I lied to his face. I swore by Your name before the elders that I had not touched it, and I let him go home poorer. I have paid him back with the fifth added, but I sinned against You as well as against him. This sin is mine, and I confess it before You.\" My voice gave out when I came to the false oath, and I had to start that part again. Saying it out loud was harder than the stealing had been. When it was done, I felt lighter than I had in months.",
        "KJV: Numbers 5:6-7; Proverbs 28:13."
      ),
      chronicleScene(
        "The stroke",
        "The Cost Became Visible",
        "I killed him there before the Lord. It was quick. The priest caught the blood in a basin as it ran. The ram's legs folded under him, and I felt the warmth going out of him under my hand. I have killed animals all my life for meat and never felt what I felt then. His life ended because of what I had done, and the shame of that cut deeper than the knife. For months I had worked to keep my wrong small in my own eyes. The altar would not let me. It showed me what my sin had really cost.",
        "KJV: Leviticus 7:2; Leviticus 17:11."
      ),
      chronicleScene(
        "The priest's work",
        "Where I Could Not Go",
        "The priest threw the blood against the bronze altar, round about on every side. Then he cut the ram open and took out the fat: the fat tail cut off near the backbone, the fat over the inner parts, the two kidneys with their fat, and the covering of the liver. He laid it on the fire, and it hissed and flared and went up in thick white smoke. The meat was most holy. It belonged to the priest who made atonement for me, and he would eat it in the holy place. I would not taste it. My part ended there in the court. God had appointed the priest to carry the ministry on from that point, farther than I was allowed to go.",
        "KJV: Leviticus 7:2-7; Hebrews 5:1."
      ),
      chronicleScene(
        "The word that held me",
        "Forgiven and Going Home",
        "I stayed until the fat had burned down and the priest had finished, and I held on to what God had promised. The priest had made an atonement for me before the Lord, and the law said, \"it shall be forgiven him.\" My neighbor had his silver back, and a fifth more. I walked home through the same lanes, past the same cooking fires, still ashamed of what I had done. But I had stopped hiding, from my neighbor and from the God who had opened the way home, and that night I slept.",
        "KJV: Leviticus 6:7; Psalm 32:1-5."
      )
    ]
  },
  {
    id: "commoner-atonement",
    perspective: "commoner",
    serviceType: "atonement",
    serviceLabel: "Day of Atonement",
    title: "The Common Israelite on the Day of Atonement",
    subtitle: "The camp grows still while the sanctuary is cleansed and confessed sin is carried away.",
    scenes: [
      chronicleScene(
        "The evening begins",
        "The Camp Grows Still",
        "Nine days earlier the trumpets had sounded for the first day of the seventh month, and since then we had all known what was coming. At sunset on the ninth day the work stopped. My wife let the cooking fire die down and did not build it up again. The children were told there would be no bread until the next evening, and for once they did not argue. The Sabbath of rest had begun, the day we were to humble our souls, and the whole camp went into it quietly. Before the next sunset atonement would be made for us, and the sanctuary would be cleansed before the Lord.",
        "KJV: Leviticus 23:26-32; Leviticus 23:24."
      ),
      chronicleScene(
        "A quieter camp",
        "No One Wanted to Trifle",
        "Most days the camp was loud from first light. Women ground grain and called to each other, men haggled over goats, children ran between the tent ropes, and the silver trumpets called the leaders together. That morning there was almost nothing to hear. A dog barked somewhere and stopped. People sat in their doorways or walked slowly toward the court, and if they spoke at all they kept their voices low. Moses had told us that anyone who would not humble himself on this day would be cut off from his people, and that the Lord would destroy anyone who worked. Nobody wanted to treat that lightly.",
        "KJV: Leviticus 23:29-30; Numbers 10:2-4."
      ),
      chronicleScene(
        "Old sins remembered",
        "Forgiven, Yet Remembering",
        "I sat outside my tent and thought about the young goat I had once brought for my own guilt, after an oath I had sworn carelessly and broken. I remembered the priest putting its blood on the horns of the altar. I had gone home forgiven that day, and I did not doubt it now. I thanked God again that He had not cast me away. This day reached further than any one man's forgiveness, though. Atonement would be made for the holy sanctuary, for the tent and the altar, for the priests and for all the people, for everything that had gathered there through a whole year of our sins and uncleanness.",
        "KJV: Leviticus 16:16-19; Leviticus 5:4-6; Leviticus 16:33."
      ),
      chronicleScene(
        "Soul laid low",
        "No Proud Words",
        "I ate nothing all day and drank little. By midmorning my stomach ached, and the ache kept my mind on why I was fasting. I went back over the year: the sharp words to my brother at the shearing, the half-truths when I traded, the prayers I skipped because I was tired. Things I had confessed came back, and things I had almost forgotten. On a day that brought even forgiven sin into the light of God's holiness, I found I had nothing proud left to say. I asked God to show me anything I had not yet brought to Him.",
        "KJV: Leviticus 16:29-31; Psalm 139:23-24."
      ),
      chronicleScene(
        "What we knew",
        "He Could Not Enter as He Pleased",
        "We knew the order Moses had given, because the old men had repeated it to us until we could say it ourselves. The high priest could not go behind the veil whenever he chose, or in whatever way he chose, or he would die. On this day he would bathe his whole body and put on the holy linen garments, with the outer garments that bear Israel's names still over them, the names of our tribes on his shoulders and over his heart. He would bring a young bull for himself and his household, and receive two goats and a ram from the congregation. Every step had to follow God's command.",
        "KJV: Leviticus 16:3-6; Exodus 28:29."
      ),
      chronicleScene(
        "The two goats",
        "One for the Lord, One for Removal",
        "From where we stood we could not see much, but word passed back through the crowd. The two goats had been set before the Lord at the door of the tent, and the high priest had cast lots over them. The lots had fallen. One goat was for the Lord. The other, the goat for Azazel, was kept alive, to be sent away later, and it stood tethered where we could see it. A boy near me asked his father why one goat would die and the other would not. His father told him to wait and watch.",
        "KJV: Leviticus 16:7-10."
      ),
      chronicleScene(
        "The Lord's goat",
        "Blood for Cleansing",
        "First the high priest killed the bull for himself and his house and went in with the incense and its blood. When he came out again, the goat on which the Lord's lot had fallen was slain as the people's sin offering, the offering for our purification. I watched him carry its blood toward the tent. It was this goat's blood, and nothing from the goat left alive, that was taken into the sanctuary for the work of cleansing. I noticed that the other goat just stood there, untouched, while this one died for the camp.",
        "KJV: Leviticus 16:15-16; Leviticus 16:11."
      ),
      chronicleScene(
        "Waiting outside",
        "The Veil Hid the Work",
        "The door curtain of the tent fell closed behind him, and after that we saw nothing. The veil hid all of it from us, and that made the waiting harder. No one else could be in the tent while he went in to make atonement for the inner sanctuary, the tent, the altar and the people, not even his own sons. We knew what he was doing only because we knew the law: the blood sprinkled on the mercy seat with his finger, and before it seven times. Now and then the smell of the incense reached us on the wind, and that was all we had to go on.",
        "KJV: Leviticus 16:17; Leviticus 16:14-15."
      ),
      chronicleScene(
        "The long silence",
        "The Burden Confronted",
        "The camp waited. The sun climbed, and the shade under the tent flaps shrank. Now and then someone whispered a prayer or shifted where they knelt, and a baby cried and was hushed. All year long the sanctuary had stood in the middle of our uncleanness, and all year our sins had been confessed there and brought to its altar. Now, before God, that burden was being dealt with. My father used to say the high priest carried our names in with him on his shoulders and over his heart, so that in some way we were in there too. I held on to that while we waited.",
        "KJV: Leviticus 16:16; Daniel 8:14; Exodus 28:12, 29."
      ),
      chronicleScene(
        "The live goat brought near",
        "Our Sins Spoken Aloud",
        "At last the curtain moved and he came out, and a sound went through the crowd that was almost a word. He was alive. He finished the cleansing at the altar, and then the live goat was brought out in front of us all. The high priest placed both hands on its head and began to confess over it all the iniquities of the children of Israel, and all their transgressions in all their sins. He did not hurry. He named things I recognized, things my neighbors had done and things I had done. It hurt to hear our evil named out loud in the open air. Still I felt relieved, because none of it was being hidden anymore.",
        "KJV: Leviticus 16:20-21."
      ),
      chronicleScene(
        "The wilderness road",
        "Carried Away",
        "He gave the goat into the hand of a fit man, appointed for the work, and the man led it away from the tents and out toward the wilderness. People stepped back to let it pass, and nobody reached out to touch it. I followed it with my eyes to the edge of the camp, and then it was a small dark shape on the slope, and then I could not see it at all. With every step the burden seemed to move farther from us. That goat had given no blood for atonement. By God's command it carried the confessed sins away to a land not inhabited, a place they would not come back from. The man who led it would wash his clothes and bathe before he came back into the camp.",
        "KJV: Leviticus 16:21-22; Leviticus 16:26."
      ),
      chronicleScene(
        "Clean before the Lord",
        "Relief Like Cool Water",
        "Toward evening the high priest offered the burnt offerings for himself and for us, and smoke rose outside the camp as well, where the remains of the bull and the goat were burned. When the sun went down the fast was over. My wife broke bread, and the children ate as if they had never eaten before. I felt the relief wash over me like cool water. We were still a people with a long history of sin. But the law had said we would be clean from all our sins before the Lord, and that night I believed it. The camp and the sanctuary were clean, and the God who had chosen to live among us was still there, His cloud resting over the tent.",
        "KJV: Leviticus 16:30; Exodus 25:8; Leviticus 16:24-27."
      )
    ]
  },
  {
    id: "priest-daily",
    perspective: "priest",
    serviceType: "daily",
    serviceLabel: "Daily Service",
    title: "One Day in the Life of a Priest",
    subtitle: "A priest's day, from clearing the night's ashes to tending the lamps and incense at twilight.",
    scenes: [
      chronicleScene(
        "Before dawn",
        "Gift and Burden",
        "I am one of Aaron's sons, though not the high priest. I get up in the dark, while the camp is still asleep, for work that is a privilege and a weight at once. The Lord said He had given us the priesthood as a gift. He also said that we would bear the iniquity of the sanctuary, and that any outsider who came near would die. We are responsible for the sanctuary, and none of us forgets what coming near carelessly once cost. I saw it happen. I still think of it every morning when I put on the linen.",
        "KJV: Numbers 18:1-7; Leviticus 10:1-3."
      ),
      chronicleScene(
        "Ashes first",
        "The Night's Offering",
        "I go to the altar first, in my linen garment and linen breeches, as the law says for this work. The night's burnt offering has burned down while the camp slept, and what is left is a bed of grey ash, still warm, with red glowing deep inside it. I gather the ashes and set them beside the altar on the east side, in the place for ashes. Then I change my garments, because the linen belongs to the holy place, and carry the ash out through the camp in the half-dark to a clean place outside it. A few early risers see me pass with my load and know where I am going.",
        "KJV: Leviticus 6:8-11; Leviticus 1:16."
      ),
      chronicleScene(
        "Fire never out",
        "A Mercy Kept Burning",
        "When I come back I lay fresh wood on the altar and blow on the coals until the flames catch. The fire is never allowed to go out. The first fire on this altar came from the Lord Himself, on the day the glory appeared to all the people and they shouted and fell on their faces. It has burned ever since, through wind and rain and the nights when no one was watching it but the priest on duty. So every morning we feed it and make it ready for the Lord's offerings. Later in the day the fat of the peace offerings will burn on it, but the first thing it receives is the morning lamb.",
        "KJV: Leviticus 6:12-13; Leviticus 9:23-24."
      ),
      chronicleScene(
        "The morning lamb",
        "The Day Begins with Sacrifice",
        "At the entrance of the tent we offer the morning lamb, a male of the first year without blemish. With it goes its grain offering, a tenth part of fine flour mixed with a quarter of a hin of beaten oil, and a quarter of a hin of wine for the drink offering. We lay the pieces in order on the wood, the legs and inner parts washed first, and all of it burns. None of it comes back to us. The smoke goes up in the place where God promised to meet His people and speak with them, and the camp is not even fully awake yet. Before most of Israel has said a word to God that day, a lamb has already been offered for all of them.",
        "KJV: Exodus 29:38-46; Leviticus 1:9."
      ),
      chronicleScene(
        "Water before blood",
        "Cold Water on Priest's Hands",
        "Before I touch the altar again or go into the tent, I go to the basin that stands between them. It was made from the bronze mirrors the women gave when the sanctuary was built, and on a still morning I can see my face in the water before I break it with my hands. I wash my hands and then my feet. The water bites in the morning cold. The law says we wash so that we do not die, and I do not take that lightly. Every morning it reminds me to handle holy things with clean hands and a guarded life, and that the man who serves others at the altar needs cleansing himself.",
        "KJV: Exodus 30:18-21; Exodus 40:30-32; Exodus 38:8."
      ),
      chronicleScene(
        "Lamp, bread, and ordered light",
        "Inside the Holy Place",
        "After the brightness of the court, the Holy Place is dim, and it smells of oil and incense. Gold shines wherever the light falls, on the walls, the table, the little altar before the veil. The lampstand stands on the south side and the table on the north. Its seven lamps have burned all night on pure beaten olive oil, and we trim them and fill them so the light keeps burning before the Lord. On the table lie twelve loaves in two rows of six, one for each tribe, with pure frankincense on each row. Each Sabbath we set out new bread in place of the old, and we priests eat the old bread in the holy place. The bread stays there all week before the Lord as a sign of His covenant care.",
        "KJV: Exodus 26:35; Leviticus 24:2-9; Exodus 25:37."
      ),
      chronicleScene(
        "Incense",
        "Fragrance with Fear",
        "Morning and twilight, when the lamps are tended, incense goes up from the golden altar in front of the veil. I bring live coals from the altar in the court and put on the incense, the blend God named for Moses: stacte, onycha, galbanum and pure frankincense, tempered with salt and beaten very small. The fragrance fills the room and clings to my clothes for the rest of the day. I am always careful with it. We may not make that blend for ourselves or offer any other kind. My brothers once brought fire God had not commanded, and we still remember how He judged them.",
        "KJV: Exodus 30:7-8; Leviticus 10:1-2; Exodus 30:34-38."
      ),
      chronicleScene(
        "The faces of Israel",
        "Tears Before Blood",
        "People come all day long. Some are thankful, leading a fat lamb for a peace offering and already talking about the meal they will share with their families. Some are paying vows they made in a sickness or on a hard journey. A mother comes when her days of purifying are over, forty days after a son or eighty after a daughter, with a lamb or a pair of doves. And some have the worn-out face of a man who has finally stopped arguing with his conscience. I have learned to look at faces before I look at animals. Often I meet their tears and their silence before I ever touch the blood.",
        "KJV: Leviticus 1-7; Psalm 51:17; Leviticus 12:2-8."
      ),
      chronicleScene(
        "A man with a she-goat",
        "The Breaking of Pride",
        "Today an ordinary man brought a female goat, his face drawn tight. He would not look at me at first. He had heard the oath when the elders called for witnesses in a dispute, and he knew what had happened, and he kept quiet. Someone had suffered for his silence. At the north side of the altar he laid his hand on the animal's head and confessed that he had held back his testimony. He stopped twice to steady himself. As he spoke I could hear his pride giving way, a sentence at a time, to the plain truth.",
        "KJV: Leviticus 5:1, 5-6; Leviticus 4:28-29."
      ),
      chronicleScene(
        "Blood and fat",
        "Mercy Is Costly Too",
        "He killed the goat, and I caught the blood in a basin. With my finger I put some of it on the four horns of the altar of burnt offering, one horn after another, and poured the rest out at the base of the altar. The blood of an ordinary man's sin offering does not go into the tent. It stays here in the court, on the horns of this altar. Then I took the fat and burned it on the altar for a sweet savour to the Lord, and the priest made atonement for him, and he was forgiven. Sin has a cost, and he had seen it with his own eyes. Once again I was reminded that mercy costs something too, and that the sinner is not the one who pays it.",
        "KJV: Leviticus 4:30-31."
      ),
      chronicleScene(
        "Bearing what is holy",
        "Eating the Holy Portion",
        "The blood of this offering was not taken into the Holy Place, so the priest who made atonement ate its holy flesh within the sanctuary area, in the court of the tent. It is most holy. Even the clay pot it is boiled in must be broken afterward, and a bronze pot scoured and rinsed. Moses once rebuked my brother and me sharply for burning such an offering when we should have eaten it, because God had given it to us \"to bear the iniquity of the congregation, to make atonement for them before the LORD.\" So the meal is part of the ministry. In eating it, the priest takes up the responsibility of bearing what belonged to a repentant sinner.",
        "KJV: Leviticus 6:24-30; Leviticus 10:17-18; Leviticus 10:16."
      ),
      chronicleScene(
        "Twilight again",
        "Wonder at the End of the Day",
        "At twilight the second lamb goes on the altar with its flour and oil and wine, the same as in the morning, and it will burn slowly through the night. I go in again to tend the lamps and burn the evening incense, and the fragrance mixes with the smoke of the day that is still in my hair. My arms ache. My feet are sore from the ground of the court. I am tired all through, and still, walking home past the sleeping tents, I marvel that the Holy One has made a way for repentant sinners to stay near Him, the man with his goat today, and me.",
        "KJV: Exodus 30:7-8; Hebrews 7:25; Exodus 29:41."
      )
    ]
  },
  {
    id: "priest-atonement",
    perspective: "priest",
    serviceType: "atonement",
    serviceLabel: "Day of Atonement",
    title: "The Priest on the Day of Atonement",
    subtitle: "The high priest follows every instruction of Leviticus 16, knowing that nothing in this service may be improvised.",
    scenes: [
      chronicleScene(
        "Memory of fire",
        "I May Not Come Whenever I Choose",
        "I am the high priest, and I do not come to this day lightly. Nadab and Abihu are never far from my mind. Every year I see it again: my two sons with their censers, the fire that came out from the Lord, their bodies carried out of the camp still in their coats. After they died, the Lord spoke to Moses, and Moses told me plainly that I could not come behind the veil whenever I wished, or I would die, because the Lord appears in the cloud upon the mercy seat. There is one day in the year when I go in. Today is that day, and I have hardly slept.",
        "KJV: Leviticus 16:1-2; Leviticus 10:1-5."
      ),
      chronicleScene(
        "Linen and water",
        "Only as God Commands",
        "I bathe before I dress for this day, my whole body, where on ordinary days I wash only my hands and feet. Next to my body I wear the plain linen garments: the coat, the breeches, the girdle and the mitre. Over them I still wear the outer garments that bear Israel's names, the onyx stones on my shoulders and the breastplate with its twelve stones over my heart, and on my forehead the gold plate engraved HOLINESS TO THE LORD. I carry the tribes in with me. My rank will not carry me behind the veil. I go in only because God has commanded it and given me the way.",
        "KJV: Leviticus 16:4; Exodus 28:29-38."
      ),
      chronicleScene(
        "Animals and lots",
        "Two Goats Before the Lord",
        "A bull and a ram are ready for my household, and the congregation has brought two goats and a ram. At the entrance of the tent I stand the two goats before the Lord. As far as I can see they are alike in every way. Then I cast lots over them. One falls to the Lord and the other to Azazel, the live goat that will be removed. I do not choose between them. The lot is cast, and the decision belongs to the Lord.",
        "KJV: Leviticus 16:3, 5, 7-10; Proverbs 16:33."
      ),
      chronicleScene(
        "First for my own house",
        "The Priest Also Needs Atonement",
        "I cannot stand for Israel as if I had no sin of my own. The bull for my own sin offering, my purification offering, is killed first, to make atonement for me and for my house, my sons, the priests who serve beside me. Its blood is caught in a basin and kept for what comes next. I serve nearer the sanctuary than anyone in Israel, and I live by atonement just as the herdsman at the back of the crowd does. The people need to see that, and so do I.",
        "KJV: Leviticus 16:6, 11; Hebrews 7:27."
      ),
      chronicleScene(
        "Coals and incense",
        "The Cloud Before the Blood",
        "I take a censer full of burning coals from the altar before the Lord and my two hands full of sweet incense beaten small, and I go into the tent. The curtain falls closed behind me. No one else is in the tent now, not my sons and not any priest. The lamps burn on my left, the table stands on my right, the golden altar in front of the veil. I can hear my own breathing. The whole camp is waiting outside, and I pass behind the veil, walking where no one may walk unless God commands it.",
        "KJV: Leviticus 16:12-13, 17."
      ),
      chronicleScene(
        "The covered mercy seat",
        "The Cloud Over the Mercy Seat",
        "Behind the veil there is no lamp, and the light from the coals in my censer is very small. The gold cherubim face each other above the ark with their wings spread over it. I put the incense on the coals, and its cloud covers the mercy seat above the covenant, where the tables of the law lie inside the ark. The command is plain: the cloud must cover it so that I do not die. In that hidden room I do exactly what I was told, and I presume nothing. I do not stand and look.",
        "KJV: Leviticus 16:13; Exodus 25:21-22; Exodus 25:18-20."
      ),
      chronicleScene(
        "Blood for the priesthood",
        "Blood for My House",
        "I come out for the bull's blood and carry it back in. With my finger I sprinkle it on the mercy seat, on its east side, and then before the mercy seat seven times. I count each one. The drops fall dark on the gold and on the ground in front of the ark. Each drop reminds me that I came into this room by a sacrifice and by nothing I had earned. This blood is for me and for my house.",
        "KJV: Leviticus 16:14; Hebrews 9:7."
      ),
      chronicleScene(
        "Blood for the people",
        "The Lord's Goat Within the Veil",
        "Next I go out and slaughter the goat chosen for the people, the one the Lord's lot fell on. I carry its blood behind the veil and sprinkle it as I did the bull's, on the mercy seat and before it. This makes atonement for the inner sanctuary and the tent, because of the uncleanness of the children of Israel and because of their transgressions in all their sins. All year their sins have been confessed and brought into this sanctuary. The tent has stood among a people marked by impurity, transgression and sin, and today that whole year's record is answered before the throne.",
        "KJV: Leviticus 16:15-16."
      ),
      chronicleScene(
        "The sanctuary and altar cleansed",
        "From Inner Shrine to Altar",
        "Outside the inner room I put the blood of the bull and the goat together on the horns of the altar, all the way round, as I was commanded. Then I sprinkle the blood on it with my finger seven times, to cleanse it and make it holy from the uncleanness of the children of Israel. The cleansing works outward from the innermost sanctuary until the whole sacred space has been dealt with. God has chosen to live among this people, and today His dwelling is made clean for their sake.",
        "KJV: Leviticus 16:18-19."
      ),
      chronicleScene(
        "Both hands on the live goat",
        "All the Sins Named",
        "Only when the holy place, the tent and the altar have been cleansed is the live goat brought near. I stand in the open where all the people can see me and press both hands down on its head. Then I confess over it all Israel's wickedness, rebellion and sins. I leave nothing out and soften nothing. As I speak I can see faces in the crowd change. These sins were confessed and atoned for already. Today they are being sent away. The goat shifts under my hands and bleats once.",
        "KJV: Leviticus 16:20-21."
      ),
      chronicleScene(
        "Sent away and finished",
        "The Burden Leaves the Camp",
        "The appointed man leads the goat out into the wilderness, to a land not inhabited, and the burden goes with it, away from the camp. I go into the tent and take off the linen garments and leave them there. I bathe in the holy place and put on my regular priestly clothing. Then I come out and offer the burnt offerings for myself and the people, and burn the fat of the sin offering on the altar. Outside the camp, meanwhile, the remains of the purification offerings, the skin and flesh of the bull and the goat whose blood went within the veil, are burned. The men who handle them, and the man who led the goat away, must wash before they come back into the camp.",
        "KJV: Leviticus 16:21-28."
      ),
      chronicleScene(
        "When evening falls",
        "The Presence Still Rests Among Us",
        "By evening I am worn out. My hands smell of blood and incense, and my legs shake when I finally sit down. I am humbled at how near I have been allowed to come, and that I came out alive. The fear fades sooner than the gratitude does. The sanctuary is clean, the people have been met with mercy, and when I look up the cloud is still over the tent. God's presence is still among us. Next year I will do all of it again. Sometimes I wonder what kind of priest it would take to go in once and never need to go in again.",
        "KJV: Leviticus 16:30; Hebrews 9:23-28."
      )
    ]
  }
];

export const documentChronicleCompanionNotes = {
  "commoner-daily": [
    { promise: "God sees the guilt we hide, and He keeps the way back open anyway.", meaning: "The story opens under the cloud, God's visible presence over the tent in the middle of the camp (Exodus 40:34-38). Living that close to the Holy One, a hidden sin could not stay harmless for long. The nearness that frightened the thief was also what made his return possible." },
    { promise: "A wrong done to a neighbor is also a wrong done to the Lord.", meaning: "Leviticus 6:2 calls the theft of a deposit, and the false oath that hides it, \"a trespass against the LORD,\" and not only a wrong against the man who was robbed. Exodus 22:7-11 shows how such cases came before the judges, with an oath of the Lord between the parties." },
    { promise: "God's law takes away our excuses so His mercy can reach the real wound.", meaning: "Before he may bring an offering, the law sends the thief to repay what he took and add a fifth, giving it to the owner on the day of his trespass offering (Leviticus 6:4-5). Forgiveness reaches the neighbor too. Jesus kept the same order: be reconciled to your brother first, then come and offer your gift (Matthew 5:23-24)." },
    { promise: "The innocent animal shows the worshiper what his guilt has damaged.", meaning: "The ram had to be without blemish and valued by the shekel of the sanctuary (Leviticus 5:15; 6:6), and for this sin there was no cheaper substitute. The ram is clean and the man's conscience is not, and he feels the difference. Isaiah 53:10 uses the same offering, the 'asham, for the Servant whose soul is made \"an offering for sin.\"" },
    { promise: "The gate stands open, and the worshiper still comes in by way of sacrifice.", meaning: "There was one gate, on the east side of the court, hung with blue, purple and scarlet (Exodus 27:16). God welcomes the sinner and also sets the order of approach, with the altar just inside the entrance. Jesus said of Himself, \"I am the door\" (John 10:9)." },
    { promise: "The sinner comes into a court where priests are already at work in the ministry of mercy.", meaning: "Altar, laver, priests and waiting worshipers make up one ordered way back to God. The man is not the only person there with a reason to come. The court is full of others bringing sins, vows, childbirth offerings and thanks." },
    { promise: "Sin's cost is seen before any word of relief is spoken.", meaning: "The trespass offering was killed where the burnt offering was killed, on the north side of the altar (Leviticus 7:2; 1:11). At that spot the worshiper learns that words alone, however sincere, cannot heal guilt." },
    { promise: "The guilty hand rests on an innocent life.", meaning: "Laying on the hand shows identification and confession, and places the burden on a substitute. Davidson notes that the 'asham, like the sin offering, involved this laying on of hands, and Isaiah 53:6 speaks of the Lord laying on His Servant \"the iniquity of us all.\"" },
    { promise: "God lets the sinner tell the whole truth and does not abandon him.", meaning: "Numbers 5:6-7 required anyone who had wronged another to \"confess their sin which they have done\" and make full restitution. Confession brings guilt out of hiding and into the mercy God has appointed: \"whoso confesseth and forsaketh them shall have mercy\" (Proverbs 28:13)." },
    { promise: "The innocent substitute dies so the guilty may live, and he learns to hate the sin that cost a life.", meaning: "The scene is not graphic, yet it searches the heart. \"The life of the flesh is in the blood,\" God said, and He gave that blood on the altar to make atonement (Leviticus 17:11). The death itself shows how serious sin is." },
    { promise: "Where the worshiper has to stop, the priest carries the ministry on for him.", meaning: "The priest handles the blood and fat exactly as God directed, and eats the most holy meat in the holy place (Leviticus 7:2-7), because mercy is handled with care. Every high priest is ordained \"for men in things pertaining to God\" (Hebrews 5:1), and Hebrews finds that work completed in Christ." },
    { promise: "Forgiveness sends the sinner home honest and no longer hiding.", meaning: "God's own word over the repentant man is \"it shall be forgiven him\" (Leviticus 6:7). He goes home forgiven, his neighbor repaid and his loyalty to the sin broken. David described the same release: \"I acknowledged my sin unto thee... and thou forgavest the iniquity of my sin\" (Psalm 32:5)." }
  ],
  "commoner-atonement": [
    { promise: "The solemn day begins in hope that God will cleanse everything sin has touched.", meaning: "The tenth day of the seventh month was a Sabbath of rest, kept from evening to evening (Leviticus 23:27-32). Nobody worked, and every Israelite was to humble his soul. The day was solemn because of what it promised: a clean people and a clean sanctuary." },
    { promise: "In the quiet of the camp, the heart stops treating sin lightly.", meaning: "God warned that anyone who would not humble himself that day would be cut off, and that He would destroy anyone who worked (Leviticus 23:29-30). The stillness of the camp shows how serious it is to stand before the Holy One on a day of judgment." },
    { promise: "Forgiveness was real all through the year, and the yearly cleansing brings the sanctuary story to completion.", meaning: "Atonement on this day was made for the holy sanctuary, the tent, the altar, the priests and all the people (Leviticus 16:33), because sin had affected the whole covenant community. Sins forgiven through the year had been brought into the sanctuary by blood and priestly ministry, and now the sanctuary itself was cleansed." },
    { promise: "Where sin and mercy meet, humility is the only honest response.", meaning: "To \"afflict your souls\" (Leviticus 16:29) is to stop pretending and depend wholly on God, which is far from despair. The prayer \"Search me, O God, and know my heart\" (Psalm 139:23) puts into words what this day asked of every Israelite." },
    { promise: "Even the high priest enters only by command.", meaning: "Leviticus 16 guards the Most Holy Place from casual access. The high priest bathed, put on the holy linen, and kept on the garments that carried Israel's names on his shoulders and over his heart (Exodus 28:29). He went in as the people's representative, on God's terms." },
    { promise: "God teaches both atonement by blood and final removal.", meaning: "The two goats are given different roles in the ritual, and the lot decides which is which (Leviticus 16:8). One is for the Lord and dies as a sin offering. The other, for Azazel, is kept alive and later sent away. Only one of them is a sacrifice." },
    { promise: "The Lord's goat supplies cleansing blood.", meaning: "The live goat supplies no atoning blood. Cleansing comes through the blood of the goat chosen for the Lord, carried within the veil (Leviticus 16:15-16). That goat points to Christ, who \"by his own blood\" entered the holy place (Hebrews 9:12)." },
    { promise: "God works for His people where they cannot see.", meaning: "The congregation can only wait while the high priest ministers alone inside the tent (Leviticus 16:17). Hebrews says Christ has gone \"into heaven itself, now to appear in the presence of God for us\" (Hebrews 9:24)." },
    { promise: "The sanctuary carries the burden God has promised to cleanse.", meaning: "In the long silence the people learn that forgiven sin will not be left in place forever. Daniel 8:14 takes up the same hope for the sanctuary in heaven: \"Unto two thousand and three hundred days; then shall the sanctuary be cleansed.\"" },
    { promise: "Sin is named so that it can be sent away.", meaning: "With both hands on the live goat, the high priest confessed \"all the iniquities of the children of Israel\" (Leviticus 16:21). Sins already atoned for were put on its head for removal, and the whole camp could see it happen." },
    { promise: "The burden that is carried away does not come back.", meaning: "The goat went \"unto a land not inhabited\" (Leviticus 16:22). It was not killed on the altar and does not picture Christ. The wilderness road pictures a final separation from confessed sin." },
    { promise: "Being clean before the Lord means mercy has answered guilt and carried it toward removal.", meaning: "\"That ye may be clean from all your sins before the LORD\" (Leviticus 16:30). The day closes in the assurance that the Holy One still chooses to dwell among His people. It looks ahead to Christ's closing work in heaven and to the day He appears \"the second time without sin unto salvation\" (Hebrews 9:28)." }
  ],
  "priest-daily": [
    { promise: "The priest serves because God, in mercy, lets him come near.", meaning: "God called the priesthood \"a service of gift\" (Numbers 18:7) and also made the priests answerable for the sanctuary. Daily ministry is a privilege and a weight at once. After the death of Nadab and Abihu, no priest could treat it as routine religious work." },
    { promise: "Even the ashes have their holy order.", meaning: "The priest starts with what is left of the night's sacrifice. In linen he sets the ashes beside the altar, and in other garments he carries them outside the camp to a clean place (Leviticus 6:10-11), exactly as God directed." },
    { promise: "Mercy is kept burning before the people wake.", meaning: "The fire first came from the Lord (Leviticus 9:24), and the priests were never to let it go out (Leviticus 6:13). It shows that God's covenant provision continues, night and day." },
    { promise: "The day opens under an accepted substitute.", meaning: "The morning lamb was a burnt offering for the whole nation, offered \"continually\" at the door of the tent where God met with Israel (Exodus 29:42). It sets Israel's daily life inside the work of atonement. John the Baptist pointed to Jesus as \"the Lamb of God, which taketh away the sin of the world\" (John 1:29)." },
    { promise: "Holy mercy is served with clean hands.", meaning: "At the laver the priest washes his hands and feet before he serves at the altar or in the tent, \"that they die not\" (Exodus 30:20). The one who serves others at the altar needs cleansing himself." },
    { promise: "Forgiven people are sustained by light and bread.", meaning: "In the Holy Place the lamps burned before the Lord from evening to morning, and twelve loaves lay on the table for the twelve tribes (Leviticus 24:2-9). Jesus called Himself both \"the light of the world\" (John 8:12) and \"the bread of life\" (John 6:35)." },
    { promise: "Sweet incense rises with holy fear.", meaning: "The incense was a blend God specified and reserved for His altar (Exodus 30:34-38). It joins prayer to the mediation God appointed, never to human presumption. When Zacharias burned it, the people were praying outside (Luke 1:9-10), and Revelation 8:3-4 shows incense rising with the prayers of the saints." },
    { promise: "The priest meets people before he handles their offerings.", meaning: "The sanctuary was full of real people, who brought tears, fear, gratitude and shame into its court, along with vows and offerings for childbirth (Leviticus 1-7; 12). The sacrifice God wants most, David said, is \"a broken and a contrite heart\" (Psalm 51:17)." },
    { promise: "Pride gives way when a sinner confesses over the substitute.", meaning: "Leviticus 5:1 names the sin of keeping silent when called as a witness, and 5:5 requires the guilty man to \"confess that he hath sinned in that thing.\" The personal sin offering brings one person's guilt into the process God has provided." },
    { promise: "Sin is costly, and so is mercy.", meaning: "For an ordinary Israelite, the priest put the blood on the horns of the altar of burnt offering and poured the rest at its base (Leviticus 4:30). It was not taken into the tent. Blood and fat are handled carefully because atonement follows God's word, not human invention." },
    { promise: "Priestly mediation humbles the one who serves.", meaning: "When the blood stayed in the court, the priest ate the meat in the holy place. Moses said God had given it to the priests \"to bear the iniquity of the congregation\" (Leviticus 10:17). Gane points out that by eating it the priest took on the offerer's culpability as part of the process of atonement." },
    { promise: "The priest ends the day tired and still amazed that the Holy One makes room for sinners.", meaning: "The evening lamb, the lamps and the incense keep Israel's life before God through the night (Exodus 29:41; 30:8). The priest goes home exhausted. Christ \"ever liveth to make intercession\" for those who come to God by Him (Hebrews 7:25)." }
  ],
  "priest-atonement": [
    { promise: "Coming near to God is a mercy, never a right.", meaning: "Leviticus 16 opens by recalling the death of Aaron's two sons (16:1). Behind the warning that governs the high priest's approach stand Nadab and Abihu, and every rule that follows in the chapter is read in that light." },
    { promise: "The highest priest comes low before God.", meaning: "He bathes his whole body and puts the plain linen next to it (Leviticus 16:4), which teaches cleansing, dependence and humility. Over the linen he still wears the garments of glory, with Israel's names on his shoulders and over his heart (Exodus 28:29-38), because he goes in as the people's representative." },
    { promise: "God's order keeps blood atonement distinct from removal.", meaning: "The bull, the ram, the two goats and the casting of lots set out the order of Leviticus 16. The lot, and not the high priest, decides which goat belongs to the Lord: \"the whole disposing thereof is of the LORD\" (Proverbs 16:33)." },
    { promise: "The mediator himself needs atonement.", meaning: "The bull comes first because the high priest and his household need atonement too (Leviticus 16:6, 11). Hebrews draws the contrast with Christ, who did not need to offer sacrifice \"first for his own sins\" (Hebrews 7:27)." },
    { promise: "Incense prepares the way before any blood is sprinkled.", meaning: "A censer of coals from the altar and two handfuls of fine incense go behind the veil first (Leviticus 16:12-13). The incense covers the mercy seat so the high priest may approach and live, and he is alone in the tent while he does it (16:17)." },
    { promise: "The mercy seat is reached only under the covering God Himself provides.", meaning: "Behind the veil, reverent fear and careful obedience go together. Above the ark that held the law, between the cherubim, God had promised to meet with Moses and speak with him (Exodus 25:22)." },
    { promise: "The high priest enters by blood and by no merit of his own.", meaning: "The bull's blood is sprinkled for the priestly house, on the mercy seat eastward and seven times before it (Leviticus 16:14). Hebrews notes that the high priest went in once a year, \"not without blood\" (Hebrews 9:7)." },
    { promise: "The blood ministry for the people cleanses the sanctuary.", meaning: "The blood of the Lord's goat is brought within the veil to make atonement \"because of the uncleanness of the children of Israel, and because of their transgressions in all their sins\" (Leviticus 16:16). The sins confessed through the year are answered at the throne itself." },
    { promise: "God cleanses His dwelling from the inside outward.", meaning: "From the inner room to the altar, the sanctuary is cleansed according to God's command (Leviticus 16:16-19). Hebrews 9:23 says the heavenly things themselves are purified \"with better sacrifices than these.\"" },
    { promise: "Only after the sanctuary is cleansed are Israel's sins confessed over the live goat.", meaning: "The live goat carries the confessed sins away; it is never the sacrifice that supplies cleansing blood. Its part begins only when the high priest has \"made an end of reconciling the holy place\" (Leviticus 16:20)." },
    { promise: "As the burden leaves the camp, the high priest goes on to the rest of the day's duties.", meaning: "The goat's removal, his bathing and change of garments, the burnt offerings and the burning outside the camp close the ritual (Leviticus 16:21-28). Even the men who handled the goat and the remains had to wash before coming back into the camp." },
    { promise: "God stays with a cleansed people.", meaning: "The high priest ends the day exhausted and humbled, and grateful that mercy has answered Israel's sin and God has not abandoned them. Hebrews 9:24-28 looks past him to Christ, who entered heaven itself once, and will appear a second time to those who wait for Him." }
  ]
};
