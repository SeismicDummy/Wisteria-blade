/* Rules for making your katana better with monster loot. The upgrades work on every katana you hold. */
const Forge = (() => {
  const next = hero => UPGRADES[hero.forge] || null;
  const bonus = hero => UPGRADES.slice(0, hero.forge).reduce((sum, { atk }) => sum + atk, 0);

  /* What the next upgrade needs, and how much of it you have. */
  const shopping = hero => Object.entries(next(hero)?.needs || {})
    .map(([id, need]) => ({ name: DROPS[id].name, have: hero.loot[id] || 0, need }));

  const ready = hero => !!next(hero) && hero.gold >= next(hero).gold && shopping(hero).every(({ have, need }) => have >= need);

  /* Returns false if you do not have everything. */
  const upgrade = hero => {
    if (!ready(hero)) return false;
    const { needs, gold, atk } = next(hero);
    for (const id in needs) hero.loot[id] -= needs[id];
    hero.gold -= gold;
    hero.forge++;
    Hero.addStats(hero, { atk }, 1);
    return true;
  };

  const color = ({ forge }) => BLADE_COLORS.findLast(({ from }) => forge >= from).color;

  return { next, bonus, shopping, ready, upgrade, color };
})();
