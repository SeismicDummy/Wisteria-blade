/* Rules for oni mode, the power you win from Kurogane. A form lasts for one fight. */
const OniMode = (() => {
  const unlocked = hero => hero.charms.includes('heart') || !!hero.won;
  const start = () => ({ left: 0, used: false });
  const active = form => form.left > 0;
  const ready = (hero, form) => unlocked(hero) && !form.used;
  const transform = form => Object.assign(form, { left: ONI_MODE.turns, used: true });
  const power = form => active(form) ? ONI_MODE.attack : 1;

  /* The same ninja, with dark marks on the face. */
  const look = person => ({ ...person, marks: true });

  /* Call after each of your turns. Returns true at the moment you change back. */
  const endTurn = form => {
    if (!active(form)) return false;
    form.left--;
    return !active(form);
  };

  return { unlocked, start, active, ready, transform, power, look, endTurn };
})();
