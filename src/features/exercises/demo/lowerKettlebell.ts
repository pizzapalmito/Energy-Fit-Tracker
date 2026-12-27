import { ease, hangingGrip, pulse, stance, stride } from './lowerMotion'
import { add, cycle, lerp, local, mirror, mix, pair, pose, rad, shoulder, type Library, type Motion, type Pose, type Side, type Vec } from './motion'

const lockout = (p: Pose, s: Side): Vec => add(shoulder(p, s), [0, 64.8, 0])
const rackGrip = (p: Pose, s: Side): Vec => add(shoulder(p, s), [-3 * s, 7, 17])

function bellSquat(t: number, style: 'double' | 'goblet' | 'overhead') {
  const p = stance(23, 24)
  p.hip = [0, mix(p.hip[1], 35, t), -19 * t]
  p.tilt = 3 + 18 * t
  p.elbows = mirror(.35, -1, .24)
  if (style === 'double') p.hands = pair(s => rackGrip(p, s))
  if (style === 'goblet') p.hands = pair(s => local(p, s * 6, 48, 23))
  if (style === 'overhead') {
    p.hands = [lockout(p, 1), add(shoulder(p, -1), [-51, -13, 32])]
    p.elbows[0] = [.6, 0, -.55]
  }
  return p
}

function windmill(style: 'normal' | 'behind' | 'double' | 'press'): Motion {
  const press = style === 'press'
  return {
    tool: 'kettlebell', hold: style === 'double' ? undefined : 'left', yaw: -27, seconds: press ? 5 : 4.4,
    sample(rep, phase) {
      const t = press ? pulse(phase, 0, .42, .47, .78) : rep
      const extension = press ? pulse(phase, .1, .44, .82, 1) : 1
      const p = stance(27, 17)
      p.toes = [-20, -46]
      p.knees = [[-.15, 0, 1], [-.82, 0, 1]]
      p.hip = [16 * t, 91 - (style === 'double' ? 9 : 19) * t, -15 * t]
      p.lean = -37 * t
      p.twist = 46 * t
      p.tilt = (style === 'double' ? 55 : 77) * t
      p.hands = [
        lerp(rackGrip(p, 1), lockout(p, 1), extension),
        style === 'behind' ? local(p, -6, 18, -12) : add(shoulder(p, -1), [-5, -64.4, 0]),
      ]
      p.elbows = mirror(.8, -.55, -.2)
      return p
    },
  }
}

// A floor clean, a hang clean and a snatch share a hip drive, but differ
// in start height, turnover and catch. The hips finish before the arms.
function drive(t: number, hang = false) {
  const bend = 1 - ease(t, 0, .76)
  const p = stance(24, 23)
  p.hip = [0, mix(p.hip[1], hang ? 76 : 58, bend), -24 * bend]
  p.tilt = (hang ? 52 : 60) * bend
  return p
}

function cleanGrip(p: Pose, s: Side, t: number, width: number, hang = false): Vec {
  const [, y, z] = shoulder(p, s)
  const travel = ease(t, .14, 1)
  const start = hang ? -24 : -12
  const dy = Math.sqrt(64 ** 2 - (18.6 - width) ** 2 - start ** 2)
  return [
    s * mix(width, 15.6, travel),
    Math.max(25, y + mix(-dy, 7, travel)),
    z + mix(start, 17, travel) + 19 * Math.sin(travel * Math.PI),
  ]
}

function freeArm(p: Pose, t: number): Vec {
  return add(shoulder(p, -1), [-21 - 12 * t, -44, -36 + 42 * t])
}

