/* How people walk and run. pose tells where everything is at one moment: the left side comes first, then the right side.
   forward goes from -1 (behind you) to 1 (in front of you). lift is how high a foot is, from 0 (on the ground) to 1.
   stride and swing are how far the feet and the arms go, lean is how much you bend forward, and rise is how far the body goes up.
   elbows is how much the arms are bent. Running legs also have a knee and a foot, measured from the hip (y goes down). */
const Walk = (() => {
  const SPEED = 12, CYCLE = Math.PI * 2 / SPEED; // CYCLE: seconds for one step with each leg
  const THIGH = 10.5, SHIN = 10.5, ANKLE = 4;    // how long the parts of a leg are, and how high the ankle is
  const HIP = 23, HOP = 3;                       // how high the hip is when you stand, and how high you hop between two running steps
  const WALK = { stride: 10, swing: .6, lean: 0, pace: .75 }, RUN = { stride: 14, swing: .95, lean: .2, pace: 1.05 };
  const nobody = () => ({ forward: 0, lift: 0 });
  const STILL = { legs: [nobody(), nobody()], arms: [0, 0], elbows: [0, 0], bob: 0, sway: 0, rise: 0, stride: 0, swing: 0, lean: 0 };

  const speed = running => running ? HERO_SPEED.run : HERO_SPEED.walk;
  /* How much of the step you do in dt seconds: running feet move quicker. */
  const advance = (dt, running) => dt * (running ? RUN : WALK).pace;

  /* A foot swings forward through the air, lands, and then pushes back over the ground. */
  const walkingLeg = turn => ({ forward: -Math.cos(turn), lift: Math.max(0, Math.sin(turn)) });

  const walkPose = turn => {
    const legs = [walkingLeg(turn), walkingLeg(turn + Math.PI)], arms = legs.map(({ forward }) => -forward); // each arm goes against its leg, to keep your balance
    const bob = Math.abs(Math.sin(turn));        // you are highest when your legs pass each other
    return { legs, arms, elbows: arms.map(arm => .15 + .25 * Math.max(0, arm)), bob, rise: bob * 1.8 };
  };

  /* One running leg, in degrees. at: when in the step. thigh: forward is above 0. knee: how much it is bent. flat: 1 when the foot is flat. */
  const RUNNING = [
    { at: 0, thigh: 34, knee: 18, flat: 1 },     // the foot lands
    { at: .16, thigh: 6, knee: 34, flat: 1 },    // the knee gives in under your weight
    { at: .36, thigh: -32, knee: 8, flat: .4 },  // a long push with an almost straight leg
    { at: .5, thigh: -26, knee: 72, flat: 0 },   // the heel kicks up behind
    { at: .66, thigh: 14, knee: 120, flat: 0 },  // the folded leg swings through
    { at: .82, thigh: 66, knee: 96, flat: .3 },  // the knee comes up high
    { at: 1, thigh: 34, knee: 18, flat: 1 }];
  const PUSH = .36;                              // the foot leaves the ground here
  const between = at => {
    const i = RUNNING.findIndex(key => key.at > at), a = RUNNING[i - 1], b = RUNNING[i], t = (at - a.at) / (b.at - a.at), soft = t * t * (3 - 2 * t), mix = part => a[part] + (b[part] - a[part]) * soft;
    return { thigh: mix('thigh') * Math.PI / 180, knee: mix('knee') * Math.PI / 180, flat: mix('flat') };
  };
  /* thigh and knee are in radians here. */
  const bentLeg = ({ thigh, knee, flat }) => {
    const shin = thigh - knee, bent = { x: Math.sin(thigh) * THIGH, y: Math.cos(thigh) * THIGH };
    return { knee: bent, foot: { x: bent.x + Math.sin(shin) * SHIN, y: bent.y + Math.cos(shin) * SHIN }, tilt: -shin * (1 - flat) };
  };
  const runningLeg = at => bentLeg(between(at));
  /* How high the hip is above the ground: the leg on the ground carries it, and in between you fly. */
  const hipHeight = at => {
    const half = at % .5, stand = t => runningLeg(t).foot.y + ANKLE;
    if (half <= PUSH) return stand(half);
    const fly = (half - PUSH) / (.5 - PUSH);
    return stand(PUSH) + (stand(0) - stand(PUSH)) * fly + Math.sin(fly * Math.PI) * HOP;
  };

  const runPose = turn => {
    const at = turn / (Math.PI * 2) % 1, hip = hipHeight(at);
    const legs = [at, (at + .5) % 1].map(runningLeg).map(leg => ({ ...leg, forward: Math.max(-1, Math.min(1, leg.foot.x / 12)), lift: Math.max(0, Math.min(1, (hip - leg.foot.y - ANKLE) / 14)) }));
    const arms = legs.map(({ forward }) => -forward);
    return { legs, arms, elbows: arms.map(arm => 1.6 + .3 * arm), hip, bob: Math.abs(Math.sin(turn)), rise: hip - HIP };
  };

  /* Flying: nothing moves like a step. speed goes from 0 (hovering, one knee up) to 1 (a dash, with both legs behind you). */
  const flight = speed => {
    const mix = (hover, dash) => hover + (dash - hover) * speed, leg = (thigh, knee) => ({ ...bentLeg({ thigh: thigh * Math.PI / 180, knee: knee * Math.PI / 180, flat: 0 }), forward: -.5, lift: 1 });
    return { ...STILL, legs: [leg(mix(-14, -35), mix(40, 12)), leg(mix(62, -12), mix(105, 62))], arms: [mix(-.3, -1), mix(-.3, -1)], elbows: [mix(.6, .2), mix(.6, .2)], hip: HIP, stride: RUN.stride, swing: 1.2, lean: mix(.1, .55) };
  };

  const pose = (time, running) => {
    if (!time) return STILL;
    const turn = time * SPEED, { stride, swing, lean } = running ? RUN : WALK;
    return { ...(running ? runPose : walkPose)(turn), sway: Math.sin(turn), stride, swing, lean }; // sway: your weight leans over the foot on the ground
  };

  return { CYCLE, ANKLE, speed, advance, pose, flight };
})();
