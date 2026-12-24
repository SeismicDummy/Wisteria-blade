/* Picking from lists. My ninja and Settings both use it.
   lists: { part: { start, choices: [{ id, ... }] } }. start is the first pick, or the first choice if it is missing. */
const Choices = lists => {
  const parts = Object.keys(lists);
  const find = (part, id) => lists[part].choices.find(choice => choice.id === id);
  const first = part => find(part, lists[part].start) || lists[part].choices[0];
  const build = chooseId => Object.fromEntries(parts.map(part => [part, chooseId(part)]));

  const create = () => build(part => first(part).id);

  /* Keeps the choices that exist and uses the starting choice for anything else. */
  const clean = saved => build(part => (find(part, saved?.[part]) || first(part)).id);

  const pick = (picked, part, id) => find(part, id) ? { ...picked, [part]: id } : { ...picked };

  return { find, build, create, clean, pick };
};
