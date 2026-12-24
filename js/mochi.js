/* Rules for Mochi the cat: joining, following and helping in battle. */
const Mochi = (() => {
  const STEPS_BEHIND = .9; // how far behind you she walks, in map squares

  const join = hero => {
    if (!hero.quest) return false;
    hero.mochi = 1;
    return true;
  };

  /* She grows with you. Each training adds a part of that, and always at least 1. */
  const attack = ({ lv, mochiLv }) => {
    const natural = MOCHI.atk + MOCHI.perLevel * lv;
    return MOCHI.power * Math.round(natural + (mochiLv - 1) * Math.max(1, natural * MOCHI.training));
  };

  /* Gold for her next level, or null when she is at the top. */
  const price = ({ mochiLv }) => mochiLv < MOCHI.maxLevel ? MOCHI.price * mochiLv : null;

  /* Returns false if she cannot train right now. */
  const train = hero => {
    const cost = price(hero);
    if (!hero.mochi || cost === null || hero.gold < cost) return false;
    hero.gold -= cost;
    hero.mochiLv++;
    return true;
  };

  /* Her move after yours. rest: how many turns until she can purr again. */
  const act = (hero, { perfect, foeDef, rest }, roll = Math.random) => {
    const badlyHurt = hero.hp < hero.maxhp * MOCHI.purrBelow;
    if (hero.lv >= MOCHI.purrLevel && badlyHurt && !rest)
      return { move: 'purr', amount: Math.round(hero.maxhp * MOCHI.purrHeal) };
    return { move: 'scratch', amount: Combat.damage(attack(hero), foeDef, perfect ? MOCHI.perfect : 1, roll) };
  };

  /* trail is the path you walked, oldest point first. Mochi stands on trail[0]. */
  const follow = (trail, x, y) => {
    const last = trail[trail.length - 1], gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    if (last.x === x && last.y === y) return;
    trail.push({ x, y });
    let length = 0;
    for (let i = 1; i < trail.length; i++) length += gap(trail[i - 1], trail[i]);
    while (trail.length > 2 && length - gap(trail[0], trail[1]) >= STEPS_BEHIND) {
      length -= gap(trail[0], trail[1]);
      trail.shift();
    }
  };

  return { join, attack, price, train, act, follow };
})();
