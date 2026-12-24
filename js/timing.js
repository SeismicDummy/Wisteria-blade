/* Rules for pressing at the right moment. Grades: 2 is perfect, 1 is good, 0 is a miss. */
const Timing = (() => {
  const END = { attack: -.35, block: -.18 }; // where the ring stops if you never press

  const grade = (place, window) => {
    if (place === null) return 0;
    const off = Math.abs(place);
    return off < RING.perfect ? 2 : off < window ? 1 : 0;
  };
  const attack = place => grade(place, place < 0 ? RING.inside : RING.outside);
  const block = place => grade(place, RING.block);

  /* How big the ring looks, where 1 is the size of the perfect circle. */
  const size = place => 1 + place * 2.2;
  const circles = () => ({ inside: size(-RING.inside), outside: size(RING.outside) });

  return { END, attack, block, size, circles };
})();