function clean(kind: 'dead' | 'hang' | 'bottoms' | 'one' | 'double' | 'palm' | 'palms'): Motion {
  const hang = kind === 'hang' || kind === 'bottoms'
  const double = kind === 'double', shared = kind === 'palms', flip = shared || kind === 'palm'
  return {
    tool: 'kettlebell', hold: double ? undefined : shared ? 'shared' : 'left',
    yaw: double || shared ? 38 : 55, seconds: flip ? 4.5 : 3.4,
    sample(_, phase) {
      const t = pulse(phase, 0, kind === 'dead' ? .38 : .43, .55, 1)
      const p = drive(t, hang)
      const turn = ease(t, .51, .98)
      const width = double ? 11 : 4
      p.hands = pair<Vec>(s => {
        if (s < 0 && !double && !shared) return freeArm(p, t)
        const v = cleanGrip(p, s, t, width, hang)
        if (shared) v[0] = s * 5
        if (kind === 'bottoms') v[0] += 8 * turn
        if (flip) {
          v[1] += 10 * Math.sin(Math.PI * turn)
          v[2] += 11 * turn
        }
        return v
      })
      p.grip = [39 * turn, -39 * turn]
      p.elbows = mirror(.43, -1, -.42)
      if (kind === 'bottoms') p.bellTilt = -36 * (1 - turn) + 180 * turn
      if (flip) {
        // The bell turns over in the air and lands on the palm(s).
        p.bellTilt = 360 * turn
        p.weight = add(p.hands[0], [shared ? -5 : 0, 24 * turn, 0])
      }
      return p
    },
  }
}

function alternate(simultaneous: boolean): Motion {
  return {
    tool: 'kettlebell', yaw: 33, seconds: simultaneous ? 3.8 : 4.6,
    sample(t) {
      const left = simultaneous ? 1 - t : 1 - ease(t, 0, .65)
      const right = simultaneous ? t : ease(t, .35, 1)
      const p = drive(1 - .61 * Math.sin(t * Math.PI), true)
      p.hands = [cleanGrip(p, 1, left, 11, true), cleanGrip(p, -1, right, 11, true)]
      p.elbows = mirror(.45, -1, -.35)
      p.grip = [42 * left, -42 * right]
      return p
    },
  }
}

type Press = 'push' | 'jerk' | 'split' | 'snatch' | 'splitSnatch' | 'cleanJerk' | 'thruster' | 'para'

function overhead(style: Press, double = false): Motion {
  const cleanJerk = style === 'cleanJerk', snatch = style === 'snatch' || style === 'splitSnatch'
  const split = style === 'split' || style === 'splitSnatch'
  const receive = split || style === 'jerk' || cleanJerk
  const floor = snatch || cleanJerk
  return {
    tool: 'kettlebell', hold: double ? undefined : 'left', yaw: split ? 58 : 31, seconds: cleanJerk ? 5.6 : 3.8,
    sample(_, phase) {
      const t = cleanJerk ? Math.max(0, (phase - .24) / .6) : phase
      const pickup = floor ? pulse(phase, 0, snatch ? .34 : .28, snatch ? .7 : .76, 1) : 1
      const dip = floor && snatch || style === 'para' ? 0 : pulse(t, 0, .22, .23, .39)
      const extend = pulse(t, style === 'para' ? 0 : snatch ? .22 : .31, .49, .69, snatch ? .92 : 1)
      const catchBend = receive ? pulse(t, .37, .49, .51, .72) : 0
      const p = style === 'thruster' ? bellSquat(dip, 'double') : drive(pickup)
      if (style !== 'thruster') {
        p.hip[1] -= 12 * dip + (split ? 23 : 15) * catchBend
        p.hip[2] -= 6 * dip + 5 * catchBend
        p.tilt += 5 * dip + 4 * catchBend
      }
      if (split) {
        const spread = pulse(t, .35, .49, .57, .73)
        p.ankles = [[18, 9, 33 * spread], [-18, 9 + 9 * spread, -39 * spread]]
        p.feet = [0, 56 * spread]
      }
      p.hands = pair<Vec>(s => {
        if (!double && s < 0) return freeArm(p, pickup)
        const start = floor ? cleanGrip(p, s, pickup, double ? 11 : 5) : rackGrip(p, s)
        const grip = lerp(start, lockout(p, s), extend)
        if (snatch) grip[2] += 19 * Math.sin(Math.PI * extend)
        if (style === 'para') grip[0] += s * (14 * (1 - extend) + 11 * Math.sin(Math.PI * extend))
        return grip
      })
      p.elbows = mirror(style === 'para' ? 1.35 : snatch ? .92 : .62, -.88, -.48)
      p.grip = [35 * (pickup - extend), -35 * (pickup - extend)]
      return p
    },
  }
}

