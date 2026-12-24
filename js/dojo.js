/* Rules for training in the dojos. Every village has its own dojo and its own limit. */
const Dojo = (() => {
  const LIFT = { press: .22, sink: .3 }; // how far one press lifts the boulder, and how fast it sinks each second

  const sets = (hero, village, stat) => hero.dojo[village]?.[stat] || 0;
  const full = (hero, village, stat) => sets(hero, village, stat) >= DOJO.maxSets;
  const percentIn = (hero, village, stat) => sets(hero, village, stat) * DOJO.perSet;
  const percent = (hero, stat) => Object.keys(hero.dojo).reduce((sum, village) => sum + percentIn(hero, village, stat), 0);

  /* Works out the dojo bonus again. Call it whenever a stat changes, so the bonus grows with you. */
  const refresh = hero => {
    for (const stat in DRILLS) {
      const untrained = hero[stat] - (hero.dojoAdded[stat] || 0);
      hero.dojoAdded[stat] = Math.ceil(untrained * percent(hero, stat) / 100);
      hero[stat] = untrained + hero.dojoAdded[stat];
    }
  };

  /* Call after a finished set. Returns false if this dojo has nothing more to teach. */
  const train = (hero, village, stat) => {
    if (full(hero, village, stat)) return false;
    const { maxhp, maxmp } = hero;
    hero.dojo[village] = { ...hero.dojo[village], [stat]: sets(hero, village, stat) + 1 };
    refresh(hero);
    hero.hp += hero.maxhp - maxhp;
    hero.mp += hero.maxmp - maxmp;
    return true;
  };

  /* Repeats of the set you are in the middle of. */
  const reps = (hero, village, stat) => hero.practice[village]?.[stat] || 0;

  /* Call after every good repeat. Returns true if it finished the set. */
  const repeat = (hero, village, stat) => {
    const count = reps(hero, village, stat) + 1, done = count >= DOJO.reps;
    hero.practice[village] = { ...hero.practice[village], [stat]: done ? 0 : count };
    if (done) train(hero, village, stat);
    return done;
  };

  /* Where the boulder is: 0 is on the ground, 1 is over your head. */
  const sink = (height, seconds) => Math.max(0, height - seconds * LIFT.sink);
  const lift = (height, seconds) => sink(height, seconds) + LIFT.press;

  return { sets, full, percent, percentIn, refresh, train, reps, repeat, sink, lift };
})();
