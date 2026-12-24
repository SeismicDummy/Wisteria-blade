/* Rules for boss rematches in your mind. */
const Dream = (() => {
  const isBoss = id => FOES[id].boss;
  const bosses = hero => Object.keys(FOES).filter(id => isBoss(id) && (hero.faced.includes(id) || hero[FOES[id].wins]));

  const face = (hero, id) => {
    if (!hero.faced.includes(id)) hero.faced.push(id);
  };

  /* Your dojo training as one number: 0 is none, .5 is everything in both villages. */
  const trained = hero => {
    const stats = Object.keys(DRILLS);
    return stats.reduce((sum, stat) => sum + Dojo.percent(hero, stat), 0) / stats.length / 100;
  };

  /* A copy of the boss that keeps up with you. */
  const boss = (id, hero) => {
    const real = FOES[id], levels = Math.max(0, hero.lv - real.best), extra = Math.max(0, trained(hero) - DREAM.expects[id]);
    const grow = stat => Math.round(real[stat] * (1 + levels * DREAM.perLevel[id][stat]) * (1 + extra * DREAM.perTraining[stat]));
    return { ...real, hp: grow('hp'), atk: grow('atk'), xp: Math.round(real.xp * DREAM.xp), gold: 0, dream: 1 };
  };

  /* You start a dream with full health and chi. Call the result to wake up with everything you had before. */
  const sleep = hero => {
    const { hp, mp, rice, tea } = hero;
    hero.hp = hero.maxhp;
    hero.mp = hero.maxmp;
    return () => Object.assign(hero, { hp, mp, rice, tea });
  };

  return { bosses, face, boss, sleep };
})();
