/* Rules for attack animations: which sword cuts appear, when, and where the shadow clones go. */
const Cuts = (() => {
  const LIFE = .3; // seconds one cut is on screen

  /* The cuts for one hit. grade comes from Timing: 0 miss, 1 hit, 2 perfect. In a mode, its aura sets every cut that hits on fire. */
  const plan = (kind, grade, aura) => {
    const { color, size, angles } = CUTS[grade ? kind : 'miss'], gap = angles.length > 4 ? .06 : .08;
    const cuts = angles.map((angle, i) => ({ angle, size, color, wait: i * gap, time: 0 }));
    if (grade === 2) cuts.push({ ...PERFECT_CUT, wait: cuts.length * gap, time: 0 });
    if (!aura || !grade) return cuts;
    return cuts.map(cut => ({ ...cut, fire: aura, color: cut.color === PERFECT_CUT.color ? cut.color : aura.glow }));
  };

  /* 0 when a cut starts, 1 when it is over. */
  const progress = cut => Math.min(1, Math.max(0, (cut.time - cut.wait) / LIFE));
  const update = (cuts, dt) => cuts.map(cut => ({ ...cut, time: cut.time + dt })).filter(cut => progress(cut) < 1);
  const length = cuts => Math.max(...cuts.map(cut => cut.wait)) + LIFE;

  return { LIFE, plan, progress, update, length };
})();

const Clones = (() => {
  /* Where clone number i is. dash goes from 0 (next to you) to 1 (at the monster).
     x: 0 is you and 1 is the monster. y: how far down, or up when it is below 0. */
  const place = (i, dash) => {
    const { home, attack } = CLONES[i], between = (a, b) => a + (b - a) * dash, x = between(home[0], attack[0]);
    return { x, y: between(home[1], attack[1]), flip: x > 1 };
  };

  return { place };
})();
