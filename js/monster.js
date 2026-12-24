/* Rules for how monsters move and feel: calm, then alert when they see you, then angry. */
const Monster = (() => {
  const REST = 2, STROLL = 2.5; // seconds before it can get angry again, and how far it wanders from home

  const create = (k, i, x, y, roll = Math.random) =>
    ({ k, i, x, y, hx: x, hy: y, vx: 0, vy: 0, t: roll() * 2, mood: 'calm', rest: 0, dir: 0, walking: false, walked: 0 });

  const sendHome = foe => Object.assign(foe, { x: foe.hx, y: foe.hy, vx: 0, vy: 0, mood: 'calm', walking: false });

  const face = (foe, dx, dy) => {
    if (dx || dy) foe.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 3) : dy < 0 ? 1 : 0;
  };

  /* Monsters see ahead and to the sides, but not behind them. */
  const LOOK = [[0, 1], [0, -1], [-1, 0], [1, 0]]; // down, up, left, right
  const inFront = (foe, dx, dy, distance) => (LOOK[foe.dir][0] * dx + LOOK[foe.dir][1] * dy) / distance > -.3;

  /* True when no bamboo stands between the monster and the hero. */
  const sees = (foe, hero, distance, canWalk) => {
    for (let d = .4; d < distance; d += .4)
      if (!canWalk(foe.x + (hero.x - foe.x) * d / distance, foe.y + (hero.y - foe.y) * d / distance)) return false;
    return true;
  };

  /* Every few seconds, pick a new way to stroll or stand still. Far from home, always head back. */
  const wander = (foe, dt, roll) => {
    foe.t -= dt;
    if (foe.t > 0) return;
    foe.t = 1 + roll() * 2;
    const dx = foe.hx - foe.x, dy = foe.hy - foe.y, away = Math.hypot(dx, dy) > STROLL;
    const angle = Math.atan2(dy, dx) + (roll() - .5) * (away ? 1 : 5), go = away || roll() < .75;
    foe.vx = go ? Math.cos(angle) * SENSES.calmSpeed : 0;
    foe.vy = go ? Math.sin(angle) * SENSES.calmSpeed : 0;
  };

  const move = (foe, dt, canWalk) => {
    const { x, y } = foe;
    if (canWalk(x + foe.vx * dt, y)) foe.x += foe.vx * dt;
    if (canWalk(foe.x, y + foe.vy * dt)) foe.y += foe.vy * dt;
    const moved = Math.hypot(foe.x - x, foe.y - y);
    foe.walking = moved > 0;
    foe.walked += moved;
  };

  /* One moment in a monster's life. Returns 'noticed' at the moment it spots the hero. */
  const step = (foe, hero, dt, canWalk, { hidden = false, roll = Math.random } = {}) => {
    const dx = hero.x - foe.x, dy = hero.y - foe.y, distance = Math.hypot(dx, dy) || 1;
    foe.rest -= dt;
    if (foe.mood === 'calm' && !hidden && foe.rest <= 0 && distance < SENSES.notice
      && inFront(foe, dx, dy, distance) && sees(foe, hero, distance, canWalk)) {
      Object.assign(foe, { mood: 'alert', t: SENSES.surprise, vx: 0, vy: 0, walking: false });
      face(foe, dx, dy);
      return 'noticed';
    }
    if (foe.mood === 'alert') {
      face(foe, dx, dy);
      foe.t -= dt;
      if (foe.t <= 0) foe.mood = 'angry';
      return '';
    }
    if (foe.mood === 'angry') {
      if (distance > SENSES.giveUp || Math.hypot(foe.x - foe.hx, foe.y - foe.hy) > SENSES.leash)
        Object.assign(foe, { mood: 'calm', rest: REST, t: 0 });
      else Object.assign(foe, { vx: dx / distance * SENSES.angrySpeed, vy: dy / distance * SENSES.angrySpeed });
    }
    if (foe.mood === 'calm') wander(foe, dt, roll);
    face(foe, foe.vx, foe.vy);
    move(foe, dt, canWalk);
    return '';
  };

  return { create, sendHome, step };
})();
