/* Rules for the modes you win from the bosses (MODES in config.js). The charms you wear decide your mode.
   A form lasts for one fight, and after a mode ends, all modes rest for MODE_REST turns. */
const Modes = (() => {
  const worn = hero => MODES.filter(({ charm }) => Hero.wornCharms(hero).includes(charm));
  const start = () => ({ mode: null, left: 0, rest: 0 });
  const active = form => form.left > 0 ? form.mode : null;
  const ready = (hero, form) => active(form) || form.rest ? [] : worn(hero);
  const transform = (form, mode) => Object.assign(form, { mode, left: mode.turns, rest: 0 });
  const power = form => active(form)?.attack || 1;

  /* The same ninja, with marks on the face and a burning sword. */
  const look = (person, mode) => ({ ...person, marks: mode.marks, fire: mode.aura });

  /* Call after each of your turns. Returns the mode at the moment it ends, or null. */
  const endTurn = form => {
    const mode = active(form);
    if (!mode) {
      form.rest = Math.max(0, form.rest - 1);
      return null;
    }
    form.left--;
    if (active(form)) return null;
    form.rest = MODE_REST;
    return mode;
  };

  /* What the inventory says about a boss prize. */
  const note = charm => {
    const mode = MODES.find(m => m.charm === charm);
    return mode ? ` Wear it to use ${mode.name}: attack x${mode.attack} for ${mode.turns} turns, then it rests ${MODE_REST} turns.` : '';
  };

  return { worn, start, active, ready, transform, power, look, endTurn, note };
})();
