/* Rules for monster drops and selling them. */
const Loot = (() => {
  /* Puts a beaten monster's drops in the hero's inventory and returns them as a list.
     roll gives a number from 0 to 1. The game uses real luck and the tests use fake dice. */
  const drop = (hero, foeId, roll = Math.random) => {
    const { name, charm, luck } = DROPS[foeId], got = [];
    const amount = roll() < .6 || FOES[foeId].boss ? 1 : 2;
    hero.loot[foeId] = (hero.loot[foeId] || 0) + amount;
    got.push({ id: foeId, name: name + (amount > 1 ? ` x${amount}` : ''), isNew: false });
    if (roll() < FOOD_LUCK) {
      const food = roll() < .6 ? 'rice' : 'tea';
      hero[food]++;
      got.push({ id: food, name: FOOD[food].name, isNew: false });
    }
    if (roll() < luck && !hero.charms.includes(charm)) {
      hero.charms.push(charm);
      got.push({ id: charm, name: CHARMS[charm].name, isNew: true });
    }
    return got;
  };

  const value = hero => Object.keys(hero.loot).reduce((sum, id) => sum + hero.loot[id] * DROPS[id].sell, 0);

  /* Counts go to 0 but stay listed, so the inventory remembers what you have found. */
  const sellAll = hero => {
    hero.gold += value(hero);
    for (const id in hero.loot) hero.loot[id] = 0;
  };

  return { drop, value, sellAll };
})();
