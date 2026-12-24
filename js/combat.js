/* The damage rule, shared by everyone who fights, and who gets the first hit. */
const Combat = (() => {
  const damage = (attack, defense, multiplier, roll = Math.random) =>
    Math.max(1, Math.round(attack * multiplier * 20 / (20 + defense) * (.92 + roll() * .16)));

  /* How a fight starts: 'sneak' gives you a free hit, 'caught' gives the monster one. */
  const opening = ({ mood, boss }) => {
    if (boss) return 'normal';
    return { calm: 'sneak', angry: 'caught' }[mood] || 'normal';
  };

  return { damage, opening };
})();
