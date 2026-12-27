import { bench, rack, seated } from './foundations'
import { ease, hangingGrip, pulse, stance } from './lowerMotion'
import { add, cycle, local, mirror, mix, pair, pose, rad, shoulder, type Library, type Motion } from './motion'

function kneel(angle: number, floor = 0) {
  // Keep the knee on the support. The lower leg stays almost horizontal.
  return pose({
    hip: [0, floor + 8 + 44 * Math.cos(angle * rad), 44 * Math.sin(angle * rad)],
    ankles: mirror(10, floor + 11, -41), knees: mirror(.03, -1, 1), feet: [145, 145],
  })
}

function rollout(support: 'toes' | 'knees' | 'bench'): Motion {
  const raised = support === 'bench'
  return {
    tool: 'barbell', seconds: 4.8, yaw: 68,
    bench: raised ? { seat: [0, 38, -22], incline: 0 } : undefined,
    sample(t) {
      if (support === 'toes') {
        const a = (30 + 39 * t) * rad
        const p = pose({
          hip: [0, 18 + 84 * Math.sin(a), -73 + 84 * Math.cos(a)],
          ankles: mirror(11, 18, -73), knees: mirror(.01, -1, 1), feet: [68, 68],
        })
        // The arms stay vertical while the hips fold into a pike.
        p.tilt = Math.acos((86 - p.hip[1]) / 51) / rad
        p.hands = mirror(22, 21.5, shoulder(p, 1)[2])
        return p
      }
      const p = kneel(-8 + 81 * t, raised ? 38 : 0)
      p.tilt = raised ? 96 + 14 * t : 58 + 21 * t
      const [, y, z] = shoulder(p, 1)
      p.hands = mirror(21, 21.5, z + Math.sqrt(64.8 ** 2 - (y - 21.5) ** 2))
      return p
    },
  }
}

function crunch(style: 'kneel' | 'overhead' | 'twist' | 'seated' | 'standing'): Motion {
  const sit = style === 'seated', stand = style === 'standing', twist = style === 'twist'
  return {
    tool: 'cable', attachment: 'rope', anchors: mirror(0, 210, sit || stand ? -61 : 70),
    bench: sit ? bench() : undefined, seconds: twist ? 10 : 3.8, yaw: twist ? 32 : 67,
    sample(rep, phase) {
      const t = twist ? cycle(3 * phase) : rep
      const p = sit ? seated(90) : stand ? stance(15) : kneel(-24)
      p.tilt = sit || stand ? mix(-4, 57, t) : mix(style === 'overhead' ? 1 : 17, 79, t)
      if (twist) p.twist = ease(t, .4, 1) * (phase < 1 / 3 ? 0 : phase < 2 / 3 ? 40 : -40)
      const reach = style === 'overhead' ? 26 * (1 - t) : 0
      p.hands = pair(s => local(p, s * 14, (sit || stand ? 51 : 64) + reach, 10))
      p.grip = [90, 90]
      p.elbows = mirror(.44, -1, .72)
      return p
    },
  }
}

function pallof(rotate: boolean): Motion {
  return {
    tool: 'cable', anchors: mirror(-120, 139, 20), hold: 'shared', yaw: rotate ? -26 : 40, seconds: rotate ? 5 : 4,
    sample(t) {
      const press = ease(t, 0, rotate ? .42 : .7)
      const p = stance(15)
      p.hip[1] -= 3
      p.twist = rotate ? 83 * ease(t, .42, 1) : 0
      p.hands = pair(s => local(p, s * 4, 46, 17 + 46 * press))
      p.elbows = mirror(.53, -.64, -.55)
      return p
    },
  }
}

function diagonal(lift: boolean): Motion {
  return {
    tool: 'cable', anchors: mirror(-106, lift ? 4 : 203, 32), hold: 'shared', yaw: 25, seconds: 4,
    sample(t) {
      const low = lift ? 1 - t : t
      const p = stance(22, 18)
      p.hip = [11 * t - 5, 91 - 25 * low, -14 * low]
      p.tilt = 17 * low
      p.twist = -56 + 113 * t
      p.pelvis = -18 + 36 * t
      p.feet[1] = 26 * t
      p.ankles[1][1] += 7 * t
      const angle = (53 - 88 * low) * rad
      p.hands = pair(s => local(p, s * 5, 51 + 62.8 * Math.sin(angle), 62.8 * Math.cos(angle)))
      p.elbows = mirror(.51, -1, -.16)
      return p
    },
  }
}

