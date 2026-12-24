/* Rules for XP, levels and training. */
const Level = (() => {
  /* XP to get from this level to the next: 10, 16, 24, 34, 46... */
  const needed = level => level * level + 3 * level + 6;

  const levelUp = hero => {
    hero.lv++;
    hero.maxhp += PER_LEVEL.hp;
    hero.maxmp += PER_LEVEL.mp;
    hero.atk += PER_LEVEL.atk;
    hero.def += PER_LEVEL.def;
    Dojo.refresh(hero);
    hero.hp = Math.min(hero.maxhp, hero.hp + Math.round(hero.maxhp / 2));
    hero.mp = hero.maxmp;
  };

  /* Adds XP and returns the levels reached, like [4] or [], or [4, 5] after a huge win. */
  const gain = (hero, xp) => {
    const reached = [];
    hero.xp += xp;
    while (hero.xp >= needed(hero.lv)) {
      hero.xp -= needed(hero.lv);
      levelUp(hero);
      reached.push(hero.lv);
    }
    return reached;
  };

  const cardPower = level => BIG_TRAINING.find(({ above }) => level > above)?.times ?? 1;

  /* The training cards for the level you just reached. */
  const cards = level => TRAINING.map(card => {
    const value = card.v * cardPower(level);
    return { ...card, v: value, d: card.d.replace(card.v, value) };
  });

  const train = (hero, { k: stat, v: bonus }) => {
    if (stat === 'hp' || stat === 'mp') hero['max' + stat] += bonus;
    hero[stat] += bonus;
    Dojo.refresh(hero);
  };

  const bossNote = (level, boss) => {
    if (!boss) return '';
    const { n: name, best } = FOES[boss];
    return `Next boss: ${name}. ` + (level < best ? `Best at level ${best}.` : 'You are ready!');
  };

  return { needed, gain, cards, train, bossNote };
})();
