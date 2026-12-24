/* Rules for the modes you win from the bosses (MODES in config.js). The charms you wear decide your mode.
   A form lasts for one fight, and after a mode ends, all modes rest for MODE_REST turns. */
const Modes = (() => {
  const worn = hero => MODES.filter(({ charm }) => Hero.wornCharms(hero).includes(charm));
  const start = () => ({ mode: null, left: 0, rest: 0 });
  const active = form => form.left > 0 ? form.mode : null;
  const ready = (hero, form) => active(form) || form.rest ? [] : worn(hero);
  const transform = (form, mode) => Object.assign(form, { mode, left: mode.turns, rest: 0 });
  const power = form => active(form)?.attack || 1;

  /* Mastery: every use of a mode counts, and a mastered mode always comes in its true form. */
  const mastery = (hero, mode) => hero.mastery[mode.id] || 0;
  const formOf = (hero, mode) => mastery(hero, mode) >= MASTERY.max ? { ...mode, ...mode.max } : mode;
  const practice = (hero, mode) => {
    const before = mastery(hero, mode);
    hero.mastery[mode.id] = Math.min(MASTERY.max, before + MASTERY.perUse);
    return { mode: formOf(hero, mode), unlocked: before < MASTERY.max && hero.mastery[mode.id] === MASTERY.max };
  };

  const blend = (from, to, amount) => '#' + [1, 3, 5].map(i => {
    const [a, b] = [from, to].map(color => parseInt(color.slice(i, i + 2), 16));
    return Math.round(a + (b - a) * amount).toString(16).padStart(2, '0');
  }).join('');
  const CLOTHES = { robe: '#3a3560', sash: '#e8452f', leg: '#2c2850', trim: '#ffffff' }; // the colors if a person has none

  /* The same ninja, with a burning sword, and marks on the face or something else to wear.
     flash: where flashing clothes are right now, from 0 to 1. */
  const look = (person, { marks, aura, wear, clothes }, flash = 0) => {
    const changed = { ...person, marks, fire: aura, ...wear };
    if (!clothes) return changed;
    const amount = clothes.pulse ? flash : clothes.amount;
    const colors = Object.entries(CLOTHES).map(([part, color]) => [part, blend(person[part] || color, clothes.color, amount)]);
    return { ...changed, ...Object.fromEntries(colors) };
  };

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
  const note = (hero, charm) => {
    const found = MODES.find(m => m.charm === charm);
    if (!found) return '';
    const { name, attack, turns } = formOf(hero, found);
    return ` Wear it to use ${name}: attack x${attack} for ${turns} turns, then it rests ${MODE_REST} turns. Mastery: ${mastery(hero, found)} of ${MASTERY.max}.`;
  };

  return { worn, start, active, ready, transform, power, mastery, formOf, practice, look, endTurn, note };
})();