// Compute Z from the fixed pivot and radius. The loaded end travels on a
// sphere, even as a jammer drops into the initial squat.
function landmine(style: 'arc' | 'single' | 'double'): Motion {
  const arc = style === 'arc', single = style === 'single'
  const base = arc ? 154 : 126
  return {
    tool: 'landmine', anchors: mirror(single ? 18 : 0, 3, base), yaw: arc ? 27 : 63,
    hold: single ? 'left' : 'shared', seconds: arc ? 5 : 3.1,
    sample(_, t) {
      const p = stance(25, 19)
      const swing = arc ? Math.sin(2 * Math.PI * t) : 0
      const dip = arc ? 0 : pulse(t, 0, .25, .26, .45)
      const drive = arc ? 0 : pulse(t, .32, .54, .64, .98)
      p.hip[1] -= dip * (single ? 12 : 22)
      p.hip[2] = -17 * dip
      p.tilt = 10 * dip + 5 * drive
      p.twist = 61 * swing
      p.pelvis = 20 * swing
      const x = 43 * swing
      const y = arc ? 144 - 40 * swing ** 2 : 154 - (single ? 12 : 22) * dip + 12 * drive
      const z = base - Math.sqrt(175 ** 2 - (y - 3) ** 2 - x ** 2)
      p.hands = single ? [[18, y, z], hangingGrip(p, -1)] : pair(s => [x + s * (arc ? 4 : 15), y, z])
      p.elbows = mirror(.46, -1, -.44)
      return p
    },
  }
}

function sled(row: boolean): Motion {
  return {
    tool: 'sled', anchors: mirror(0, 5, 195), yaw: 62, seconds: row ? 4.3 : 2.1,
    sample(_, t) {
      const pull = row ? pulse(t, 0, .28, .49, 1) : 0
      const walk = (row ? ease(t, .38, 1) : t) * 2 * Math.PI
      const p = pose({
        hip: [2 * Math.cos(walk), (row ? 78 : 87) - 2 * Math.cos(2 * walk), 0],
        tilt: row ? 13 - 15 * pull : -6,
        ankles: pair(s => [s * 13, 9 + Math.max(0, s * Math.sin(walk)) * 10, s * 21 * Math.cos(walk)]),
        feet: pair(s => Math.max(0, s * Math.sin(walk)) * 23),
        hands: mirror(23, 101 + pull * 12, 69 - pull * 48), grip: [90, 90],
      })
      if (!row) p.hands = pair(s => add(shoulder(p, s), [s * 3, 64.5, 4]))
      return p
    },
  }
}