function halo(extension: boolean): Motion {
  return {
    tool: 'kettlebell', hold: 'shared', yaw: 36, seconds: extension ? 9 : 3.6,
    sample(_, phase) {
      const t = extension ? 2 * phase % 1 : phase
      const turn = extension ? (ease(t, 0, .29) + ease(t, .71, 1)) * .5 : t
      const raise = extension ? pulse(t, .3, .49, .51, .7) : 0
      const a = turn * Math.PI * 2 * (extension && phase > .5 ? -1 : 1)
      const x = 26 * Math.sin(a), z = 24 * Math.cos(a) + 22 * raise
      const y = 143 + 22 * cycle(turn) + 9 * Math.sin(a) ** 2 + 42 * raise
      return pose({
        hip: [0, 93, 0], hands: pair(s => [x + s * 6, y, z]),
        bellTilt: 180, elbows: mirror(.43, -.68 + 1.7 * cycle(turn), .12 + cycle(turn)),
      })
    },
  }
}

// One hand carries the bell while the other reaches into the gap. Fade the
// free hand to its pickup point before the weight changes hands.
function weave(figure: boolean): Motion {
  return {
    tool: 'kettlebell', hold: 'shared', yaw: 30, seconds: 4.5,
    sample(_, phase) {
      const a = phase * 2 * Math.PI, side = Math.sin(a)
      const p = stance(31, 26)
      p.hip = [5 * side, 66, -21]
      p.tilt = 58
      p.twist = 18 * side
      p.weight = [45 * side, 43 + 4 * side ** 2, 2 + 26 * side ** 2 - (figure ? 17 * Math.sin(2 * a) : 0)]
      const grip = p.weight
      p.hands = pair(s => {
        const release = ease(-s * side, 0, .68)
        return lerp(add(grip, [s * 4 * (1 - Math.abs(side)), 0, 0]), [s * 33, 49, 33], release)
      })
      p.elbows = mirror(.79, -.25, -.73)
      return p
    },
  }
}

function pass(phase: number) {
  const lead = phase % 1 < .5 ? 1 : -1, t = 2 * phase % 1
  const depth = cycle(t)
  const p = stride(depth, lead, 'forward')
  p.hip[1] -= 1.5 * depth
  const transfer = ease(t, .37, .63)
  const meet = pulse(t, .29, .48, .52, .71)
  const target: Vec = [lead * 12, 39, 58]
  const before = hangingGrip(p, lead === 1 ? -1 : 1, 14)
  const after = hangingGrip(p, lead, 14)
  const path = lerp(lerp(before, after, transfer), target, meet)
  p.hands = pair(s => {
    const active = s === lead ? ease(t, .33, .48) : 1 - ease(t, .52, .67)
    return lerp(hangingGrip(p, s, 14), add(path, [s * 4 * meet, 0, 0]), active)
  })
  p.weight = path
  return p
}

