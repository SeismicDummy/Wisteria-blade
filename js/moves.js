/* Rules for the special moves of the bosses. The numbers are in config.js. */
const Moves = (() => {
  const LANES = [0, 1, 2], MIDDLE = 1;

  /* Does the boss use its move this turn? It wins its patience back slowly, unless it is angry. */
  const due = ({ move }, turn, rage) => !!move && turn % (rage ? 3 : 6) === 2;

  /* grade is how well you blocked, from Timing. */
  const freezes = grade => grade === 0;

  /* A list of waves. Each wave is the lanes that get hit, and the safe lane is never where you just were. */
  const rain = (waves, roll = Math.random) => {
    let safe = MIDDLE;
    return Array.from({ length: waves }, () => {
      const choices = LANES.filter(lane => lane !== safe);
      safe = choices[Math.floor(roll() * choices.length)];
      return LANES.filter(lane => lane !== safe);
    });
  };

  const step = (lane, way) => Math.max(0, Math.min(LANES.length - 1, lane + way));

  return { MIDDLE, due, freezes, rain, step };
})();
