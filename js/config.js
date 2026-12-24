/* ============ THINGS THAT ARE FUN TO CHANGE ============ */
const START={hp:40,mp:12,atk:9,def:3};          // the hero at level 1
const PER_LEVEL={hp:8,mp:2,atk:2,def:1};        // gained on every level up
const TRAINING=[                                 // three of these show up on each level up
  {n:'Sharp edge',d:'+3 attack',k:'atk',v:3},{n:'Tough body',d:'+14 health',k:'hp',v:14},
  {n:'Stone skin',d:'+3 defense',k:'def',v:3},{n:'Calm mind',d:'+6 chi',k:'mp',v:6}];
const BIG_TRAINING=[{above:100,times:16},{above:50,times:8},{above:30,times:4},{above:15,times:2}]; // the cards give more above these levels, highest first
// film: the small cutscene before a skill. time: seconds. shout: what stands under the name
const JUTSU=[
  {n:'Petal Blade',film:{id:'petal',time:1.7,shout:'Bloom!'},lv:1,mp:4,m:1.8,hits:1,d:'One strong cut',anim:'petal',element:'flower'},
  {n:'Healing Breeze',film:{id:'breeze',time:1.7,shout:'Gentle wind, heal me!'},lv:3,mp:6,heal:.45,d:'Get health back'},
  {n:'Shadow Clones',film:{id:'clones',time:1.8,shout:'Which one is the real me?'},lv:5,mp:9,m:.95,hits:3,d:'Three quick hits',anim:'clones'},
  {n:'Wisteria Storm',film:{id:'storm',time:1.9,shout:'Dance, petals!'},lv:7,mp:15,m:2.88,hits:2,d:'Two giant storms of cuts',anim:'storm',element:'flower'},
  {n:'Frost Fang',film:{id:'frost',time:1.9,shout:'Bite, winter!'},lv:13,mp:18,m:2.3,hits:2,d:'Two icy cuts',anim:'frost',element:'ice'},
  {n:'Dragon Flame',film:{id:'flame',time:2.1,shout:'Roar, dragon of fire!'},lv:19,mp:28,m:2.5,hits:3,d:'Three burning cuts',anim:'flame',element:'fire'},
  {n:'Thunder Step',film:{id:'bolt',time:2.2,shout:'Too fast to see!'},lv:30,mp:36,m:2.6,hits:4,d:'Four cuts as fast as lightning',anim:'bolt',element:'lightning'},
  {n:'Phoenix Dance',film:{id:'phoenix',time:2.4,shout:'Rise from the ashes!'},lv:42,mp:48,m:2.8,hits:5,d:'Your strongest move',anim:'phoenix',element:'fire'}];
// Rest after a skill, in turns: one for every step its strength reaches, so 3 is the most. Strength is power times hits; healing counts as heal times this number.
const COOLDOWN={steps:[2,3.5,7],healing:10};
// Multiplayer. A server ID is one of these words and four numbers.
const SERVER_WORDS=['WOLF','FOX','KITE','ONI','YETI','LAVA','SNOW','MOCHI','NINJA','TIGER','PANDA','LOTUS','STORM','DRAGON','PETAL','KOI'];
const NICKNAMES={first:['Brave','Sleepy','Sneaky','Speedy','Lucky','Fluffy','Mighty','Silent','Funny','Clever','Golden','Tiny','Frosty','Fiery','Happy','Wild'],
  second:['Fox','Panda','Tiger','Otter','Owl','Dragon','Rabbit','Turtle','Falcon','Kitten','Badger','Crane','Wolf','Gecko','Penguin','Koala']};
const GREETINGS=[{id:'hi',text:'Hi!'},{id:'help',text:'Help me fight!'},{id:'follow',text:'Follow me!'},{id:'wait',text:'Wait for me!'},{id:'nice',text:'Nice one!'},{id:'bye',text:'Bye bye!'}];
const HELP={power:.5,reach:5,most:3};            // friends in battle. power: .5 is half your attack. reach: how close they must stand, in map squares
const MAP_NAMES={town:'the wisteria village',dungeon:'the bamboo grove',village:'Snowbell Village',snow:'the Snowy Mountains',emberfall:'Emberfall Village',volcano:'the volcanoes',dojo:'a dojo',icedojo:'a dojo',firedojo:'a dojo',
  trail:'the quiet path',hollow:'Glowmoss Village',deep:'the Underground',cavedojo:'a dojo',caveinn:'the Moss Inn',caveshop:'the cave shop',cavehome:'a cave house',ropecave:'the rope cave',city:'Hoshizora City'};
// Villagers greet you. close: how near you must be. time: seconds one hello takes. gap: seconds before somebody else may start.
// forget: seconds you must be away before they greet you again
const WELCOME={close:2.8,time:3,gap:2.4,forget:6};
// Your name: the most letters it can have, and what villagers say with it
const NAME_LENGTH=14;
const NAMED_HELLOS=['Hi, {you}!','{you}! Good to see you!','Hello, {you}!'];
const HELLOS={
  elder:{move:'bow',says:['Ah, my young ninja!','Good to see you!','The wisteria missed you.']},
  smith:{move:'wave',says:['Hey there! Need a sword?','Hot steel, fresh today!','Welcome, welcome!']},
  tea:{move:'wave',says:['Hello, dear! Tea?','Come in, sit down!','You look hungry!']},
  kid:{move:'jump',says:['It is you! It is you!','Hi hi hi!','Can I be a ninja too?']},
  nekomi:{move:'cheer',says:['Meow! Hello!','Do you smell fish too?','Purrfect day, right?']},
  mei:{move:'wave',says:['Come in from the cold!','Hello! Warm soup?','A bed is ready for you!']},
  goro:{move:'wave',says:['Hello, customer!','Best prices in the snow!','Come look at my stuff!']},
  chief:{move:'bow',says:['Greetings, brave one.','You honor our village.','Stay warm, young ninja.']},
  pon:{move:'jump',says:['Hi! Snowball fight?','You came back!','Look, look, a ninja!']},
  fisher:{move:'wave',says:['Shhh... oh, hello!','Hi! Mind the fish.','Nice to see you!']},
  guard:{move:'bow',says:['Safe travels, ninja!','All quiet at the gate.','Good day!']},
  akari:{move:'wave',says:['Hello! Come and rest!','You are here! Hooray!','Mind the hot floor!']},
  kazan:{move:'wave',says:['Hot deals! Very hot!','Hey, ninja! Over here!','Hello, my friend!']},
  homura:{move:'bow',says:['Your fire burns bright.','Greetings, young flame.','It is good to see you.']},
  hibi:{move:'jump',says:['Hi! I love salamanders!','Woah, a real ninja!','Hey! Hey! Over here!']},
  kaji:{move:'cheer',says:['Hello! Lunch is ready!','Do you like it spicy?','My best customer!']},
  rin:{move:'bow',says:['Ninja! Good to see you.','The gate is safe.','Be careful out there!']},
  aiko:{move:'wave',says:['Over here! Hello!','Come warm your hands!','You look cold!']},
  tama:{move:'bow',says:['Hello, child from above.','Mind your step, dear.','What a lovely surprise!']},
  pip:{move:'jump',says:['Hi! Button says hi too!','You are back! Yay!','Look how I glow!']},
  nagi:{move:'wave',says:['Hello! Fish are asleep.','Hey there, sky person!','Quiet day. Nice, right?']},
  oboro:{move:'bow',says:['Hello. I heard you coming.','Watch the dark, ninja.','Good to see you.']},
  mosu:{move:'wave',says:['Welcome to the Moss Inn!','Soft beds, no bugs!','Hello! Sleepy?']},
  sabi:{move:'wave',says:['Welcome to my shop!','Shiny things! Look!','Hello, hello!']},
  sumi:{move:'cheer',says:['A visitor! How lovely!','Come in, come in!','Hello, dear!']},
  dot:{move:'jump',says:['Hi! Want to play?','You came to my house!','Boo! Haha!']},
  master:{move:'bow',says:['Ready to train?','Welcome to my dojo.','Show me your spirit!']},
  aoi:{move:'bow',says:['Welcome to our city!','Trains are always on time!','Do you need help?']},
  ken:{move:'wave',says:['Welcome! Come on in!','Hot buns, just ready!','Open all day, all night!']},
  yui:{move:'bow',says:['Good evening! A room?','Our beds are so soft!','You look tired, dear.']},
  haru:{move:'cheer',says:['Ramen! Hot ramen!','Extra egg for you!','Hey! Are you hungry?']},
  riku:{move:'jump',says:['Whoa! Cool costume!','Is that sword REAL?','I got the high score!']},
  sora:{move:'wave',says:['Can I take a photo?','Your outfit is amazing!','Hi! Nice cat!']},
  mori:{move:'bow',says:['Look left and right!','Please use the crossing.','Good evening!']},
  dreamer:{move:'wave',says:['I dreamed you would come.','Hello, sleepy ninja.','Breathe in... hello!']}};
