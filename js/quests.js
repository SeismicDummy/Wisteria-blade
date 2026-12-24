/* Rules for side quests. The quests are in config.js, and hero.quests remembers how far you are. */
const Quests = (() => {
  const started = (hero, q) => hero.quests[q.id];
  const need = q => q.count || 1;
  const progress = (hero, q) => Math.min(need(q), q.kind === 'bring' ? hero.loot[q.target] || 0 : started(hero, q)?.n || 0);

  const state = (hero, q) => {
    if (started(hero, q)?.done) return 'done';
    if (started(hero, q)) return progress(hero, q) >= need(q) ? 'ready' : 'doing';
    return hero.quest && hero.lv >= q.level ? 'new' : 'locked';
  };

  const accept = (hero, q) => { hero.quests[q.id] = { n: 0, done: 0 }; };

  /* Call this when a monster is beaten. Returns the quests that moved forward. */
  const beat = (hero, foe) => {
    const moved = QUESTS.filter(q => q.kind === 'beat' && q.target === foe && state(hero, q) === 'doing');
    for (const q of moved) started(hero, q).n++;
    return moved;
  };

  /* Lost things that are lying around on this map right now. */
  const lost = (hero, map) => QUESTS.filter(q => q.kind === 'find' && q.map === map && state(hero, q) === 'doing');
  const find = (hero, q) => { started(hero, q).n = 1; };

  /* Gives the prize. Returns false if the quest is not ready. */
  const finish = (hero, q) => {
    if (state(hero, q) !== 'ready') return false;
    const { charm, ...things } = q.prize;
    if (q.kind === 'bring') hero.loot[q.target] -= q.count;
    for (const thing in things) hero[thing] += things[thing];
    if (charm && !hero.charms.includes(charm)) hero.charms.push(charm);
    started(hero, q).done = 1;
    return true;
  };

  const from = who => QUESTS.find(q => q.who === who);
  const mark = (hero, who) => from(who) ? { new: '!', ready: '?' }[state(hero, from(who))] || '' : '';

  const PRIZE_WORDS = { gold: 'gold', rice: 'rice balls', tea: 'cups of tea' };
  const prize = ({ prize: { charm, ...things } }) =>
    [...Object.keys(things).map(thing => `${things[thing]} ${PRIZE_WORDS[thing]}`), ...(charm ? [`the ${CHARMS[charm].name}`] : [])].join(' and ');

  return { state, progress, need, accept, beat, lost, find, finish, from, mark, prize };
})();
