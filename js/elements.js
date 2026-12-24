/* Which element beats which. The lists are in config.js. */
const Elements = (() => {
  const beats = (attack, target) => !!ELEMENTS[attack]?.beats.includes(target);
  const boost = (attack, target) => beats(attack, target) ? ELEMENT_BOOST : 1;
  const why = (attack, target) => `${ELEMENTS[attack].name} beats ${ELEMENTS[target].name.toLowerCase()}!`;

  return { beats, boost, why };
})();