// What villagers also say after you beat the boss of their village
const THANKS={
  town:{after:'won',says:['Our hero is here!','Thank you for the light!']},
  village:{after:'wonSnow',says:['You beat the yeti! Wow!','Thank you for the sunshine!']},
  emberfall:{after:'wonFire',says:['The phoenix burns again!','You saved our village!']},
  hollow:{after:'wonDeep',says:['You brought our star back!','Our light from above!']}};
const FALL_AT=13;                                // how far right the ground breaks on the quiet path
const HOLE={x:14.2,y:7,wide:2.7,high:1.5};       // the hole that stays there after your first fall, in map squares
// Where the dream guides can send you, once you have been there. known: what the hero needs. x and y: where you wake up.
const DREAM_SPOTS=[
  {map:'town',name:'Wisteria village',note:'Home, sweet home',x:12.5,y:9.6},
  {map:'dungeon',name:'Bamboo grove',note:'By the red gate',known:'quest',x:1.6,y:13},
  {map:'village',name:'Snowbell Village',note:'Brrr!',known:'seenSnow',x:12.5,y:10},
  {map:'snow',name:'Snowy Mountains',note:"By Aiko's camp",known:'seenSnow',x:6,y:15},
  {map:'emberfall',name:'Emberfall Village',note:'Warm and cozy',known:'seenFire',x:12.5,y:10},
  {map:'volcano',name:'Volcanoes',note:'Watch out for lava',known:'seenFire',x:1.6,y:15},
  {map:'hollow',name:'Glowmoss Village',note:'Soft moss, no sun',known:'seenDeep',x:12.5,y:10},
  {map:'deep',name:'The Underground',note:'Bring your courage',known:'seenDeep',x:1.6,y:20},
  {map:'ropecave',name:'The rope cave',note:'Behind the last boss',known:'wonDeep',x:3,y:6.9},
  {map:'city',name:'Hoshizora City',note:'So many lights!',known:'seenCity',x:18.6,y:15.4}];
// The city above the rope cave. lanes: y is where the wheels are, dir 1 drives right. see: how far ahead a driver looks. gap: space between cars. out: how far they drive off the map
const CITY={width:46,lanes:[{y:11.7,dir:1},{y:13.6,dir:-1}],speed:5,see:3.6,gap:3.4,out:3};
const CARS=[{lane:0,x:4,kind:'taxi'},{lane:0,x:17,kind:'van'},{lane:0,x:33,kind:'pink'},{lane:1,x:9,kind:'mint'},{lane:1,x:28,kind:'taxi'},{lane:1,x:41,kind:'white'}];
// Special moves of the bosses. power: how hard each hit is (1 is a normal attack). speed: ms you have to react, bigger is easier.
const BOSS_MOVES={
  spin:{name:'Spinning Club',hint:'Block all three!',power:.5,speed:[950,790,640]},
  freeze:{name:'Deep Freeze',hint:'Block, or you turn to ice!',power:.9,speed:850},
  rain:{name:'Lava Rain',hint:'Get ready to dodge!',power:.3,speed:1150,waves:5},
  dark:{name:'Lights Out',hint:'Count the beats: 1, 2, 3, BLOCK!',power:.5,speed:[1800,1600,1400]}};
