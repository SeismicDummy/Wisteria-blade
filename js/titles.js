/* Rules for titles: earning them and wearing one. */
const Titles = (() => {
  /* Adds every title the hero has just earned, and returns the new ones. */
  const update = hero => {
    const earned = TITLES.filter(title => !hero.titles.includes(title.id) && title.done(hero));
    hero.titles.push(...earned.map(title => title.id));
    return earned;
  };

  const wear = (hero, id) => {
    if (hero.titles.includes(id)) hero.title = id;
  };

  const name = hero => (TITLES.find(title => title.id === hero.title) || TITLES[0]).name;

  return { update, wear, name };
})();
