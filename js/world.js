/* Rules for places: which paths are open, where monsters live, and what to do next. */
const World = (() => {
  const mapOf = id => Object.keys(FIRST_ID).findLast(map => id >= FIRST_ID[map]);
  const foeAt = id => SPAWNS[mapOf(id)][id - FIRST_ID[mapOf(id)]]?.[0];

  const spawnId = (map, index) => FIRST_ID[map] + index;
  const afterRest = dead => dead.filter(id => FOES[foeAt(id)]?.boss);
  const snowOpen = hero => !!hero.won && hero.lv >= SNOW_LEVEL;
  const fireOpen = hero => !!hero.wonSnow;
  const deepOpen = hero => !!hero.wonFire;
  const caveOpen = hero => !!hero.wonDeep;       // the wall behind the last boss falls down
  const holeOpen = ({ map, seenDeep }) => map === 'trail' && !!seenDeep; // the ground breaks once, and the hole stays
  const falls = hero => hero.map === 'trail' && hero.x > FALL_AT && !holeOpen(hero);
  const inHole = (hero, x, y) => holeOpen(hero) && Math.hypot((x - HOLE.x) / HOLE.wide, (y - HOLE.y) / HOLE.high) < 1;
  const nextBoss = hero => !hero.won ? 'oni' : !hero.wonSnow ? 'yeti' : !hero.wonFire ? 'infernos' : !hero.wonDeep ? 'below' : null;
  /* Places a dream guide can send you to: only ones you know, and not the one you are in. */
  const trips = hero => DREAM_SPOTS.filter(({ map, known }) => map !== hero.map && (!known || hero[known]) && hero.quest);
  const WAKE_UP = { snow: { map: 'snow', x: 6, y: 15 }, volcano: { map: 'emberfall', x: 9.6, y: 9.8 }, trail: { map: 'emberfall', x: 9.6, y: 9.8 }, deep: { map: 'hollow', x: 9.6, y: 9.8 } };
  const wakeUp = map => WAKE_UP[map] || { map: 'town', x: 17.5, y: 9.9 };

  /* Paths at the edges of the maps: where you end up when you walk off the left, right or bottom. */
  const EXITS = {
    dungeon: { left: { map: 'town', x: 25, y: 10 }, right: { map: 'village', x: 1.6, y: 10 }, end: 38.4 },
    village: { left: { map: 'dungeon', x: 37, y: 13 }, right: { map: 'snow', x: 1.6, y: 15 }, end: 29.4 },
    snow: { left: { map: 'village', x: 28.2, y: 10 }, right: { map: 'emberfall', x: 1.6, y: 10 }, end: 44.4 },
    emberfall: { left: { map: 'snow', x: 42.8, y: 15 }, right: { map: 'volcano', x: 1.6, y: 15 }, end: 29.4 },
    volcano: { left: { map: 'emberfall', x: 28.2, y: 10 }, right: { map: 'trail', x: 1.6, y: 7 }, end: 47.4 },
    trail: { left: { map: 'volcano', x: 46, y: 15 } },
    hollow: { right: { map: 'deep', x: 1.6, y: 20 }, end: 29.4 },
    deep: { left: { map: 'hollow', x: 28.2, y: 10 }, right: { map: 'ropecave', x: 1.6, y: 6.9 }, end: 71.4 },
    ropecave: { left: { map: 'deep', x: 70, y: 20 } },
    cavedojo: { bottom: { map: 'hollow', x: 6, y: 15.5 } },
    caveinn: { bottom: { map: 'hollow', x: 7, y: 8.6 } },
    caveshop: { bottom: { map: 'hollow', x: 23, y: 8.6 } },
    cavehome: { bottom: { map: 'hollow', x: 24, y: 15.5 } },
    firedojo: { bottom: { map: 'emberfall', x: 6, y: 15.5 } },
    dojo: { bottom: { map: 'town', x: 6, y: 15.5 } },
    icedojo: { bottom: { map: 'village', x: 6, y: 15.5 } },
  };
  const leave = ({ map, x, y }) => {
    const { left, right, bottom, end } = EXITS[map] || {};
    if (bottom) return y > 9.4 ? bottom : null;
    if (left && x < .6) return left;
    return right && x > end ? right : null;
  };

  const underground = ({ map, lv, seenDeep }) => {
    const { best, n } = FOES.below;
    if (map === 'trail') return seenDeep ? 'Climb down the rope to Glowmoss Village.' : 'Follow the quiet path. What could go wrong?';
    if (map === 'deep') return lv < best ? `Train in the dark. ${n} is best at level ${best}.` : `You are ready. Face ${n} in the far east!`;
    if (map === 'hollow' || /^cave/.test(map)) return 'Go east from Glowmoss Village into the Underground.';
    return seenDeep ? 'The Underground is waiting. Climb down the rope behind Infernos, or ask a dream guide.' : 'A quiet path is open behind Infernos, in the far east of the volcanoes.';
  };
  const toCity = ({ map, seenCity }) => {
    if (map === 'city') return 'Explore Hoshizora City. Talk to everybody!';
    if (map === 'ropecave') return 'Climb up the rope. There is light up there!';
    if (seenCity) return 'Every world is safe, even the one below. Explore as long as you like!';
    if (map === 'deep') return 'The wall behind the last boss fell down. Follow the light in the far east!';
    return 'A new path is open behind the last boss of the Underground. A dream guide can take you there!';
  };
  const goal = hero => {
    if (/dojo/.test(hero.map)) return 'Train with the master. Every set makes you stronger!';
    if (hero.wonDeep) return toCity(hero);
    if (hero.wonFire) return underground(hero);
    const { best } = FOES.infernos;
    if (hero.wonSnow && hero.map === 'emberfall') return `Take the east gate to the volcanoes. Infernos is best at level ${best}.`;
    if (hero.wonSnow && hero.map === 'volcano') return hero.lv < best ? `Train in the volcanoes. Infernos is best at level ${best}.` : 'You are ready. Face Infernos in the far east!';
    if (hero.wonSnow) return "A path to the volcanoes is open behind the yeti's cave, in the far east of the mountains.";
    if (hero.won && !snowOpen(hero)) return `Reach level ${SNOW_LEVEL} to open the snowy path behind the oni's lair.`;
    if (hero.map === 'village') return `Take the east gate to the mountains. The yeti is best at level ${FOES.yeti.best}.`;
    if (hero.won && hero.map !== 'snow') return "A snowy path is open behind the oni's lair, in the far east of the grove.";
    if (hero.won) return hero.lv < FOES.yeti.best ? `Train in the snow. The yeti is best at level ${FOES.yeti.best}.` : 'You are ready. Face the yeti in the far east!';
    if (!hero.quest) return 'Talk to the elder under the great wisteria.';
    if (hero.map === 'town') return 'Take the red gate on the right to the bamboo grove.';
    if (hero.lit.length < 3) return `Light the stone lanterns: ${hero.lit.length} of 3.`;
    return 'The gate is open. Face the oni!';
  };

  /* Is the hero behind this big thing? Then it is drawn see-through. */
  const hides = ({ x, y, fromY = 0, deep = 3.2 }, hero) =>
    hero.y < y - fromY && hero.y > y - deep && Math.abs(hero.x - x) < 2.4;

  return { trips, spawnId, afterRest, snowOpen, fireOpen, deepOpen, caveOpen, falls, holeOpen, inHole, nextBoss, wakeUp, goal, leave, hides };
})();