// Side quests. kind: beat monsters, bring loot, or find something lost on a map. level: when the villager asks you.
const QUESTS=[
  {id:'kite',who:'kid',name:'Kenji',home:'town',title:'The lost kite',level:1,kind:'find',map:'dungeon',x:16.4,y:20.8,prize:{gold:40,rice:2},task:'Find the red kite in the bamboo grove',
    ask:'My red kite flew away! It landed in the south of the bamboo grove. Can you get it back for me?',wait:'Did you see my kite? It is somewhere in the south of the grove.',found:"Kenji's kite! It is a little scratched, but it can still fly.",thanks:'MY KITE! You are the best ninja in the whole world!'},
  {id:'cups',who:'tea',name:'Hana',home:'town',title:'Shell teacups',level:3,kind:'bring',target:'kappa',count:2,prize:{gold:60,tea:4},task:'Bring 2 kappa shells to Hana',
    ask:'All my teacups broke! Kappa shells make wonderful cups. Could you bring me 2 of them?',wait:'I still need kappa shells for my cups.',thanks:'Oh, these are perfect! Here, the first tea is for you.'},
  {id:'tools',who:'smith',name:'Tetsu the smith',home:'town',title:'The stolen hammers',level:5,kind:'beat',target:'ninja',count:2,prize:{gold:100,charm:'clover'},task:'Beat 2 Shadow Ninjas',
    ask:'Shadow Ninjas stole my best hammers! Teach them a lesson. Beat 2 of them for me. If they are gone, rest at the tea house and they come back.',wait:'Those Shadow Ninjas are still laughing at me.',thanks:'Ha! They gave everything back and said sorry. This lucky clover is for you.'},
  {id:'mitten',who:'pon',name:'Pon',home:'village',title:'One cold hand',level:10,kind:'find',map:'snow',x:20.4,y:22.2,prize:{gold:200,rice:3},task:'Find the red mitten in the Snowy Mountains',
    ask:'I lost my red mitten, and now one hand is FREEZING! It must be in the south, where the wolves live.',wait:'Brrr. My mitten is in the south, near the Frost Wolves.',found:'A tiny red mitten! A wolf was using it as a pillow.',thanks:'My mitten! It smells like wolf now. I LOVE it!'},
  {id:'bait',who:'fisher',name:'Taro the fisher',home:'village',title:'Fish love peaches',level:14,kind:'bring',target:'monkey',count:3,prize:{gold:300,tea:4},task:'Bring 3 frozen peaches to Taro',
    ask:'The fish here only like frozen peaches. Snow Monkeys have lots! Could you bring me 3?',wait:'No peaches, no fish. No fish, sad Taro.',thanks:'Look, they are jumping already! Take this. You earned it.'},
  {id:'howl',who:'guard',name:'Ren the guard',home:'village',title:'Too much howling',level:12,kind:'beat',target:'wolf',count:3,prize:{gold:350,charm:'flake'},task:'Beat 3 Frost Wolves',
    ask:'The Frost Wolves howl all night, and nobody can sleep. Can you beat 3 of them? If they are gone, rest at the inn and they come back.',wait:'AWOOOO. That is all I hear. All night.',thanks:'So quiet... I slept like a rock! Please take this snowflake charm.'},
  {id:'sparky',who:'hibi',name:'Hibi',home:'emberfall',title:'Baby Sparky',level:25,kind:'find',map:'volcano',x:18.8,y:26.2,prize:{gold:600,rice:4},task:'Find Sparky, the baby salamander, in the volcanoes',
    ask:'Mister Toasty has a baby sister called Sparky, and she ran away! I think she went south, where the Magma Golems live.',wait:'Please find Sparky! She is in the south of the volcanoes, and she is very small.',found:'Sparky! She sneezes a tiny flame and climbs onto your shoulder.',thanks:'SPARKY! You are home! Mister Toasty is so happy he set my shoe on fire!'},
  {id:'soup',who:'kaji',name:'Kaji the cook',home:'emberfall',title:'Lava claw soup',level:27,kind:'bring',target:'crab',count:3,prize:{gold:800,rice:3,tea:3},task:'Bring 3 lava claws to Kaji',
    ask:'I want to cook the hottest soup in the world! I need 3 lava claws from the Lava Crabs.',wait:'The soup is waiting for lava claws. So is my tummy.',thanks:'Mmm! It burned a hole in my spoon. PERFECT soup!'},
  {id:'gate',who:'rin',name:'Rin the guard',home:'emberfall',title:'Guard the gate',level:35,kind:'beat',target:'samurai',count:3,prize:{gold:1200,charm:'egg'},task:'Beat 3 Obsidian Samurai',
    ask:'The Obsidian Samurai are planning to attack our gate. Beat 3 of them before they come! If they are gone, rest at the inn and they come back.',wait:'I can hear their armor clanking at night. Hurry!',thanks:'They ran away! You saved the village. We found this egg in the ashes. It is still warm!'},
  {id:'marble',who:'pip',name:'Pip',home:'hollow',title:'The sky marble',level:50,kind:'find',map:'deep',x:15.5,y:33.6,prize:{gold:2000,rice:4},task:'Find the blue marble in the Underground',
    ask:'I lost my blue marble! Grandma says it is the same color as the sky. I have never seen the sky. It rolled away to the south-west!',wait:'My marble is in the south-west, near the lake. It is very round.',found:'A blue marble with a tiny white cloud inside. So this is what Pip thinks the sky looks like.',thanks:'My sky! Is the real one this small too?'},
  {id:'stew',who:'nagi',name:'Nagi the fisher',home:'hollow',title:'Moon jelly dessert',level:55,kind:'bring',target:'slime',count:2,prize:{gold:2500,rice:3,tea:4},task:'Bring 2 moon jellies to Nagi',
    ask:'I want to make a dessert that glows. Moon Slimes have the best jelly! Could you bring me 2?',wait:'No jelly yet? It should wobble and glow.',thanks:'It wobbles! It glows! It is looking at me! Perfect.'},
  {id:'ghosts',who:'oboro',name:'Oboro the guard',home:'hollow',title:'Lost lights',level:75,kind:'beat',target:'wisp',count:2,prize:{gold:4000,charm:'firefly'},task:'Calm 2 Lost Lights',
    ask:'The Lost Lights wander in the dark because they forgot the way home. Beat 2 of them, and they will remember. If they are gone, rest at the inn and they come back.',wait:'I can still see them floating around, all sad.',thanks:'Did you see? They flew straight up, all the way home. One of them left this for you.'}];
// Elements. An attack does ELEMENT_BOOST times the damage to every element in its beats list
const ELEMENT_BOOST=2;
const ELEMENTS={
  fire:{name:'Fire',color:'#ff7a2f',beats:['ice']},ice:{name:'Ice',color:'#6fc8ff',beats:['fire']},
  lightning:{name:'Lightning',color:'#ffe14d',beats:['water']},flower:{name:'Flower',color:'#ff8fc0',beats:['shadow','water']},
  water:{name:'Water',color:'#5f9bf0',beats:[]},shadow:{name:'Shadow',color:'#b48cf2',beats:[]}};