function getUp(lunge: boolean): Motion {
  return {
    tool: 'kettlebell', hold: 'left', yaw: -49, seconds: 10,
    sample(t) {
      // Roll onto the free forearm, post the palm, bridge, sweep the leg,
      // then stand. Keep the loaded hand stacked over its shoulder.
      const sit = ease(t, 0, .4), bridge = ease(t, .32, .55), sweep = ease(t, .41, .7)
      const kneel = ease(t, .52, .69), rise = ease(t, .73, .96), join = ease(t, .8, 1)
      const post = pulse(t, .05, .4, .51, .75)
      const p = pose({
        hip: [-8 * post, 12 + 24 * bridge + (lunge ? 14 : 0) * kneel + (lunge ? 43 : 57) * rise,
          2 * bridge + 26 * rise],
        tilt: -90 + 56 * sit + 26 * bridge + (lunge ? 12 : 30) * kneel - (lunge ? 4 : 22) * rise,
        lean: -33 * post, twist: -24 * post,
        ankles: [[13, 9, 38 - 10 * rise], [
          -14 - (lunge ? 0 : 19) * Math.sin(Math.PI * sweep),
          9 + 7 * Math.sin(Math.PI * sweep) + (lunge ? 8 * (sweep - join) : 0),
          84 - (lunge ? 124 : 46) * sweep + (lunge ? 68 * join : -10 * rise),
        ]],
        feet: [0, -84 * (1 - sweep) + (lunge ? 56 * (sweep - join) : 0)],
        knees: [[.14, 1 - rise, .28 + rise], [-.26 - 1.9 * Math.sin(Math.PI * sweep), 1 - (lunge ? 1.5 : 1) * sweep, .2 + .8 * sweep]],
      })
      const elbow = lerp([-77, 5, -32], [-53, 5, -22], sit)
      const release = ease(t, .5, .66)
      p.hands = [lockout(p, 1), lerp(elbow, add(shoulder(p, -1), [-37, -48, 6]), release)]
      p.elbows = [[.73, 0, -.8], [-.62, -.04, -.51]]
      return p
    },
  }
}

function plyo(phase: number) {
  const s = phase % 1 < .5 ? 1 : -1, t = (2 * phase) % 1
  const dip = pulse(t, 0, .42, .43, .78), jump = pulse(t, .63, .83, .84, 1)
  const shift = s * (1 - 2 * ease(t, .68, .98))
  const slope = Math.asin((48 - 24 * dip + 12 * jump) / 133)
  const p = pose({
    hip: [-15 * shift, 18 + 82 * Math.sin(slope), -51 - 82 * (1 - Math.cos(slope))],
    tilt: 90 - slope / rad, ankles: mirror(15, 18, -133), knees: mirror(.03, -1, .5), feet: [70, 70],
    hands: pair(side => [(side - shift) * 24, 15 + side * shift * 10 + 16 * jump, 0]),
    elbows: mirror(.82, 0, -.87), weight: [0, 25, 0],
  })
  return p
}

