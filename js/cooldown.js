/* Strong skills need a rest after you use them. resting remembers, for one fight, how many turns each skill still rests. */
const Cooldown = (() => {
  const strength = skill => skill.heal ? skill.heal * COOLDOWN.healing : skill.m * skill.hits;
  const of = skill => COOLDOWN.steps.filter(step => strength(skill) >= step).length;
  const left = (resting, skill) => resting[skill.n] || 0;
  /* One extra, because the next turn takes one away before you choose. */
  const use = (resting, skill) => { if (of(skill)) resting[skill.n] = of(skill) + 1; };
  const nextTurn = resting => { for (const name in resting) resting[name] = Math.max(0, resting[name] - 1); };
  const words = turns => turns ? `${turns} turn${turns > 1 ? 's' : ''}` : '';
  return { of, left, use, nextTurn, words };
})();