const FOES={ // best: the level we tell players to fight a boss at. xp: what you learn from beating it. charge: how often (in turns) it winds up a heavy attack
  lamp:{n:'Lantern Ghost',element:'fire',hp:30,atk:9,def:0,gold:15,xp:10,art:'lamp',say:'licks the air with a fiery tongue'},
  umb:{n:'Umbrella Yokai',element:'shadow',hp:58,atk:12,def:2,gold:18,xp:16,art:'umb',say:'hops at you on one foot'},
  kappa:{n:'Kappa',element:'water',hp:92,atk:16,def:5,gold:22,xp:24,art:'kappa',charge:4,say:'slaps with a wet claw'},
  fox:{n:'Spirit Fox',element:'shadow',hp:115,atk:19,def:4,gold:26,xp:34,art:'fox',hits:2,say:'snaps twice'},
  ninja:{n:'Shadow Ninja',element:'shadow',hp:155,atk:26,def:7,gold:30,xp:46,art:'ninja',charge:4,say:'strikes from the dark'},
  storm:{n:'Storm Fox',element:'lightning',hp:180,atk:29,def:7,gold:34,xp:60,art:'fox',col:'#8fd3ff',hits:2,say:'crackles and bites'},
  capt:{n:'Shadow Captain',element:'shadow',hp:225,atk:33,def:9,gold:45,xp:76,art:'ninja',col:'#8c2338',charge:3,say:'swings a long blade'},
  oni:{n:'Kurogane the Oni',move:'spin',hp:520,atk:42,def:12,gold:200,xp:200,art:'oni',boss:1,charge:3,say:'swings his iron club',best:8,wins:'won',rage:'Kurogane roars! His skin burns red hot!'},
  // the Snowy Mountains
  hare:{n:'Ice Hare',element:'ice',hp:600,atk:60,def:12,gold:50,xp:260,art:'hare',hits:2,say:'kicks with both feet'},
  daruma:{n:'Grumpy Snowman',element:'ice',hp:850,atk:70,def:16,gold:56,xp:320,art:'daruma',charge:4,say:'throws a giant snowball'},
  wolf:{n:'Frost Wolf',element:'ice',hp:1000,atk:86,def:16,gold:64,xp:400,art:'wolf',hits:2,say:'bites with icy teeth'},
  monkey:{n:'Snow Monkey',element:'ice',hp:1150,atk:104,def:18,gold:72,xp:480,art:'monkey',charge:4,say:'swings its long arms'},
  lady:{n:'Snow Lady',element:'ice',hp:1600,atk:126,def:20,gold:84,xp:580,art:'lady',charge:3,say:'blows a freezing wind'},
  golem:{n:'Ice Golem',element:'ice',hp:1650,atk:142,def:28,gold:100,xp:700,art:'golem',charge:3,say:'slams down its icy fists'},
  yeti:{n:'Yeti',move:'freeze',element:'ice',hp:5500,atk:400,def:26,gold:800,xp:1500,art:'yeti',boss:1,charge:3,say:'pounds the ground',best:25,wins:'wonSnow',rage:'The yeti roars! A blizzard howls around it!'},
  imp:{n:'Fire Imp',element:'fire',hp:4400,atk:470,def:26,gold:130,xp:1800,art:'imp',hits:2,say:'throws sparks'},
  bat:{n:'Ash Bat',element:'fire',hp:5400,atk:530,def:28,gold:150,xp:2300,art:'bat',hits:2,say:'dives at you'},
  crab:{n:'Lava Crab',element:'fire',hp:7800,atk:610,def:38,gold:170,xp:2900,art:'crab',charge:4,say:'snaps its burning claws'},
  sala:{n:'Flame Salamander',element:'fire',hp:9500,atk:700,def:36,gold:190,xp:3500,art:'sala',charge:4,say:'breathes fire'},
  samurai:{n:'Obsidian Samurai',element:'fire',hp:11800,atk:810,def:42,gold:220,xp:4200,art:'samurai',charge:3,say:'swings a black glass sword'},
  magma:{n:'Magma Golem',element:'fire',hp:15200,atk:940,def:46,gold:250,xp:5000,art:'magma',charge:3,say:'smashes the ground'},
  infernos:{n:'Infernos',move:'rain',element:'fire',hp:23000,atk:2600,def:50,gold:3000,xp:15000,art:'infernos',boss:1,charge:3,say:'throws a wave of lava',best:50,wins:'wonFire',rage:'Infernos explodes with rage! The whole volcano shakes!'},
  // the Underground
  beetle:{n:'Glow Beetle',element:'shadow',hp:28900,atk:2400,def:44,gold:300,xp:6800,art:'beetle',hits:2,say:'snaps its shiny jaws'},
  shroom:{n:'Grumpy Mushroom',element:'shadow',hp:31400,atk:2640,def:45,gold:320,xp:7600,art:'shroom',charge:4,say:'puffs a cloud of spores'},
  frog:{n:'Echo Frog',element:'water',hp:34000,atk:2880,def:46,gold:340,xp:8200,art:'frog',charge:4,say:'croaks so loud that it hurts'},
  slime:{n:'Moon Slime',element:'water',hp:36600,atk:3040,def:47,gold:360,xp:9000,art:'slime',hits:2,say:'bounces on your head'},
  spider:{n:'Crystal Spider',element:'shadow',hp:39100,atk:3280,def:48,gold:380,xp:10000,art:'spider',hits:2,say:'strikes with sharp crystal legs'},
  angler:{n:'Lantern Fish',element:'water',hp:41600,atk:3520,def:49,gold:400,xp:11000,art:'angler',charge:4,say:'bites from behind its little light'},
  mole:{n:'Digger Mole',element:'shadow',hp:44200,atk:3760,def:50,gold:420,xp:12000,art:'mole',charge:3,say:'swings its giant claws'},
  eel:{n:'River Eel',element:'water',hp:46800,atk:4000,def:50,gold:440,xp:13000,art:'eel',hits:2,say:'zaps you with a splash'},
  wisp:{n:'Lost Light',element:'shadow',hp:49300,atk:4240,def:51,gold:470,xp:14200,art:'wisp',hits:2,say:'whispers something cold'},
  knight:{n:'Drowned Samurai',element:'water',hp:52700,atk:4560,def:52,gold:500,xp:15500,art:'knight',charge:3,say:'swings a rusty, dripping sword'},
  guardian:{n:'Stone Guardian',element:'shadow',hp:56100,atk:4880,def:54,gold:540,xp:17000,art:'guardian',charge:3,say:'drops its heavy stone fists'},
  crystal:{n:'Crystal Golem',element:'shadow',hp:61200,atk:5200,def:56,gold:600,xp:18500,art:'crystal',charge:3,say:'throws a shining rock'},
  below:{n:'THE ONE BELOW THE WORLD',move:'dark',element:'shadow',hp:250000,atk:15000,def:58,gold:20000,xp:80000,art:'below',boss:1,charge:3,say:'reaches out of the dark',best:100,wins:'wonDeep',rage:'All of its eyes open at once. The whole underground trembles!'}};
// Where every monster lives: which one, then how far right and how far down on the map
const SPAWNS={
  dungeon:[['lamp',8.5,13],['umb',14.5,15],['kappa',11.5,5],['fox',11,22],['ninja',24,11.5],['storm',24,5],['capt',24.2,22.5],['oni',34.5,13]],
  snow:[['hare',15,12.8],['hare',18.5,16.4],['daruma',15.5,4.5],['daruma',19.5,5.5],['wolf',14.5,23],['wolf',18.5,25.4],
    ['monkey',27,12.4],['monkey',30,17],['lady',27,4.2],['lady',31,5],['golem',26.5,24],['golem',30.5,25.2],['yeti',40.5,14.5]],
  volcano:[['imp',7.5,12.6],['imp',10.4,17.2],['bat',7,4.4],['bat',12,5.6],['crab',6.5,24],['crab',12,25.6],
    ['sala',19.6,12],['sala',25,17.6],['samurai',20.5,3.6],['samurai',26.4,4.4],['magma',20.6,25],['magma',26.4,25.8],['infernos',40.5,14.5]],
  deep:[['beetle',7.5,6],['beetle',15.5,10.6],['beetle',21,17.5],['shroom',7,33],['shroom',15.5,29],['shroom',21,22],
    ['frog',6.6,28.6],['frog',12.5,34.4],['slime',11,10],['slime',22.4,20.6],['spider',26,5],['spider',36,9.6],['angler',30,9.4],['angler',26,34.6],
    ['mole',26,30],['mole',36.4,30],['eel',30.5,17.2],['eel',38,22.4],['wisp',46.4,5],['wisp',55,9.8],['knight',46.6,17.4],['knight',54.6,22],
    ['guardian',46,34.4],['guardian',55.4,30],['crystal',51.5,10],['crystal',50.5,34.6],['below',66,19]]};
const FIRST_ID={dungeon:0,snow:100,volcano:200,deep:300};             // saves remember beaten monsters by number, so do not change these
const SNOW_LEVEL=10;                             // the level that opens the snowy path
// What each monster drops. sell: gold at the forge. luck: chance of its charm (.25 is 1 in 4, 1 is always)
const DROPS={
  lamp:{name:'Ghost ember',sell:3,charm:'ember',luck:.25},umb:{name:'Magic paper',sell:4,charm:'paper',luck:.25},
  kappa:{name:'Kappa shell',sell:6,charm:'shell',luck:.25},fox:{name:'Spirit fur',sell:7,charm:'bell',luck:.25},
  ninja:{name:'Smoke pellet',sell:9,charm:'mask',luck:.25},storm:{name:'Storm spark',sell:10,charm:'bolt',luck:.25},
  capt:{name:'Captain badge',sell:14,charm:'crest',luck:.35},oni:{name:'Oni horn',sell:60,charm:'heart',luck:1},
  hare:{name:'Snow fluff',sell:16,charm:'boots',luck:.25},daruma:{name:'Magic carrot',sell:18,charm:'wool',luck:.25},
  wolf:{name:'Wolf fang',sell:21,charm:'fang',luck:.25},monkey:{name:'Frozen peach',sell:24,charm:'peach',luck:.25},
  lady:{name:'Frozen tear',sell:28,charm:'mirror',luck:.3},golem:{name:'Ice shard',sell:34,charm:'core',luck:.3},
  yeti:{name:'Yeti fur',sell:200,charm:'crown',luck:1},
  imp:{name:'Imp tail',sell:44,charm:'spark',luck:.25},bat:{name:'Ash wing',sell:50,charm:'wing',luck:.25},
  crab:{name:'Lava claw',sell:58,charm:'claw',luck:.25},sala:{name:'Fire scale',sell:66,charm:'scale',luck:.25},
  samurai:{name:'Black glass',sell:76,charm:'shard',luck:.3},magma:{name:'Magma heart',sell:90,charm:'lavacore',luck:.3},
  infernos:{name:'Eternal flame',sell:900,charm:'sun',luck:1},
  beetle:{name:'Beetle shell',sell:110,charm:'glowdust',luck:.25},shroom:{name:'Glowing spore',sell:120,charm:'sporecap',luck:.25},
  frog:{name:'Echo stone',sell:130,charm:'echo',luck:.25},slime:{name:'Moon jelly',sell:140,charm:'jelly',luck:.25},
  spider:{name:'Crystal silk',sell:155,charm:'web',luck:.25},angler:{name:'Tiny lantern',sell:170,charm:'lure',luck:.25},
  mole:{name:'Digger claw',sell:185,charm:'drill',luck:.25},eel:{name:'Eel spark',sell:200,charm:'zap',luck:.25},
  wisp:{name:'Whispering light',sell:220,charm:'hush',luck:.3},knight:{name:'Rusty crest',sell:240,charm:'tide',luck:.3},
  guardian:{name:'Rune stone',sell:270,charm:'rune',luck:.3},crystal:{name:'Pure crystal',sell:300,charm:'prism',luck:.3},
  below:{name:'Piece of the dark',sell:5000,charm:'starheart',luck:1}};
