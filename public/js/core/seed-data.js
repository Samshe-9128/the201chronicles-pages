const DEFAULT_STATE = {
  lang: "en", // Active UI language code (30 supported languages via i18n.js)
  duckEaten: 0,
  bodWhips: 0,
  duckPaused: false,
  bodPaused: false,
  fxMuted: false,
  vipUser: null,
  vipRequests: [],
  riddles: [
    // Easy (8)
    {
      id: "rid-e1",
      difficulty: "easy",
      clue: "I speak without a mouth and hear without ears. I have nobody, yet I come alive with the wind. What am I?",
      hint: "Shout in a canyon or an empty hall to meet me.",
      answer: "Echo",
      aliases: ["echo"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-e2",
      difficulty: "easy",
      clue: "I follow you everywhere in the daylight, copy every move you make, and vanish the moment darkness falls. What am I?",
      hint: "Look at the ground beside you on a sunny afternoon.",
      answer: "Shadow",
      aliases: ["shadow"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-e3",
      difficulty: "easy",
      clue: "I have hands that never clap and a face that never smiles, yet people glance at me all day long. What am I?",
      hint: "You hang me on a wall or wear a smaller version on your wrist.",
      answer: "Clock",
      aliases: ["clock"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-e4",
      difficulty: "easy",
      clue: "The more I dry you off, the wetter I become. What am I?",
      hint: "You reach for me right after stepping out of a shower.",
      answer: "Towel",
      aliases: ["towel"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-e5",
      difficulty: "easy",
      clue: "I am tall when I am young and short when I am old, and I glow brightest while slowly disappearing. What am I?",
      hint: "People light me for warmth or blow me out on birthday cakes.",
      answer: "Candle",
      aliases: ["candle"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-e6",
      difficulty: "easy",
      clue: "I have cities with no houses, mountains with no trees, and oceans with no water. What am I?",
      hint: "Travelers unfold me or open me on a phone to find their route.",
      answer: "Map",
      aliases: ["map"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-e7",
      difficulty: "easy",
      clue: "You peel away my outside, cook my inside, eat my outside, and throw away my inside. What am I?",
      hint: "A golden vegetable that grows wrapped in husks on a cob.",
      answer: "Corn",
      aliases: ["corn"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-e8",
      difficulty: "easy",
      clue: "I am full of holes from top to bottom, yet I can still hold plenty of water. What am I?",
      hint: "You squeeze me at the kitchen sink while washing dishes.",
      answer: "Sponge",
      aliases: ["sponge"],
      author: "Server 201 Arcade"
    },
    // Medium (8)
    {
      id: "rid-m1",
      difficulty: "medium",
      clue: "I have keys that open no locks, space without a room, and you can enter yet never step inside. What am I?",
      hint: "Your fingers tap across me whenever you type on a computer.",
      answer: "Keyboard",
      aliases: ["keyboard"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-m2",
      difficulty: "medium",
      clue: "I travel around the whole world while staying stuck in the very same corner. What am I?",
      hint: "You stick me onto the top right of an envelope before mailing it.",
      answer: "Stamp",
      aliases: ["stamp"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-m3",
      difficulty: "medium",
      clue: "I have a single eye that never blinks and never sees, yet thread passes straight through me. What am I?",
      hint: "Tailors pair me with thread to stitch cloth together.",
      answer: "Needle",
      aliases: ["needle"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-m4",
      difficulty: "medium",
      clue: "Feed me and I grow taller and stronger; give me a drink of water and I die immediately. What am I?",
      hint: "Campers gather around me for warmth and light at night.",
      answer: "Fire",
      aliases: ["fire"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-m5",
      difficulty: "medium",
      clue: "I can be cracked, made, told, and played—yet you can never hold me in your hand. What am I?",
      hint: "Comedians tell these on stage to make an audience laugh.",
      answer: "Joke",
      aliases: ["joke"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-m6",
      difficulty: "medium",
      clue: "I have teeth that never bite, and I glide through tangles every morning without making a sound. What am I?",
      hint: "You use me in front of a mirror to neaten your hair.",
      answer: "Comb",
      aliases: ["comb"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-m7",
      difficulty: "medium",
      clue: "I fly without wings and cry without eyes; wherever I drift, darkness follows close behind. What am I?",
      hint: "Look up at the sky right before a rainstorm rolls in.",
      answer: "Cloud",
      aliases: ["cloud"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-m8",
      difficulty: "medium",
      clue: "I have a neck with no head, and I wear a cap whenever I am closed. What am I?",
      hint: "Water, soda, and juice are poured out of me.",
      answer: "Bottle",
      aliases: ["bottle"],
      author: "Server 201 Arcade"
    },
    // Hard (8)
    {
      id: "rid-h1",
      difficulty: "hard",
      clue: "I am always ahead of you and guaranteed to arrive, yet no one has ever lived to see me become today. What am I?",
      hint: "The day that follows tonight—the moment it arrives, it changes its name.",
      answer: "Tomorrow",
      aliases: ["tomorrow"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-h2",
      difficulty: "hard",
      clue: "The more of me you leave behind, the more of me you have taken. What am I?",
      hint: "Think of what you leave across wet sand or fresh snow as you walk.",
      answer: "Footsteps",
      aliases: ["footsteps", "footstep"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-h3",
      difficulty: "hard",
      clue: "So fragile that merely speaking my name breaks me instantly. What am I?",
      hint: "A quiet library expects everyone inside to keep this.",
      answer: "Silence",
      aliases: ["silence"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-h4",
      difficulty: "hard",
      clue: "I have four fingers and a thumb, yet I have neither flesh nor bone. What am I?",
      hint: "You slip your hand inside me during cold winter weather.",
      answer: "Glove",
      aliases: ["glove"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-h5",
      difficulty: "hard",
      clue: "I run without legs, murmur without a voice, and have a bed yet never sleep. What am I?",
      hint: "I flow from mountain springs down to the sea between two banks.",
      answer: "River",
      aliases: ["river"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-h6",
      difficulty: "hard",
      clue: "I belong only to you, yet other people say me far more often than you ever do. What am I?",
      hint: "Friends call this out whenever they want your attention.",
      answer: "Name",
      aliases: ["name"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-h7",
      difficulty: "hard",
      clue: "I have a spine and hundreds of leaves, yet I am neither an animal nor a tree. What am I?",
      hint: "You open my covers to read stories or study.",
      answer: "Book",
      aliases: ["book"],
      author: "Server 201 Arcade"
    },
    {
      id: "rid-h8",
      difficulty: "hard",
      clue: "I shrink every time I am shared, weigh nothing at all, and vanish the moment everyone knows me. What am I?",
      hint: "People whisper me and ask you not to tell anyone else.",
      answer: "Secret",
      aliases: ["secret"],
      author: "Server 201 Arcade"
    }
  ],
  solvedRiddles: [],
  courtCases: [
    { id: "c-1", title: "Joining a rally 1 second before march with T1 troops", guilty: 14, innocent: 2 },
    { id: "c-2", title: "Forgetting to shield before SvS and blaming Wi-Fi", guilty: 19, innocent: 5 },
    { id: "c-3", title: "Putting pineapple on pizza in Server 201 World Chat", guilty: 8, innocent: 11 },
    { id: "c-4", title: "Claiming 'I'm F2P' while flexing a maxed seasonal skin", guilty: 17, innocent: 4 },
    { id: "c-5", title: "Sending gatherers to a Level 6 tile 30 seconds before Kill Event", guilty: 22, innocent: 1 },
    { id: "c-6", title: "Falling asleep 5 minutes before HAV/SoA Cage 1 rally call", guilty: 15, innocent: 6 }
  ],
  rallyBest: 0,
  siteConfig: {
    siteName: "Cellblock 201",
    siteTag: "Server 201 · Original Community Hub",
    heroKicker: "LANDS OF JAIL · SERVER 201 ORIGINAL HUB",
    heroTitleEn: "Welcome to Cellblock 201",
    heroDescEn: "An original community hub built for Haven, Son of Anarchy, Rise of Farkers & Never Bow Down — rules, strategies, live events, Chronicles newsroom, Omar TV & VIP roster for all Server 201 players.",
    omarChannel: LOCKED_OMAR_CHANNEL_URL
  },
  allianceEdits: {},
  wardenEdits: {},
  galleryExtra: [],
  r4Gallery: [
    {
      id: "r4-hav-council",
      alliance: "HAV",
      groupName: "201 · Haven R4 Council",
      img: "./assets/hav-r4-squad.jpg",
      caption: "The backbone of Haven — coordinating SvS rallies, Cage & Turmoil timings, alliance diplomacy, and keeping Server 201 firing on all cylinders.",
      createdAt: "2026-12-24"
    },
    {
      id: "r4-soa-boys-mc",
      alliance: "SoA",
      groupName: "The R4 Boys of SoA · Clubhouse",
      img: "./assets/soa-r4-boys-mc.jpg",
      caption: "Sons of Anarchy MC veteran officers — frontline war tacticians, midnight rally callers, and the brotherhood holding the line for SoA.",
      createdAt: "2026-12-24"
    },
    {
      id: "r4-soa-girls-mc",
      alliance: "SoA",
      groupName: "The R4 Girls of SoA · Clubhouse",
      img: "./assets/soa-r4-girls-mc.jpg",
      caption: "Featuring Malea, Esra, Kaila, Emily, Kat & Rheaa — the fearless SoA R4 leadership running events, squad morale, and alliance strategy.",
      createdAt: "2026-12-24"
    },
    {
      id: "r4-soa-boys-flames",
      alliance: "SoA",
      groupName: "201 Sons of Anarchy · R4 Boys",
      img: "./assets/soa-r4-boys-flames.jpg",
      caption: "Fire & ice edition — the SoA R4 brothers forged in Server 201 battles, ready for every SvS and Dreadwaker showdown.",
      createdAt: "2026-12-24"
    },
    {
      id: "r4-soa-girls-flames",
      alliance: "SoA",
      groupName: "201 Sons of Anarchy · R4 Girls",
      img: "./assets/soa-r4-girls-flames.jpg",
      caption: "Fire & ice edition — the powerhouse women of SoA R4 bringing unstoppable energy, loyalty, and precision to Server 201.",
      createdAt: "2026-12-24"
    },
    {
      id: "r4-hav-girls",
      alliance: "HAV",
      groupName: "The R4 Girls of HAV · Clubhouse",
      img: "./assets/hav-r4-girls.jpg",
      caption: "The fearless women of Haven R4 — leading diplomacy, event coordination, and alliance strength across Server 201.",
      createdAt: "2026-12-24"
    },
    {
      id: "r4-hav-boys",
      alliance: "HAV",
      groupName: "The R4 Boys of HAV · Clubhouse",
      img: "./assets/hav-r4-boys.jpg",
      caption: "The Haven R4 brothers — rally leaders, strategists, and the frontline crew holding Haven strong across Server 201.",
      createdAt: "2026-12-24"
    },
    {
      id: "r4-we-make-201",
      alliance: "HAV · SoA",
      groupName: "We Make 201 · HAV × SoA United",
      img: "./assets/we-make-201-desktop.jpg",
      caption: "Two powerhouse banners, one unstoppable server — every Haven and Sons of Anarchy R4 officer standing side by side for Server 201.",
      createdAt: "2026-12-24"
    }
  ],
  memberGallery: [],
  accountRanks: {},
  accountWardens: {},
  accountProfiles: {},
  pendingQueue: [],
  mySubmissions: [],
  auditLog: [],
  maintenance: { active: false, message: "Server 201 Council is updating schedules and intel — back in a few minutes!" },
  riddleStreak: 0,
  votedPolls: {},
  polls: [
    { id: "poll-1", q: "Which SvS Prep day should Server 201 push hardest?", opts: ["Hero Development", "Chief Gear & Charms", "Troop Training", "All Days Equally"], votes: [14, 19, 11, 22] },
    { id: "poll-2", q: "Favorite Server 201 weekly event?", opts: ["Cage Rally", "Turmoil Surge", "Crystal Clash", "SandSea War"], votes: [18, 12, 16, 9] }
  ],
  announcement: { active: false, text: "⚔️ SvS Prep this weekend! Check Alliances & Events for Server Time (ST) schedules." },
  giftCodes: [
    { code: "loj3579", reward: "Community Gift Code", active: true }
  ],
  events: [
    { id: "ev-1", name: "HAV Cage 2", alliance: "HAV", date: "daily", time: "11:30", note: "Recurring daily" },
    { id: "ev-2", name: "HAV Turmoil Surge & ROF Cage 1", alliance: "HAV / ROF", date: "daily", time: "12:00", note: "Recurring daily" },
    { id: "ev-3", name: "SoA Cage 2", alliance: "SoA", date: "daily", time: "12:30", note: "Recurring daily" },
    { id: "ev-4", name: "SoA Turmoil Surge", alliance: "SoA", date: "daily", time: "13:00", note: "Recurring daily" },
    { id: "ev-5", name: "SoA Cage 1", alliance: "SoA", date: "daily", time: "17:30", note: "Recurring daily" },
    { id: "ev-6", name: "HAV Cage 1", alliance: "HAV", date: "daily", time: "18:00", note: "Recurring daily" },
    { id: "ev-7", name: "Server 201 SvS Prep", alliance: "ALL", date: "2026-12-20", time: "18:00", note: "Dated special event" }
  ],
  customAlliances: [],
  customWardens: [],
  hiddenWardens: [],
  leaderboard: [
    { name: "Sam", alliance: "ROF", game: "Hero Memory Match (Easy)", score: "6 moves · 14s", date: "18 Dec 2026" },
    { name: "Bloomin", alliance: "HAV", game: "Whack-a-Inmate", score: "24 hits", date: "18 Dec 2026" }
  ],
  liveText: {},
  liveImages: {},
  gameEmojis: { whack: "😈", duckyLabel: "CHOMP!", bodLabel: "WHACK!", duckyBurst: ["🍽️","✨","💥","😋"], bodBurst: ["💥","⭐","⚡","🔥"], memory: ["👑","🦆","⚔️","🐉","🛡️","🐺"] },
  triviaQuestions: [
    { id: "tr-1", q: "Which Gator Dare level gives the best voucher return after the Dec 2026 update?", opts: ["Level II", "Level III → Quit While Ahead", "Level IV", "Level V"], ans: 1 },
    { id: "tr-2", q: "What time is SoA's Turmoil Surge in Server Time?", opts: ["11:30 ST", "12:00 ST", "13:00 ST", "18:00 ST"], ans: 2 },
    { id: "tr-3", q: "Who leads Never Bow Down (NBD) on Server 201?", opts: ["Bloomin", "Omar Taw", "Sam", "Squeak"], ans: 3 },
    { id: "tr-4", q: "What time is HAV's Cage 1 in Server Time?", opts: ["12:00 ST", "17:30 ST", "18:00 ST", "No Cage"], ans: 2 },
    { id: "tr-5", q: "What UTC offset does Lands of Jail Server Time (ST) use?", opts: ["UTC+00:00", "UTC-02:00", "UTC-05:00", "UTC+03:00"], ans: 1 },
    { id: "tr-6", q: "When should you use Cavity Shields in Gator Dare?", opts: ["Level I", "On the 2nd press from Level II to III", "Level V only", "Never"], ans: 1 },
    { id: "tr-7", q: "Which alliance holds Cage 1 at 12:00 ST on Server 201?", opts: ["HAV", "SoA", "ROF", "NBD"], ans: 2 }
  ],
  admins: [
    {
      username: "sam9128",
      pass: "",
      label: "Sam (Owner)",
      isOwner: true,
      roleTier: "owner",
      rank: 100,
      perms: { siteEditor: true, manageAdmins: true, vipRoster: true, migrations: true, riddles: true, games: true, omar: true, board: true, gallery: true, canDelete: true }
    }
  ],
  omarVideos: [
    {
      id: "yt-4Dk2MsLRrEg",
      title: "Lands of Jail - Romantic Encounter 1-5",
      note: "OmarTawGaming (@omartaw1) · Lands of Jail guide",
      youtubeId: "4Dk2MsLRrEg"
    },
    {
      id: "yt-fSwwfRhkIKw",
      title: "LAND OF JAIL SVS 201 vs 209 OmarTaw",
      note: "OmarTawGaming (@omartaw1) · Server 201 SvS Battle",
      youtubeId: "fSwwfRhkIKw"
    },
    {
      id: "yt-arg1Kr4IQ3U",
      title: "Land Of Jail Sea of Sand Battle 201, 210 & 212",
      note: "OmarTawGaming (@omartaw1) · SandSea War",
      youtubeId: "arg1Kr4IQ3U"
    }
  ],
  roster: [
    { name: "Queen Bloomin", alliance: "HAV", t11: "Yes", troops: "Infantry / Rider", heroes: "HAV R5 Rally Lead", power: "Verified T11" },
    { name: "Omar Taw", alliance: "SoA", t11: "Yes", troops: "T11 Rally Lead", heroes: "SoA R5 · Omar TV", power: "Verified T11" },
    { name: "Sam", alliance: "ROF", t11: "Yes", troops: "T11 Endgame", heroes: "ROF R5 · Strategy Lead", power: "Verified T11" },
    { name: "Squeak", alliance: "NBD", t11: "Yes", troops: "Mixed Combat", heroes: "NBD R5 Command", power: "Verified Lead" },
    { name: "Tension", alliance: "HAV", t11: "Yes", troops: "Support / Rally", heroes: "T11 Excel Roster Keeper", power: "Verified Officer" }
  ],
  submissions: {},
  boardPosts: [
    { channel: "announcements", author: "Server 201 Council", date: "18 Dec 2026", text: "Welcome to Cellblock 201! Built so every Server 201 player — anywhere in the world — can read rules, strategies, gift codes, and event schedules in one place without needing Discord." },
    { channel: "announcements", author: "Sam", date: "18 Dec 2026", text: "📺 Omar TV is now linked directly to @omartaw1! Check the Home page for active Gift Codes and the live Server Time (ST) countdown." },
    { channel: "rules", author: "Server 201 Council", date: "18 Dec 2026", text: "1) Server 201 NAP: HAV, SoA, ROF, and NBD operate under full alliance peace — zero attacks on alliance cities, banners, or HQs." },
    { channel: "rules", author: "Server 201 Council", date: "18 Dec 2026", text: "2) Tile-Hit Policy: Zero gathering tile hits across Server 201 outside approved Kill Events. Report accidental hits to R4/R5 immediately." },
    { channel: "rules", author: "Server 201 Council", date: "18 Dec 2026", text: "3) SvS Prep & War: Save speedups, hero shards, and chief gear for SvS Prep days. Shield up 15 minutes before Red Zone opens if offline!" },
    { channel: "strategies", author: "Sam", date: "18 Dec 2026", text: "Gator Dare Optimal Loop (post-Dec 2026): Push to Level III → Quit While Ahead → Restart (38.2% reach rate; ~2.28 material & 13.07 Gator Coins per voucher). Use Cavity Shields on the 2nd press from Level II to III." },
    { channel: "strategies", author: "Server 201 Council", date: "18 Dec 2026", text: "Cage & Turmoil Surge Tip: Check the live Server Time (ST = UTC-02:00) clock in the top bar and join rallies 2 minutes early with your highest-tier combat troops (no T1 fillers!)." },
    { channel: "global-chat", author: "Server 201", date: "18 Dec 2026", text: "🌐 Welcome to Global Chat! Use the language selector in the top bar to switch between 30 world languages and share updates with Server 201 teammates anywhere." }
  ],
  newsMeta: {},
  myNewsReacts: {},
  newsArticles: [
    {
      id: "news-omar-needs-glasses",
      tag: "Gossip",
      title: "🚨 BREAKING NEWS: OMAR URGENTLY NEEDS GLASSES! 👓",
      excerpt: "An incident from the Server Supreme nearly two months ago has finally come to light: Omar aimed a solo attack at a tower — and somehow hit DELULU instead.",
      body: "📰 THE 201 DAILY – UNFILTERED NEWS\n\nAn incident from the Server Supreme nearly two months ago has finally come to light, and eyewitnesses are still questioning what exactly happened.\n\nAt the time, Omar had just joined HAV, while our anonymous witness was apparently still serving in SOA.\n\nDuring what should have been a perfectly ordinary tower operation, Omar decided to launch a solo attack.\n\nHis target? The tower.\n\nHis actual victim? DELULU.\n\nYes, you read that correctly.\n\nSomewhere between the battlefield and his target selection, Omar's eyesight apparently decided to take an early retirement.\n\nMilitary experts are still trying to understand how someone can confuse a tower with an actual player. Was it poor eyesight? Tactical genius? Or simply Omar being Omar?\n\nSources close to the incident report that Delulu was probably wondering what she had done to deserve this unexpected attention.\n\nOur official recommendation: Omar, forget the next tower rally. Your next destination should be an optician. 👓\n\n🗞️ THE 201 DAILY – Where the truth hurts, but the headlines hurt even more.",
      author: "THE 201 DAILY · Unfiltered News",
      date: "19 Dec 2026",
      img: "./assets/news-omar-glasses.jpg",
      featured: true
    },
    {
      id: "news-omar-no-hearing",
      tag: "Gossip",
      title: "The Great 201 'NO!' Hearing: Omar Spotted Teleporting Away From His Own R4s Again",
      excerpt: "Witnesses across Son of Anarchy report another 'accidental' random teleport right before pre-SvS belly dance warmups. Omar's official statement remains a single word.",
      body: "Cellblock 201 woke up to chaos on Tuesday morning after SoA boss Omar Taw vanished from his hive coordinates for the third time this month — just minutes after his R4s asked for rally assignments.\n\nAccording to multiple witnesses in World Chat, Omar insisted it was '100% tactical survival instinct' and immediately answered every follow-up question with a firm, booming 'NO!'\n\nMeanwhile, Haven's Queen Bloomin offered a brief comment from across the yard: 'Sorry Omar, try harder — Omar who?' SoA officers have confirmed the mandatory pre-SvS belly dance session will proceed on schedule regardless of where Omar lands next.",
      author: "By the Chronicles desk · Server 201",
      date: "18 Dec 2026",
      img: "./assets/omar-poster.jpg",
      featured: false
    },
    {
      id: "news-bloomin-rations",
      tag: "Server News",
      title: "Queen Bloomin Extends Life Sentence on 201 — Vegemite & Pineapple Pizza Back on the Menu",
      excerpt: "Haven's Commander celebrated another season on Cellblock 201 with zero chance of parole and a fresh recruitment wave for active SvS fighters.",
      body: "Haven (HAV) headquarters was buzzing all week as Queen Bloomin reaffirmed her life sentence on Server 201 with zero parole hearings on the calendar.\n\nRations in the HAV mess hall have officially been updated to Vegemite toast and pineapple pizza — a move that sparked lively debate in World Chat but somehow boosted Cage 1 rally attendance.\n\nPlayers looking for organized SvS defense, active event schedules, and friendly banter can check the Migration tab or message HAV leadership directly.",
      author: "Haven Dispatch · Server 201",
      date: "17 Dec 2026",
      img: "./assets/bloomin-poster.jpg",
      featured: false
    },
    {
      id: "news-squeak-nbd-vibes",
      tag: "Prison Life",
      title: "Squeak & NBD Keep the Yard Smiling — Good Vibes Confirmed Stronger Than T11 Rallies",
      excerpt: "Never Bow Down's R5 continues to prove that kindness, team spirit, and showing up for friends makes Server 201 feel like home.",
      body: "In a game full of loud trash-talk and late-night SvS alarms, Never Bow Down (NBD) R5 Squeak has quietly become one of the most loved leaders on Server 201.\n\nTeammates across HAV, SoA, ROF, and NBD say Squeak is always the first to check in on players, brighten up World Chat, and back up allies whenever reinforcements are needed.\n\n'You don't have to shout to lead a great alliance,' one NBD officer told the Chronicles desk. 'Squeak brings the warmest heart on 201 — and NBD always has her back.'",
      author: "Cellblock Desk · Server 201",
      date: "16 Dec 2026",
      img: "./assets/squeak-poster.jpg",
      featured: false
    },
    {
      id: "news-svs-united-front",
      tag: "Battle Report",
      title: "Server 201 SvS War Room: HAV, SoA, ROF & NBD Lock In United Front (Sam Responds With 🙄)",
      excerpt: "All four alliances confirmed full NAP coordination, shield timers, and rally leads ahead of the next SvS showdown.",
      body: "Leaders from Haven (HAV), Son of Anarchy (SoA), Rise of Farkers (ROF), and Never Bow Down (NBD) wrapped up their pre-SvS strategy huddle with a unified plan for Server 201.\n\nKey reminders for every inmate: save speedups and shards for Prep days, join rallies with top-tier combat troops only, and pop a shield 15 minutes before Red Zone opens if stepping away.\n\nWhen asked for a closing motivational speech, ROF R5 Sam leaned back on his couch, took a deep breath, and typed a single '🙄' into Council Chat before going right back to relaxing.",
      author: "Tactical Desk · Server 201",
      date: "15 Dec 2026",
      img: "./assets/hero-bg.jpg",
      featured: false
    }
  ]
};

const ALLIANCES = [
  {
    code: "HAV",
    name: "Haven",
    lead: "Queen Bloomin",
    color: "#e6b85c",
    img: "./assets/bloomin-poster.jpg",
    cage: "Cage 1: 18:00 ST · Cage 2: 11:30 ST",
    turmoil: "12:00 ST",
    crystal: "18:00 ST",
    sandsea: "18:00 ST",
    blurb: "Server 201's golden fortress led by Queen Bloomin — organized SvS rallies, Vegemite rations, and zero-drama teamwork."
  },
  {
    code: "SoA",
    name: "Son of Anarchy",
    lead: "Omar Taw",
    color: "#f5c451",
    img: "./assets/omar-poster.jpg",
    cage: "Cage 1: 17:30 ST · Cage 2: 12:30 ST",
    turmoil: "13:00 ST",
    crystal: "17:30 ST",
    sandsea: "17:30 ST",
    blurb: "Led by Omar Taw (@omartaw1) — heavy hitters, Omar TV highlights, and legendary accidental random teleports."
  },
  {
    code: "ROF",
    name: "Rise of Farkers",
    lead: "Sam",
    color: "#36d6a0",
    img: "./assets/sam-poster.jpg",
    cage: "Cage 1: 12:00 ST",
    turmoil: "12:00 ST",
    crystal: "12:00 ST",
    sandsea: "12:00 ST",
    blurb: "Led by Sam — endgame strategy, chill vibes, and official Server 201 headquarters of 🙄."
  },
  {
    code: "NBD",
    name: "Never Bow Down",
    lead: "Squeak",
    color: "#a78bfa",
    img: "./assets/squeak-poster.jpg",
    cage: "Schedule in Alliance Chat",
    turmoil: "Coordinated with 201",
    crystal: "Coordinated with 201",
    sandsea: "Coordinated with 201",
    blurb: "Led by Squeak — resilient fighters who never back down in SvS or Server 201 coalition events."
  }
];

const WARDENS = [
  {
    id: "bloomin",
    name: "Queen Bloomin",
    alliance: "HAV",
    role: "R5 · Haven",
    img: "./assets/bloomin-avatar.jpg",
    duties: "HAV Commander, SvS Council & Diplomacy",
    notes: "Armed with Vegemite, pineapple pizza, and a life sentence on Server 201."
  },
  {
    id: "omar",
    name: "Omar Taw",
    alliance: "SoA",
    role: "R5 · Son of Anarchy",
    img: "./assets/omar-poster.jpg",
    duties: "SoA Rally Lead & Omar TV Broadcaster",
    notes: "Undefeated champion of accidental random teleports and belly-dance warmups."
  },
  {
    id: "sam",
    name: "Sam",
    alliance: "ROF",
    role: "R5 · Rise of Farkers",
    img: "./assets/sam-poster.jpg",
    duties: "Always here for Server 201 — good vibes, late-night laughs & loyal friends ✨",
    notes: "Professional couch potato and official CEO of 🙄."
  },
  {
    id: "squeak",
    name: "Squeak",
    alliance: "NBD",
    role: "R5 · Never Bow Down",
    img: "./assets/squeak-poster.jpg",
    duties: "NBD Commander & Coalition Defense",
    notes: "Small name, huge rallies — always ready when Server 201 calls."
  }
];
