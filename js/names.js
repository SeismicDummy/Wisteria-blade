/* Rules for your name. name: what your ninja is called. called: what villagers call you, if you want something else.
   Only this computer and your own save know it. Other players see the safe name from Friends. */
const Names = (() => {
  const clean = text => {
    const letters = String(text ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'-]/gu, '').replace(/ +/g, ' ').trim();
    return [...letters].slice(0, NAME_LENGTH).join('').trim();
  };
  const read = saved => ({ name: clean(saved?.name), called: clean(saved?.called) });
  const you = hero => hero.called || hero.name || '';

  /* "Hey, ninja!" becomes "Hey, Kai!", but "a ninja" stays the same. */
  const NINJA = /(^|, )(?:my )?(?:(?:young|brave|sleepy|little) (?:ninja|one|flame)|ninja)(?=[.!?,])/gi;
  const speak = (text, hero) => you(hero) ? text.replace(NINJA, (all, start) => start + you(hero)) : text;

  /* Villager lines with your name in them, or none if you did not pick a name. */
  const hellos = hero => you(hero) ? NAMED_HELLOS.map(line => line.replace('{you}', () => you(hero))) : [];
  const tag = (hero, title) => hero.name ? `${hero.name}, ${title}` : title;

  return { clean, read, you, speak, hellos, tag };
})();