const CHARMS={ // you can wear one at a time
  ember:{name:'Ember charm',atk:3},paper:{name:'Paper charm',def:3},shell:{name:'Shell charm',maxhp:20},bell:{name:'Fox bell',maxmp:8},
  mask:{name:'Shadow mask',def:5},bolt:{name:'Storm ring',atk:5},crest:{name:'Captain crest',atk:4,def:4},heart:{name:'Oni heart',atk:6,maxhp:30},
  boots:{name:'Snow boots',def:8},wool:{name:'Warm scarf',maxhp:50},fang:{name:'Fang necklace',atk:10},peach:{name:'Peach charm',maxmp:20},
  mirror:{name:'Ice mirror',def:12},core:{name:'Frozen core',atk:8,def:8},crown:{name:'Yeti crown',atk:14,def:8,maxhp:50},
  snowbell:{name:'Snowbell charm',atk:6,def:6,maxhp:40},
  spark:{name:'Spark charm',atk:18},wing:{name:'Bat wing charm',maxmp:45},claw:{name:'Claw charm',def:20},scale:{name:'Scale armor charm',maxhp:140},
  shard:{name:'Black glass charm',atk:14,def:14},lavacore:{name:'Lava core',atk:18,def:12,maxhp:60},sun:{name:'Infernal crown',atk:30,def:20,maxhp:150},
  clover:{name:'Lucky clover',atk:4,def:4,maxmp:15},flake:{name:'Snowflake charm',atk:10,def:10,maxhp:60},egg:{name:'Dragon egg',atk:24,def:16,maxhp:120},
  phoenix:{name:'Phoenix charm',atk:14,def:14,maxhp:90},
  glowdust:{name:'Glow dust charm',atk:34},sporecap:{name:'Mushroom charm',def:34},echo:{name:'Echo charm',maxmp:80},jelly:{name:'Jelly charm',maxhp:260},
  web:{name:'Silk charm',atk:20,def:20},lure:{name:'Little lantern charm',atk:42},drill:{name:'Digger charm',atk:46},zap:{name:'Spark ring',atk:24,maxmp:60},
  hush:{name:'Whisper charm',def:24,maxmp:70},tide:{name:'Tide charm',def:30,maxhp:200},rune:{name:'Rune charm',def:52},prism:{name:'Prism charm',atk:36,def:30,maxhp:150},
  starheart:{name:'Heart of the stars',atk:70,def:50,maxhp:400},firefly:{name:'Firefly charm',atk:32,def:26,maxhp:180},moss:{name:'Moss charm',atk:26,def:26,maxhp:160},neon:{name:'Neon charm',atk:48,def:40,maxhp:320}};
const NEON_PRICE=30000;                         // Ken sells the Neon charm in Hoshizora City
const MOSS_PRICE=4000;                          // Sabi sells the Moss charm in Glowmoss Village
const CHARM_SLOT_PRICE=10000;                   // Sabi sells one extra charm slot, one time only
const PHOENIX_PRICE=1200;                       // Kazan sells the Phoenix charm in Emberfall
const SNOWBELL_PRICE=350;                       // Goro sells the Snowbell charm in the snow village
const SWORDS=[{name:'Training blade',atk:0},{name:'Steel katana',atk:6},{name:'Moonlight katana',atk:13},{name:'Frost katana',atk:22},{name:'Dragon katana',atk:40},{name:'Starlight katana',atk:75}];
const CLOAK={name:'Shadow cloak',def:5};
// part: food heals at least this much of your full health or chi, so it stays useful at high levels
const FOOD={rice:{name:'Rice ball',hp:50,part:.3},tea:{name:'Green tea',mp:15,part:.3}};
// Timing. perfect: how close to the middle circle is perfect. outside and inside: how far the two green circles are from it.
// Bigger numbers are easier. block: the same thing for blocking.
const RING={perfect:.085,outside:.2,inside:.14,block:.22};
const ATTACK_POWER=[0,1.25,1.6];                 // damage for a miss, a hit and a perfect hit
// Attack animations. Each angle is one sword cut, so more angles means more slashes!
const CUTS={
  slash:{color:'#c8abf7',size:1,angles:[-.7]},
  petal:{color:'#ff8fc0',size:1.5,angles:[-.5,.6]},
  clones:{color:'#8f6bff',size:1.05,angles:[-.8,.7,.05,1.5]},
  storm:{color:'#b48cf2',size:1.6,angles:[-.8,.7,0,1.4,-.4,.4,-1.2,1]},
  frost:{color:'#6fc8ff',size:1.5,angles:[-.9,.9,0]},
  flame:{color:'#ff7a2f',size:1.7,angles:[-.6,.5,1.3,-1.2,.1]},
  bolt:{color:'#ffe14d',size:1.5,angles:[-1.1,.9,-.3]},
  phoenix:{color:'#ff5a3c',size:1.9,angles:[-.7,.7,0,1.4,-1.3]},
  miss:{color:'#8d89a6',size:.6,angles:[-.7]}};