export const core: Library = {
  'ab-crunch-machine': {
    tool: 'machine', machine: 'crunch', bench: { seat: [0, 50, 0], incline: 0, pad: 'seat' }, yaw: 54, seconds: 4,
    sample(t) {
      const p = seated(83 + 45 * t, 61)
      p.ankles = mirror(12, 20 + 28 * t, 48 + 20 * t)
      p.knees = mirror(.07, 1, .7)
      p.feet = [-38 * t, -38 * t]
      p.hands = pair(s => local(p, s * 18, 68, 19))
      p.elbows = mirror(.2, -.78, 1)
      return p
    },
  },
  'barbell-ab-rollout': rollout('toes'),
  'barbell-ab-rollout-on-knees': rollout('knees'),
  'barbell-rollout-from-bench': rollout('bench'),
  'battling-ropes': {
    tool: 'ropes', anchors: mirror(0, 5, 220), yaw: 43, seconds: 1.3,
    sample(_, phase) {
      const t = phase * 2 * Math.PI
      const p = pose({
        hip: [0, 78 + 1.6 * Math.cos(t * 2), -14], tilt: 20, ankles: mirror(23, 9, 0),
        twist: 4 * Math.cos(t), knees: mirror(.28, 0, 1), grip: [90, 90],
      })
      p.hands = pair(s => {
        const lift = s * Math.sin(t)
        return [s * 31, 107 + 31 * lift, 39 + 15 * lift]
      })
      return p
    },
  },
  'cable-crunch': crunch('kneel'),
  'cable-judo-flip': {
    tool: 'cable', anchors: mirror(-101, 6, -26), attachment: 'rope', yaw: 27, seconds: 4.4,
    sample(t) {
      const turn = ease(t, 0, .64), bend = ease(t, .55, 1)
      const p = stance(29, 25)
      p.hip[0] = 21 * turn - 10
      p.hip[1] -= 8 + 7 * bend
      p.twist = -45 + 97 * turn
      p.pelvis = p.twist * .27
      p.tilt = 10 + 41 * bend
      p.hands = pair(s => local(p, s * 6 - 17, 14 + 47 * turn - 15 * bend, 37 - 23 * turn + 15 * bend))
      p.elbows = mirror(.5, -1, .38)
      return p
    },
  },
  'cable-reverse-crunch': {
    tool: 'cable', anchors: mirror(0, 52, 137), attachment: 'ankle', hold: 'shared', yaw: 69,
    sample(t) {
      const p = pose({
        hip: [0, 12 + 16 * t, -7 * t], tilt: -90 - 18 * t,
        ankles: mirror(9, 56 + 28 * t, 41 - 34 * t), knees: mirror(.04, 1, -1), feet: [-84, -84],
      })
      p.hands = pair(s => local(p, s * 10, 72, -3))
      p.elbows = mirror(1, .28, .15)
      return p
    },
  },
  'cable-russian-twists': {
    tool: 'cable', anchors: mirror(-126, 123, -50), hold: 'shared', ball: [0, 25, -42], yaw: 20, seconds: 4,
    sample(t) {
      const p = pose({ hip: [0, 61, 0], tilt: -90, ankles: mirror(21, 9, 46), twist: 78 * t })
      p.hands = pair(s => local(p, s * 4, 51, 63))
      p.elbows = mirror(.6, 0, .5)
      return p
    },
  },
  'cable-seated-crunch': crunch('seated'),
  'kneeling-cable-crunch-with-alternating-oblique-twists': crunch('twist'),
  'landmine-180s': landmine('arc'),
  'landmine-linear-jammer': landmine('double'),
  'one-arm-high-pulley-cable-side-bends': {
    tool: 'cable', anchors: mirror(60, 212, 0), hold: 'left', yaw: 26,
    sample(t) {
      const p = stance(15)
      p.lean = -5 + 34 * t
      p.hands = [local(p, 26, 53, 15), local(p, -16, 10, 5)]
      p.elbows = mirror(.45, -1, 0)
      return p
    },
  },
  'otis-up': {
    tool: 'plate', hold: 'shared', yaw: 61, seconds: 4.3,
    sample(t) {
      const p = pose({ hip: [0, 12, 0], tilt: -85 + 84 * t, ankles: mirror(13, 9, 61), knees: mirror(.08, 1, 0) })
      const [, y, z] = shoulder(p, 1)
      p.hands = mirror(14, y + 18 + 45 * t, z + 6)
      p.elbows = mirror(.7, -.5, .58)
      return p
    },
  },
  'pallof-press': pallof(false),
  'pallof-press-with-rotation': pallof(true),
  'plate-twist': {
    tool: 'plate', hold: 'shared', yaw: 25, seconds: 5,
    sample(_, phase) {
      const s = Math.sin(2 * Math.PI * phase)
      const p = pose({
        hip: [0, 12, 0], tilt: -29, twist: 74 * s, ankles: [[-3, 25, 76], [3, 17, 76]],
        feet: [-81, -81], knees: mirror(.16, 1, 0),
      })
      p.hands = pair(side => local(p, side * 14, 25 - 15 * s ** 2, 40))
      p.elbows = mirror(.58, -.15, -.56)
      return p
    },
  },
  'rope-crunch': crunch('overhead'),
  'seated-barbell-twist': {
    tool: 'barbell', bench: bench(), yaw: 15, seconds: 5,
    sample: (_, phase) => rack({ ...seated(90), twist: 43 * Math.sin(phase * 2 * Math.PI) }),
  },
  'single-arm-linear-jammer': landmine('single'),
  'sled-overhead-backward-walk': sled(false),
  'sled-row': sled(true),
  'spell-caster': {
    tool: 'dumbbell', yaw: 33, seconds: 3.4,
    sample(_, phase) {
      const swing = Math.sin(phase * 2 * Math.PI)
      const p = stance(25, 19)
      p.twist = 63 * swing
      p.pelvis = 16 * swing
      const angle = (28 + 20 * swing ** 2) * rad
      p.hands = pair(s => local(p, s * 21, 51 - 64 * Math.cos(angle), 64 * Math.sin(angle)))
      p.grip = [-p.twist, -p.twist]
      return p
    },
  },
  'standing-cable-lift': diagonal(true),
  'standing-cable-wood-chop': diagonal(false),
  'standing-rope-crunch': crunch('standing'),
}