export const bells: Library = {
  'advanced-kettlebell-windmill': windmill('behind'),
  'alternating-hang-clean': alternate(false),
  'bent-press': windmill('press'),
  'bottoms-up-clean-from-the-hang-position': clean('bottoms'),
  'double-kettlebell-alternating-hang-clean': alternate(true),
  'double-kettlebell-jerk': overhead('split', true),
  'double-kettlebell-push-press': overhead('push', true),
  'double-kettlebell-snatch': overhead('snatch', true),
  'double-kettlebell-windmill': windmill('double'),
  'front-squats-with-two-kettlebells': { tool: 'kettlebell', yaw: 39, sample: t => bellSquat(t, 'double') },
  'goblet-squat': { tool: 'kettlebell', hold: 'shared', yaw: 47, sample: t => bellSquat(t, 'goblet') },
  'kettlebell-dead-clean': clean('dead'),
  'kettlebell-figure-8': weave(true),
  'kettlebell-halo': halo(false),
  'kettlebell-halo-with-overhead-extension': halo(true),
  'kettlebell-hang-clean': clean('hang'),
  'kettlebell-one-legged-deadlift': {
    tool: 'kettlebell', hold: 'left', yaw: 67, seconds: 4,
    sample(t) {
      const angle = (8 + 77 * t) * rad
      const p = pose({
        hip: [4, 92 - 6 * t, -22 * t], tilt: 85 * t, feet: [0, 75 * t],
        knees: [[.08, 0, 1], [-.05, -t, 1]],
      })
      p.ankles = [[13, 9, 0], add(p.hip, [-9, -79 * Math.cos(angle), -79 * Math.sin(angle)])]
      p.hands = [add(shoulder(p, 1), [2, -64.7, 0]), add(shoulder(p, -1), [-42, -41, 18])]
      return p
    },
  },
  'kettlebell-pass-between-the-legs': weave(false),
  'kettlebell-pirate-ships': {
    tool: 'kettlebell', hold: 'shared', yaw: 33, seconds: 4.4,
    sample(_, phase) {
      const swing = Math.sin(2 * Math.PI * phase)
      const p = stance(30, 25)
      p.twist = 69 * swing
      p.pelvis = 22 * swing
      const angle = (20 + 84 * swing ** 2) * rad
      p.hands = pair(s => local(p, s * 5, 51 - 63 * Math.cos(angle), 63 * Math.sin(angle)))
      p.grip = [-p.twist, -p.twist]
      return p
    },
  },
  'kettlebell-pistol-squat': {
    tool: 'kettlebell', hold: 'shared', yaw: 57, seconds: 4.7,
    sample(t) {
      const a = (18 + 66 * t) * rad
      const p = pose({ hip: [3, 93 - 61 * t, -21 * t], tilt: 4 + 31 * t, feet: [0, -81 * t] })
      p.ankles[1] = add(p.hip, [-10, -84 * Math.cos(a), 84 * Math.sin(a)])
      p.knees[1] = [-.05, 1, 1]
      p.hands = pair(s => add(shoulder(p, s), [-s * 13, -24 + 15 * t, 27 + 27 * t]))
      p.elbows = mirror(.37, -1, -.2)
      return p
    },
  },
  'kettlebell-sumo-high-pull': {
    tool: 'kettlebell', hold: 'shared', yaw: 30,
    sample(t) {
      const p = drive(t)
      p.ankles = mirror(34, 9, 0)
      p.knees = mirror(.66, 0, 1)
      p.toes = [33, -33]
      p.hip[1] -= 3 * t
      const [, y, z] = shoulder(p, 1)
      p.hands = mirror(5, y - 58 + 55 * t, z - 11 + 34 * t)
      p.elbows = mirror(1, .54, -.2)
      return p
    },
  },
  'kettlebell-thruster': overhead('thruster', true),
  'kettlebell-turkish-get-up-lunge-style': getUp(true),
  'kettlebell-turkish-get-up-squat-style': getUp(false),
  'kettlebell-windmill': windmill('normal'),
  'lunge-pass-through': { tool: 'kettlebell', hold: 'shared', seconds: 7, yaw: 30, sample: (_, phase) => pass(phase) },
  'one-arm-kettlebell-clean': clean('one'),
  'one-arm-kettlebell-clean-and-jerk': overhead('cleanJerk'),
  'one-arm-kettlebell-jerk': overhead('jerk'),
  'one-arm-kettlebell-para-press': overhead('para'),
  'one-arm-kettlebell-push-press': overhead('push'),
  'one-arm-kettlebell-snatch': overhead('snatch'),
  'one-arm-kettlebell-split-jerk': overhead('split'),
  'one-arm-kettlebell-split-snatch': overhead('splitSnatch'),
  'one-arm-kettlebell-swings': {
    tool: 'kettlebell', hold: 'left', yaw: 119, seconds: 2.5,
    sample(t) {
      const p = drive(t, true)
      const angle = (-28 + 119 * t) * rad
      p.hands = [add(shoulder(p, 1), [-14 + 13 * t, -63 * Math.cos(angle), 63 * Math.sin(angle)]), freeArm(p, t)]
      p.bellTilt = -43 + 131 * t
      return p
    },
  },
  'one-arm-open-palm-kettlebell-clean': clean('palm'),
  'one-arm-overhead-kettlebell-squats': { tool: 'kettlebell', hold: 'left', yaw: 42, sample: t => bellSquat(t, 'overhead') },
  'open-palm-kettlebell-clean': clean('palms'),
  'plyo-kettlebell-pushups': { tool: 'kettlebell', hold: 'shared', seconds: 3.4, yaw: 36, sample: (_, phase) => plyo(phase) },
  'two-arm-kettlebell-clean': clean('double'),
  'two-arm-kettlebell-jerk': overhead('jerk', true),
}