const PERFECT_CUT={color:'#ffd23f',size:1.6,angle:.15};
// Shadow clones: where each one stands (home) and where it attacks from. x: 0 is you, 1 is the monster. y: up is below 0
const CLONES=[{home:[-.19,-16],attack:[.74,10],film:[-62,-16,1.2]},{home:[.2,-16],attack:[1.2,2],film:[64,-16,1.2]}]; // film: the place in the cutscene, and the size
// Modes you win from the bosses. attack: 2 means double. You can use one while you wear its charm. wins: beating this boss gives you the charm.
// marks: the dark mark across your face: its shape, its color, and its color on a mask. aura: glow, three flames from back to front, the light inside, and two kinds of sparks.
const MODE_REST=10;                              // after a mode ends, you wait this many turns before the next one
const MASTERY={perUse:10,max:100};                // how fast you master a mode. At the max, its true form (max) wakes up
// clothes: the color they turn into, and how much. pulse means they flash. air: what happens to the battlefield
const MODES=[
  {id:'oni',name:'Oni mode',charm:'heart',wins:'won',turns:5,attack:2,shout:'The Oni heart burns... ONI MODE!',you:'You are an oni!',mood:'Too angry!',end:'The dark aura fades. You are a ninja again.',
    marks:{shape:'flame',skin:'#1c0508',mask:'#ff4a3c'},aura:{glow:'#ff1f2b',flames:['#d3121f','#0a0407','#8f0d18'],heart:'#ff3a35',sparks:['#ff4a3c','#0a0407']},
    max:{name:'True Oni',attack:3,shout:'A horn breaks out of your head... TRUE ONI!',you:'You are a true oni!',mood:'Pure anger!',wear:{horn:1},clothes:{color:'#0a0306',amount:.72},air:'dark',
      aura:{glow:'#8f0014',flames:['#5c0610','#050102','#2a0308'],heart:'#a80f1c',sparks:['#ff2a2a','#0a0407']}}},
  {id:'frozen',name:'Frozen mode',charm:'crown',wins:'wonSnow',turns:5,attack:3,shout:'The Yeti crown turns ice cold... FROZEN MODE!',you:'You are frozen!',mood:'Too cold!',end:'The ice melts away. You are a ninja again.',
    marks:{shape:'frost',skin:'#0f2350',mask:'#bfeaff'},aura:{glow:'#8fdcff',flames:['#6cc6f7','#f4fcff','#a9e2ff'],heart:'#ffffff',sparks:['#ffffff','#8fdcff']},
    max:{name:'True Frozen',attack:4.5,shout:'Ice crystals grow all over you... TRUE FROZEN!',you:'You are ice itself!',mood:'Frozen solid!',wear:{ice:1},clothes:{color:'#a9defc',amount:.6},air:'cold',
      aura:{glow:'#4fb4ff',flames:['#2f86e0','#ffffff','#8fdcff'],heart:'#ffffff',sparks:['#ffffff','#4fb4ff']}}},
  {id:'inferno',name:'Inferno mode',charm:'sun',wins:'wonFire',turns:5,attack:5,shout:'The Infernal crown explodes with fire... INFERNO MODE!',you:'You are on fire!',mood:'Too hot!',end:'The fire goes out. You are a ninja again.',
    marks:{shape:'blaze',skin:'#4a0d06',mask:'#ffd93b'},aura:{glow:'#ff7a1f',flames:['#e32a14','#ff8a1c','#ffd93b'],heart:'#fff2a0',sparks:['#ffd93b','#ff5a1f']},
    max:{name:'True Inferno',attack:7,shout:'Lava runs through you and the ground melts... TRUE INFERNO!',you:'You are lava!',mood:'Way too hot!',wear:{lava:1},clothes:{color:'#2a0d08',amount:.8},air:'melt',
      aura:{glow:'#ffc23a',flames:['#ff6a14','#ffe04a','#fff6c0'],heart:'#ffffff',sparks:['#fff2a0','#ff7a1c']}}},
  // wear: what changes on you besides the sword
  {id:'angel',name:'Angelic Guide',charm:'starheart',wins:'wonDeep',turns:5,attack:10,shout:'A white wing opens behind you... ANGELIC GUIDE!',you:'You are an angel!',mood:'Too bright!',end:'The wing folds away. You are a ninja again.',
    wear:{hair:'#ffffff',wing:1},clothes:{color:'#ffffff',pulse:1},aura:{glow:'#ffe08a',flames:['#ffcf4a','#ffffff','#ffe9a0'],heart:'#ffffff',sparks:['#ffffff','#ffd75e']},
    max:{name:'True Angel',attack:13,shout:'A second wing opens under a golden halo... TRUE ANGEL!',you:'You are a true angel!',wear:{hair:'#ffffff',eye:'#ffc91f',wing:2,halo:1},clothes:{color:'#ffffff',amount:1},air:'warm',
      aura:{glow:'#ffc24d',flames:['#ffb52e','#fffbe8','#ffe08a'],heart:'#ffffff',sparks:['#fff6d8','#ffb52e']}}}];
// The cutscene after the last boss. time: seconds. hits: when the big hits land, from 0 (start of the scene) to 1 (end).
const FINALE=[
  {id:'rise',time:3.8,who:'THE ONE BELOW THE WORLD',say:'NO... THE DARK DOES NOT LOSE. GET UP AND FIGHT ME!'},
  {id:'clash',time:9.5,hits:[.08,.17,.27,.36,.46,.55,.65,.74,.84,.94]},
  {id:'beams',time:4.6,hits:[.16,.45,.7],who:'THE ONE BELOW THE WORLD',say:'YOUR LIGHT... IS TOO SMALL!'},
  {id:'smash',time:2.4,hits:[.28,.5]},
  {id:'hurt',time:4.2,who:'You',say:'I... I cannot get up... Everything hurts... It is so dark...'},
  {id:'memory',place:'town',people:['elder','kid'],time:3,who:'Elder Fuji',say:'You are braver than you think, young one.'},
  {id:'memory',place:'village',people:['chief','pon'],time:3,who:'Pon',say:'You made the sun come back! You are my hero!'},
  {id:'memory',place:'emberfall',people:['homura','hibi'],time:3,who:'Chief Homura',say:'You burn brighter than any lava.'},
  {id:'memory',place:'hollow',people:['tama','pip'],time:3,who:'Grandma Tama',say:'You are our light down here, child.'},
  {id:'memory',place:'town',people:['elder','homura','tama','pon'],cat:1,time:3.2,who:'Everybody',say:'GET UP! WE BELIEVE IN YOU!'},
  {id:'awaken',time:6.5,hits:[.5],who:'You',say:'They are all with me. I am not alone... and I am not finished!'},
  {id:'strike',time:4.6,hits:[.4],who:'You',say:'This light is from ALL of us!'},
  {id:'dawn',time:4.6,who:'Narrator',say:'The darkness breaks like an egg, and the First Star flies free.'}];
