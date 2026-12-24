/* Rules for villagers who greet you: who says something, when, and how much they move (WELCOME and HELLOS in config.js).
   Each villager remembers their last hello: { at: when it started, says, seen: when you were last close }. */
const Welcome = (() => {
  const pick = (list, roll) => list[Math.floor(roll() * list.length)];

  const linesFor = ({ id }, hero) => {
    const thanks = THANKS[hero.map];
    return [...HELLOS[id].says.map(line => Names.speak(line, hero)), ...Names.hellos(hero), ...(thanks && hero[thanks.after] ? thanks.says : [])];
  };

  /* Call this while you walk. Returns the villager who starts to greet you now, or null.
     Only one villager starts at a time, and nobody repeats it until you were away for a while. */
  const meet = (people, hero, now, { welcome = '', roll = Math.random } = {}) => {
    const far = ({ x, y }) => Math.hypot(x - hero.x, y - hero.y), friendly = people.filter(({ id }) => HELLOS[id]);
    const waiting = friendly.filter(person => far(person) <= WELCOME.close && !(now - person.hello?.seen <= WELCOME.forget));
    for (const { hello, ...person } of friendly) if (hello && !(now - hello.seen > WELCOME.forget) && far(person) <= WELCOME.close) hello.seen = now;
    if (!waiting.length || friendly.some(({ hello }) => now - hello?.at < WELCOME.gap)) return null;
    const next = waiting.reduce((a, b) => far(b) < far(a) ? b : a);
    next.hello = { at: now, seen: now, says: welcome || pick(linesFor(next, hero), roll) };
    return next;
  };

  /* How strongly a villager moves right now: 0 is standing still, 1 is the whole move. It starts and ends softly. */
  const strength = ({ hello }, now) => {
    const time = hello ? now - hello.at : -1;
    return Math.max(0, Math.min(1, time * 4, (WELCOME.time - time) * 4));
  };

  /* The move as something the drawing code knows, like { wave: 1 }. */
  const move = (person, now) => ({ [HELLOS[person.id]?.move]: strength(person, now) });

  return { meet, strength, move };
})();
