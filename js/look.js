/* Rules for how your ninja looks. A look is a list of choices, like { hair: 'spiky', eyes: 'green' }. */
const Look = (() => {
  const { find, build, create, clean, pick } = Choices(LOOKS);

  const random = (roll = Math.random) =>
    build(part => LOOKS[part].choices[Math.floor(roll() * LOOKS[part].choices.length)].id);

  /* Turns the choices into the colors and shapes the drawing code needs. */
  const toPerson = look => {
    const color = part => find(part, look[part]).color;
    return {
      style: look.hair, hair: color('hairColor'), eye: color('eyes'), skin: color('skin'), robe: color('outfit'),
      band: color('band'), sash: color('band') || '#e6e2f2', extra: look.extra, face: look.face, clothes: look.clothes, trim: color('trim'), bigEyes: 1, blade: 1,
    };
  };

  return { create, clean, pick, random, toPerson };
})();