const CLASH_SPOTS=[[.5,.12],[.3,.6],[.68,.75],[.27,.25],[.72,.4],[.45,.85],[.33,.2],[.62,.55],[.3,.9],[.5,.45]]; // where each hit of the clash lands: right, up
const FIRST_HIT={sneak:1.5,caught:.4};           // how hard the free first hit is, for you and for angry monsters
const HERO_SPEED={walk:2.5,run:5};                // map squares per second. Walking is as fast as an angry monster
// How monsters act. notice: how close you get before they see you. surprise: seconds they stare first.
// giveUp: how far you must run. leash: how far from home they will chase you.
const SENSES={notice:3.8,surprise:.55,giveUp:6,leash:6,calmSpeed:1,angrySpeed:2.5};
// Mochi the cat. perfect: how much harder she scratches after your perfect press.
// purrHeal: how much of your health a purr gives back. purrRest: turns before she can purr again.
// power: 2 doubles her whole attack. training: how much stronger each of her own levels makes her (.3 is 30%). price: gold for the next level, times her level now.
const MOCHI={power:2,maxLevel:20,training:.3,price:40,atk:2,perLevel:.5,perfect:1.5,purrLevel:4,purrHeal:.1,purrBelow:.5,purrRest:3};
const FOOD_LUCK=.25;                             // chance that a monster also drops a rice ball or tea
// The shape of all people. head: how big (1 is a big cartoon head). chin, hips and hand: how high they are (up is below 0). wide: how wide the body is. up: how far the body is lifted for long legs.
const FIGURE={head:.95,chin:-47.8,wide:1.08,up:14,hips:-23,hand:[15,-30]};
// How your ninja can look. The first choice in each list is what you start with. Add your own colors here!
const LOOKS={
  hair:{tab:'Hair',name:'Hair style',choices:[
    {id:'spiky',name:'Spiky'}, {id:'short',name:'Short'}, {id:'long',name:'Long'},
    {id:'ponytail',name:'Ponytail'}, {id:'pigtails',name:'Pigtails'}, {id:'bun',name:'Bun'},
    {id:'bob',name:'Bob'}, {id:'curly',name:'Curly'}, {id:'mohawk',name:'Mohawk'},
    {id:'messy',name:'Messy'}, {id:'sweep',name:'Side sweep'}, {id:'wolf',name:'Wolf'}, {id:'flame',name:'Flame'},
    {id:'wavy',name:'Wavy'}, {id:'braid',name:'Braid'}, {id:'braids',name:'Two braids'}, {id:'buns',name:'Two buns'},
    {id:'topknot',name:'Samurai topknot'}, {id:'afro',name:'Afro'}, {id:'buzz',name:'Buzz cut'}]},
  hairColor:{tab:'Hair',name:'Hair color',choices:[
    {id:'gold',name:'Gold',color:'#ffd23f'}, {id:'black',name:'Black',color:'#2b2536'}, {id:'brown',name:'Brown',color:'#7a4a2a'},
    {id:'red',name:'Red',color:'#d8482f'}, {id:'orange',name:'Orange',color:'#ff9b3c'}, {id:'white',name:'White',color:'#ece8f6'},
    {id:'pink',name:'Pink',color:'#ff8fc0'}, {id:'blue',name:'Blue',color:'#4a8fe8'}, {id:'green',name:'Green',color:'#4fb578'},
    {id:'purple',name:'Purple',color:'#8d63cf'}, {id:'ice',name:'Ice blue',color:'#a9dcff'}, {id:'teal',name:'Teal',color:'#2fb8ac'},
    {id:'silver',name:'Silver',color:'#98a1b5'}, {id:'crimson',name:'Dark red',color:'#8e1f33'}, {id:'lime',name:'Lime',color:'#b5d334'}, {id:'navy',name:'Dark blue',color:'#2c3f8f'}]},
  face:{tab:'Face',name:'Expression',choices:[
    {id:'calm',name:'Calm'}, {id:'smile',name:'Smile'}, {id:'laugh',name:'Laughing'}, {id:'happy',name:'Happy eyes'},
    {id:'wink',name:'Wink'}, {id:'smirk',name:'Smirk'}, {id:'angry',name:'Angry'}, {id:'sad',name:'Sad'},
    {id:'surprised',name:'Surprised'}, {id:'sleepy',name:'Sleepy'}, {id:'silly',name:'Silly'}, {id:'fangs',name:'Fangs'}]},
  eyes:{tab:'Face',name:'Eye color',choices:[
    {id:'green',name:'Green',color:'#1fa855'}, {id:'blue',name:'Blue',color:'#2f7fe0'}, {id:'brown',name:'Brown',color:'#8a5330'},
    {id:'gray',name:'Gray',color:'#7d8799'}, {id:'purple',name:'Purple',color:'#8d4fd6'}, {id:'red',name:'Red',color:'#e0342f'},
    {id:'gold',name:'Gold',color:'#e6a100'}, {id:'pink',name:'Pink',color:'#f05fa5'}]},
  skin:{tab:'Face',name:'Skin color',choices:[
    {id:'peach',name:'Peach',color:'#f3c9a0'}, {id:'fair',name:'Fair',color:'#ffe3cc'}, {id:'honey',name:'Honey',color:'#e3ac78'},
    {id:'tan',name:'Tan',color:'#c98a5a'}, {id:'brown',name:'Brown',color:'#9a6240'}, {id:'deep',name:'Deep',color:'#6b4230'}]},
  clothes:{tab:'Outfit',name:'Outfit',choices:[
    {id:'suit',name:'Ninja suit'}, {id:'haori',name:'Haori'}, {id:'checks',name:'Checkered haori'}, {id:'flames',name:'Flame haori'},
    {id:'waves',name:'Wave haori'}, {id:'split',name:'Two-color haori'}, {id:'kimono',name:'Kimono'}, {id:'gi',name:'Training gi'},
    {id:'samurai',name:'Samurai armor'}, {id:'cape',name:'Hero cape'}, {id:'royal',name:'Royal robe'}, {id:'hoodie',name:'Hoodie'},
    {id:'varsity',name:'Varsity jacket'}, {id:'puffer',name:'Winter coat'}, {id:'sweater',name:'Striped sweater'}, {id:'tshirt',name:'Star T-shirt'},
    {id:'overalls',name:'Overalls'}, {id:'uniform',name:'School uniform'}]},
  outfit:{tab:'Outfit',name:'Outfit color',choices:[
    {id:'blue',name:'Blue',color:'#33407f'}, {id:'black',name:'Black',color:'#2d2a3a'}, {id:'red',name:'Red',color:'#b3322b'},
    {id:'green',name:'Green',color:'#2f7a4f'}, {id:'purple',name:'Purple',color:'#6a3fa0'}, {id:'orange',name:'Orange',color:'#d9702a'},
    {id:'teal',name:'Teal',color:'#2a7f8a'}, {id:'pink',name:'Pink',color:'#d9628f'}, {id:'white',name:'White',color:'#dcd8ea'}]},
  trim:{tab:'Outfit',name:'Second color (patterns and sleeves)',choices:[
    {id:'white',name:'White',color:'#f4f0fa'}, {id:'black',name:'Black',color:'#24212f'}, {id:'gold',name:'Gold',color:'#ffc94a'},
    {id:'red',name:'Red',color:'#e8452f'}, {id:'orange',name:'Orange',color:'#ff8f3a'}, {id:'green',name:'Green',color:'#3fae6a'},
    {id:'teal',name:'Teal',color:'#35c2b5'}, {id:'blue',name:'Blue',color:'#4a9fe8'}, {id:'purple',name:'Purple',color:'#a57fe8'},
    {id:'pink',name:'Pink',color:'#ff8fc0'}]},
  band:{tab:'Outfit',name:'Headband and belt',choices:[
    {id:'purple',name:'Purple',color:'#b48cf2'}, {id:'red',name:'Red',color:'#e8452f'}, {id:'blue',name:'Blue',color:'#4a9fe8'},
    {id:'green',name:'Green',color:'#5fc07a'}, {id:'gold',name:'Gold',color:'#ffc94a'}, {id:'black',name:'Black',color:'#2b2536'},
    {id:'white',name:'White',color:'#f4f0fa'}, {id:'none',name:'No headband',color:''}]},
  extra:{tab:'Extras',name:'Extra',choices:[
    {id:'none',name:'Nothing'}, {id:'mask',name:'Ninja mask'}, {id:'glasses',name:'Glasses'},
    {id:'scarf',name:'Red scarf'}, {id:'flower',name:'Flower'}, {id:'ears',name:'Cat ears'},
    {id:'patch',name:'Eye patch'}, {id:'whiskers',name:'Whiskers'}, {id:'hat',name:'Straw hat'},
    {id:'horns',name:'Oni horns'}, {id:'crown',name:'Crown'}, {id:'headphones',name:'Headphones'},
    {id:'freckles',name:'Freckles'}, {id:'scar',name:'Scar'}, {id:'bandage',name:'Bandage'},
    {id:'earrings',name:'Sun earrings'}]},
};
// Katana upgrades at Tetsu's forge, one after the other. needs is how much of each monster's loot it takes.
const UPGRADES=[
  {atk:2,gold:20,needs:{lamp:2,umb:2}},{atk:2,gold:40,needs:{kappa:2,fox:2}},{atk:3,gold:80,needs:{ninja:2,storm:2}},{atk:3,gold:120,needs:{capt:2,storm:2}},
  {atk:4,gold:200,needs:{hare:3,daruma:3}},{atk:5,gold:300,needs:{wolf:5,monkey:3}},{atk:6,gold:400,needs:{lady:3,monkey:3}},{atk:8,gold:500,needs:{golem:4,lady:4}},
  {atk:9,gold:700,needs:{imp:3,bat:3}},{atk:10,gold:900,needs:{crab:4,sala:3}},{atk:12,gold:1200,needs:{samurai:4,sala:4}},{atk:15,gold:1500,needs:{magma:5,samurai:4}},
  {atk:18,gold:2500,needs:{beetle:3,shroom:3}},{atk:21,gold:3200,needs:{frog:2,spider:3}},{atk:25,gold:4000,needs:{eel:3,mole:2}},{atk:32,gold:5000,needs:{crystal:3,guardian:3}}];
