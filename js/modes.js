/* Rules for the modes you win from the bosses (MODES in config.js). The charms you wear decide your mode.
   A form lasts for one fight, and you can transform once in it. */
const Modes = (() => {
  const worn = hero => MODES.filter(({ charm }) => Hero.wornCharms(hero).includes(charm));
  const start = () => ({ mode: null, left: 0, used: false });
  const active = form => form.left > 0 ? form.mode : null;
  const ready = (hero, form) => form.used ? [] : worn(hero);
  const transform = (form, mode) => Object.assign(form, { mode, left: mode.turns, used: true });
  const power = form => active(form)?.attack || 1;

  /* The same ninja, with marks on the face. */
  const look = (person, mode) => ({ ...person, marks: mode.marks });

  /* Call after each of your turns. Returns the mode at the moment it ends, or null. */
  const endTurn = form => {
    const mode = active(form);
    if (!mode) return null;
    form.left--;
    return active(form) ? null : mode;
  };

  /* What the inventory says about a boss prize. */
  const note = charm => {
    const mode = MODES.find(m => m.charm === charm);
    return mode ? ` Wear it to use ${mode.name}: attack x${mode.attack} for ${mode.turns} turns.` : '';
  };

  return { start, active, ready, transform, power, look, endTurn, note };
})();
