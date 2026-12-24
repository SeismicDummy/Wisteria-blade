/* Rules for the hero: saves, food and gear. No drawing and no buttons in here, so it is easy to test. */
const Hero = (() => {
  const STAT_WORDS = { atk: 'attack', def: 'defense', maxhp: 'health', maxmp: 'chi' };

  const create = () => ({
    lv: 1, xp: 0, hp: START.hp, mp: START.mp, maxhp: START.hp, maxmp: START.mp, atk: START.atk, def: START.def,
    gold: 10, rice: 2, tea: 1, sword: 0, swords: [0], cloak: 0, cloakOn: 0, charm: '', charms: [], loot: {}, mochi: 0, mochiLv: 1, wonSnow: 0, seenSnow: 0, wonFire: 0, seenFire: 0, title: 'young', titles: ['young'],
    map: 'town', x: 12.5, y: 9.6, dead: [], lit: [], open: [], quest: 0, won: 0, time: 0, perf: 0, dojo: {}, dojoAdded: {}, faced: [], forge: 0, quests: {},
  });

  /* Saves made before the inventory existed do not have the newer fields, so fill them in. */
  const fromSave = save => ({
    ...create(), ...save,
    swords: save.swords || (save.sword ? [0, save.sword] : [0]),
    cloakOn: save.cloakOn ?? save.cloak ?? 0,
    charms: [...new Set([...(save.charms || []), ...MODES.filter(({ wins }) => save[wins]).map(({ charm }) => charm)])],
  });

  const addStats = (hero, gear, sign) => {
    for (const stat in STAT_WORDS) hero[stat] += sign * (gear?.[stat] || 0);
    Dojo.refresh(hero);
    hero.hp = Math.min(hero.hp, hero.maxhp);
    hero.mp = Math.min(hero.mp, hero.maxmp);
  };

  /* How much a food gives you: a fixed amount, or part of your full health or chi if that is more. */
  const foodPower = (hero, food) => {
    const { hp, mp, part } = FOOD[food];
    return Math.max(hp || mp, Math.round((hp ? hero.maxhp : hero.maxmp) * part));
  };

  const eat = (hero, food) => {
    if (!hero[food]) return;
    hero[food]--;
    const power = foodPower(hero, food);
    if (FOOD[food].hp) hero.hp = Math.min(hero.maxhp, hero.hp + power);
    else hero.mp = Math.min(hero.maxmp, hero.mp + power);
  };

  const useSword = (hero, index) => {
    addStats(hero, SWORDS[hero.sword], -1);
    addStats(hero, SWORDS[index], 1);
    hero.sword = index;
    if (!hero.swords.includes(index)) hero.swords.push(index);
  };

  const toggleCloak = hero => {
    hero.cloakOn = hero.cloakOn ? 0 : 1;
    addStats(hero, CLOAK, hero.cloakOn ? 1 : -1);
  };

  const toggleCharm = (hero, id) => {
    addStats(hero, CHARMS[hero.charm], -1);
    hero.charm = hero.charm === id ? '' : id;
    addStats(hero, CHARMS[hero.charm], 1);
  };

  const perks = gear => Object.keys(STAT_WORDS).filter(stat => gear[stat])
    .map(stat => `+${gear[stat]} ${STAT_WORDS[stat]}`).join(', ') || 'No bonus';

  return { create, fromSave, addStats, eat, foodPower, useSword, toggleCloak, toggleCharm, perks };
})();