const BLADE_COLORS=[{from:0,color:''},{from:3,color:'#7fd0ff'},{from:6,color:'#c08bff'},{from:8,color:'#ffb52e'},{from:12,color:'#ff4a3c'},{from:16,color:'#4ff0dc'}]; // how the blade glows
// The dojos. A set is 5 repeats and gives 2.5%. 10 sets is 25%, the most you can get for each stat in each village.
const DOJO={reps:5,perSet:2.5,maxSets:10};
const DRILLS={
  atk:{name:'Strength training',word:'Attack',how:'Slash the dummy 5 times! Stop the ring between the green circles.'},
  def:{name:'Defense training',word:'Defense',how:'Block 5 wooden balls! Stop the ring on the white circle.'},
  maxmp:{name:'Chi training',word:'Chi',how:'Breathe slowly, 5 times. Stop the ring between the green circles.'},
  maxhp:{name:'Health training',word:'Health',how:'Lift the boulder 5 times! Press Space or tap as fast as you can.'}};
// Boss rematches in your mind. The bosses grow with your level and your dojo training. xp is the part of the real XP you get.
const DREAM={perLevel:{oni:{hp:.4,atk:.4},yeti:{hp:.05,atk:.05},infernos:{hp:.03,atk:.03},below:{hp:.015,atk:.015}},perTraining:{hp:1.2,atk:1.6},xp:.3,
  expects:{oni:0,yeti:0,infernos:.4,below:.6}};          // how much training the real boss is already made for
// Settings. start is what you get the first time you play. value is the number the game uses.
const SETTINGS={
  difficulty:{tab:'Game',name:'Difficulty: how hard monsters hit',start:'normal',choices:[{id:'easy',name:'Easy',value:.7},{id:'normal',name:'Normal',value:1},{id:'hard',name:'Hard',value:1.35}]},
  timing:{tab:'Game',name:'Ring speed in battles',start:'normal',choices:[{id:'relaxed',name:'Relaxed',value:1.4},{id:'normal',name:'Normal',value:1},{id:'fast',name:'Ninja fast',value:.75}]},
  text:{tab:'Game',name:'Text size',start:'normal',choices:[{id:'normal',name:'Normal',value:'normal'},{id:'big',name:'Big',value:'big'}]},
  music:{tab:'Sound',name:'Music',start:'normal',choices:[{id:'off',name:'Off',value:0},{id:'quiet',name:'Quiet',value:.45},{id:'normal',name:'Normal',value:1},{id:'loud',name:'Loud',value:1.8}]},
  sounds:{tab:'Sound',name:'Sound effects',start:'normal',choices:[{id:'off',name:'Off',value:0},{id:'quiet',name:'Quiet',value:.45},{id:'normal',name:'Normal',value:1},{id:'loud',name:'Loud',value:1.6}]},
  graphics:{tab:'Screen',name:'Graphics',start:'pixel',choices:[{id:'pixel',name:'Pixel art',value:2/3},{id:'chunky',name:'Big pixels',value:1/2},{id:'smooth',name:'Smooth',value:0}]},
  shake:{tab:'Screen',name:'Screen shake',start:'on',choices:[{id:'on',name:'On',value:1},{id:'off',name:'Off',value:0}]},
  films:{tab:'Screen',name:'Skill cutscenes',start:'on',choices:[{id:'on',name:'On',value:1},{id:'off',name:'Off',value:0}]},
  weather:{tab:'Screen',name:'Falling petals and snow',start:'lots',choices:[{id:'lots',name:'Lots',value:1},{id:'some',name:'A little',value:.35},{id:'off',name:'Off',value:0}]},
  tag:{tab:'Screen',name:'Show your title over your head',start:'on',choices:[{id:'on',name:'On',value:1},{id:'off',name:'Off',value:0}]}};
// Titles you can earn. done says when you get it, and hero is your save. Make up your own!
const TITLES=[
  {id:'young',name:'Young Ninja',how:'You start with this one',done:()=>true},
  {id:'cat',name:'Friend of Cats',how:'Get Mochi on your team',done:hero=>hero.mochi},
  {id:'light',name:'Bringer of Light',how:'Light all 3 stone lanterns',done:hero=>hero.lit.length>=3},
  {id:'oni',name:'Oni Slayer',how:'Beat Kurogane the Oni',done:hero=>hero.won},
  {id:'snow',name:'Snow Walker',how:'Reach the Snowy Mountains',done:hero=>hero.seenSnow},
  {id:'king',name:'King of the Snowy Mountains',how:'Beat the Yeti',done:hero=>hero.wonSnow},
  {id:'queen',name:'Queen of the Snowy Mountains',how:'Beat the Yeti',done:hero=>hero.wonSnow},
  {id:'perfect',name:'Perfect Blade',how:'Get 100 perfect presses',done:hero=>hero.perf>=100},
  {id:'rich',name:'Golden Ninja',how:'Have 1000 gold at once',done:hero=>hero.gold>=1000},
  {id:'chest',name:'Treasure Hunter',how:'Open 8 treasure chests',done:hero=>hero.open.length>=8},
  {id:'charm',name:'Charm Master',how:'Collect 8 charms',done:hero=>hero.charms.length>=8},
  {id:'loot',name:'Monster Expert',how:'Find every kind of monster loot',done:hero=>Object.keys(DROPS).every(id=>id in hero.loot)},
  {id:'fire',name:'Lava Walker',how:'Reach the volcanoes',done:hero=>hero.seenFire},
  {id:'flame',name:'Flame Lord',how:'Beat Infernos',done:hero=>hero.wonFire},
  {id:'phoenix',name:'Rising Phoenix',how:'Beat Infernos',done:hero=>hero.wonFire},
  {id:'fallen',name:'The One Who Fell',how:'Fall into the Underground',done:hero=>hero.seenDeep},
  {id:'star',name:'Star of the Underground',how:'Beat THE ONE BELOW THE WORLD',done:hero=>hero.wonDeep},
  {id:'helper',name:'Village Hero',how:'Finish every side quest',done:hero=>QUESTS.every(q=>hero.quests[q.id]?.done)},
  {id:'legend',name:'Living Legend',how:'Reach level 50',done:hero=>hero.lv>=50},
  {id:'strongest',name:'THE STRONGEST',how:'Reach level 100 and beat THE ONE BELOW THE WORLD',done:hero=>hero.lv>=100&&hero.wonDeep}];
/* ======================================================= */

/* The usernames and passwords for the Account button. Everyone can read this file, so never use a real password here. */
const LOGINS = [
  { name: 'ninja', password: 'wisteria' },
  { name: 'daniel', password: 'yoyo' },
];
