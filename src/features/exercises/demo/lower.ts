import { bench, hinge, rack, seated, squat } from './foundations'
import { core } from './lowerCore'
import { bells } from './lowerKettlebell'
import { dumbbells, ease, pulse, stance, stride } from './lowerMotion'
import { add, cycle, local, mirror, mix, pair, pose, rad, shoulder, type Library, type Motion, type Pose, type Vec } from './motion'

function squatWith(load: 'back' | 'front' | 'side', box = false, width = 19, bottom = 46): Motion {
  const front = load === 'front', side = load === 'side'
  const travel = front ? 21 : 27
  return {
    tool: side ? 'dumbbell' : 'barbell', yaw: width !== 19 ? 26 : 55, seconds: 4,
    bench: box ? { seat: [0, 40, -travel - 11], incline: 0 } : undefined,
    sample(t) {
      const p = stance(width, width > 25 ? 34 : width < 12 ? 6 : 16)
      p.hip = [0, mix(p.hip[1], box ? 51 : bottom, t), -travel * t]
      p.tilt = 3 + t * (front ? 16 : 30)
      if (side) return dumbbells(p, 16)
      if (!front) return rack(p)
      p.hands = pair(s => local(p, -s * 7, 54, 12))
      p.elbows = mirror(.15, .18, 1)
      return p
    },
  }
}

function stepUp(side: boolean): Motion {
  return {
    tool: side ? 'dumbbell' : 'barbell', block: { center: [0, 16, 50], size: [62, 32, 42] },
    yaw: -60, seconds: 4.8,
    sample(t) {
      const plant = ease(t, .08, .42), drive = ease(t, .38, .94)
      const follow = ease(t, .67, 1), bend = pulse(t, .06, .4, .45, .95)
      const p = pose({
        hip: [-7 * bend, 93 - 8 * bend + 32 * drive, 14 * plant + 29 * drive],
        tilt: 18 * bend,
        ankles: [
          [12, 9 + 32 * ease(t, .44, .83) + 8 * Math.sin(Math.PI * follow), 43 * follow],
          [-12, 9 + 32 * ease(t, 0, .23) + 8 * Math.sin(Math.PI * plant), 43 * plant],
        ],
        feet: [28 * pulse(t, .47, .7, .7, .94), 0],
      })
      return side ? dumbbells(p) : rack(p)
    },
  }
}

function splitSquat(load: 'barbell' | 'dumbbell' | 'smith'): Motion {
  const smith = load === 'smith'
  return {
    tool: smith ? 'barbell' : load, machine: smith ? 'smith' : undefined, yaw: 64, seconds: 4,
    bench: { seat: [-11, 39, -72], incline: 0 },
    sample(t) {
      const p = pose({
        hip: [3, 89 - 40 * t, -12 - (smith ? 6 : 10) * t], tilt: 6 + (smith ? 6 : 13) * t,
        ankles: [[11, 9, 13], [-11, 54, -60]], feet: [0, 116],
        knees: [[.15, 0, 1], [-.08, -1, .5]],
      })
      return load === 'dumbbell' ? dumbbells(p) : rack(p)
    },
  }
}

// The camera follows the side step. Each half cycle mirrors the stance,
// including the foot which slides the plate across the floor.
function movePlate(phase: number) {
  const dir = phase % 1 < .5 ? 1 : -1, t = (2 * phase) % 1
  const depth = cycle(Math.min(1, t / .58))
  const close = ease(t, .58, .75), slide = ease(t, .75, .95)
  const shift = close - slide
  const p = squat(depth)
  p.hip[1] -= 2 * (1 - depth)
  p.hip[0] = dir * 6 * shift
  p.plateX = dir * (-29 + 19 * close + 39 * slide)
  const width = 29 - 19 * shift
  p.ankles = pair<Vec>(s => s === dir
    ? [s * width, 9 + 4 * slide + 6 * Math.sin(Math.PI * slide), 0]
    : [s * width, 13 - 4 * slide + 6 * Math.sin(Math.PI * slide), -15 * Math.sin(Math.PI * slide)])
  return rack(p)
}

function deadlift(kind: 'cable' | 'trap' | 'lever' | 'side'): Motion {
  const cable = kind === 'cable', side = kind === 'side'
  return {
    tool: side ? 'barbell' : kind === 'lever' ? 'machine' : kind,
    machine: kind === 'lever' ? 'lever' : undefined, hold: side ? 'left' : undefined,
    anchors: cable ? mirror(91, 5, 1) : undefined, yaw: side ? 36 : 59,
    sample(t) {
      const p = hinge(1 - t)
      p.hip[1] -= 1 + (cable ? 4 : 1) * (1 - t)
      const spread = kind === 'trap' ? 16 : 13
      return dumbbells(p, spread)
    },
  }
}

function press(width: number, calf = false, horizontal = false): Motion {
  const angle = horizontal ? 0 : 42
  return {
    tool: 'machine', machine: 'legPress', bench: { seat: [0, 23, 0], incline: 90 - angle }, yaw: 54,
    sample(t) {
      const p = seated(90 - angle, 33)
      const reach = calf ? 84 : mix(84, 59, t)
      const pitch = -90 - angle + (calf ? mix(-14, 30, t) : 0)
      p.ankles = mirror(width, 33 + reach * Math.sin(angle * rad), reach * Math.cos(angle * rad))
      p.knees = mirror(.12, 1, 0)
      p.feet = [pitch, pitch]
      p.hands = mirror(22, 29, 2)
      p.grip = [90, 90]
      return p
    },
  }
}

function hack(width: number, lying = false): Motion {
  const tilt = lying ? -80 : -35
  const up = Math.cos(tilt * rad), forward = Math.sin(tilt * rad)
  return {
    tool: 'machine', machine: 'hack', yaw: 57, seconds: 4,
    sample(t) {
      const travel = mix(80, 52, lying ? 1 - t : t)
      const p = pose({
        hip: [0, 29 + travel * up + 22 * forward, travel * forward - 22 * up], tilt,
        ankles: mirror(width, 29, 0), knees: mirror(.18, -forward, up), feet: [tilt, tilt],
      })
      p.hands = pair(s => local(p, s * 26, 48, 16))
      p.elbows = mirror(.7, -1, .1)
      return p
    },
  }
}

function seatedCalf(tool: 'barbell' | 'machine' | 'dumbbell'): Motion {
  const single = tool === 'dumbbell'
  return {
    tool, machine: tool === 'machine' ? 'calf' : undefined, hold: single ? 'left' : undefined, yaw: 63,
    bench: { seat: [0, 46, 0], incline: 0 }, block: { center: [0, 3, 62], size: [50, 6, 16] },
    sample(t) {
      const p = seated(90, 57)
      const pitch = mix(-15, 36, t)
      p.ankles = mirror(14, 15 + Math.sin(pitch * rad) * 15, 44 + 6 * t)
      p.feet = [pitch, pitch]
      p.hands = mirror(18, 65 + 12 * t, 37)
      if (single) {
        p.ankles[1] = [-18, 9, 32]
        p.feet[1] = 0
        p.hands = [[14, 71 + 12 * t, 37], [-19, 62, 23]]
        p.grip[0] = 90
      }
      return p
    },
  }
}

function calf(kind: 'barbell' | 'rock' | 'machine' | 'dumbbell' | 'roll'): Motion {
  const rock = kind === 'rock', roll = kind === 'roll', machine = kind === 'machine'
  const step = roll ? 10 : rock ? 0 : 6
  return {
    tool: rock ? 'barbell' : roll ? 'dumbbell' : kind, machine: machine ? 'calf' : undefined,
    hold: roll ? 'left' : undefined, yaw: machine ? 55 : 118, seconds: rock ? 5.2 : 3.3,
    block: step === 6 ? { center: [0, 3, 19], size: [59, 6, 18] } : undefined,
    sample(t, phase) {
      const pitch = rock ? Math.sin(2 * Math.PI * phase) * (phase < .5 ? 38 : 19) : mix(-16, 38, t)
      const y = 9 + step + (rock && pitch < 0 ? 0 : 15 * Math.sin(pitch * rad))
      const z = 8 * Math.sin(pitch * rad)
      const p = pose({ hip: [0, y + 83, z], ankles: mirror(14, y, z), feet: [pitch, pitch] })
      if (roll) {
        p.ankles[1] = [-12, y + 15, -24]
        p.feet[1] = 32
        p.hip[0] = 6
        p.weight = [14, 8.2, 17 - t * 3]
        p.hands = mirror(21, 128, 56)
        return p
      }
      if (machine) {
        p.hands = pair(s => local(p, s * 27, 49, 18))
        p.elbows = mirror(.46, -1, .2)
        return p
      }
      return kind === 'dumbbell' ? dumbbells(p) : rack(p)
    },
  }
}

function kneeMachine(kind: 'extension' | 'curl' | 'prone' | 'standing'): Motion {
  const prone = kind === 'prone', standing = kind === 'standing', extend = kind === 'extension'
  const pivot = prone ? mirror(10, 54, -44) : standing ? mirror(10, 49, -6) : mirror(10, 65, 44)
  return {
    tool: 'machine', machine: extend ? 'legExtension' : 'legCurl', anchors: pivot,
    hold: extend ? 'left' : standing ? 'right' : undefined, yaw: standing ? -67 : 64,
    bench: prone ? { seat: [0, 44, 0], incline: 0, pad: 'prone' } : standing ? undefined : bench(80, 65),
    sample(t) {
      const p = seated(80, 65)
      const angle = prone ? 93 + 107 * t : standing ? 4 + 106 * t : extend ? 6 - 89 * t : -83 + 101 * t
      const [, y, z] = pivot[0]
      p.ankles = mirror(10, y - 41 * Math.cos(angle * rad), z - 41 * Math.sin(angle * rad))
      p.feet = [angle, angle]
      p.hands = mirror(23, 59, 10)
      p.grip = [90, 90]
      p.knees = mirror(.04, .85, .55)
      if (prone) {
        p.hip = [0, 54, 0]
        p.tilt = 90
        p.hands = mirror(26, 36, 79)
        p.elbows = mirror(.3, -1, -.4)
        p.knees = mirror(.04, -1, -.5)
      } else if (standing) {
        p.hip = [0, 92, -6]
        p.tilt = 35
        p.hands = mirror(22, 98, 62)
        p.ankles[0] = [12, 9, 0]
        p.feet[0] = 0
        p.knees = mirror(.04, -.55, 1)
      } else if (extend) {
        p.ankles[1] = [-13, 25, 34]
        p.feet[1] = 9
      }
      return p
    },
  }
}

function thigh(open: boolean): Motion {
  return {
    tool: 'machine', machine: 'thigh', bench: { seat: [0, 49, 0], incline: 80 }, yaw: 21,
    sample(t) {
      const p = seated(80, 59)
      const angle = 3 + 45 * (open ? t : 1 - t)
      const x = Math.sin(angle * rad), z = Math.cos(angle * rad)
      p.ankles = mirror(8.5 + 44 * x, 18, 44 * z)
      p.knees = mirror(x, .8, z)
      p.toes = [angle, -angle]
      p.hands = mirror(24, 54, -5)
      p.grip = [90, 90]
      return p
    },
  }
}

function stiff(t: number, load: 'back' | 'bar' | 'side'): Pose {
  const p = hinge(t, true)
  p.hip[1] = 93 - 6 * t
  p.hip[2] = -28 * t
  p.tilt = t * (load === 'back' ? 87 : 84)
  if (load === 'back') return rack(p)
  const [, y, z] = shoulder(p, 1)
  const bar = load === 'bar', target = bar ? 14 + 4 * Math.sin(Math.PI * t) - 5 * t : 4 + 9 * t
  p.hands = mirror(bar ? 25 : 30, y - Math.sqrt(64.8 ** 2 - (bar ? 6.4 : 11.4) ** 2 - (z - target) ** 2), target)
  if (!bar) p.grip = [66, -66]
  return p
}

export const lower: Library = {
  ...core,
  ...bells,
  'balance-board': {
    tool: 'board', yaw: 26, seconds: 5,
    sample(_, phase) {
      const t = 2 * Math.PI * phase, wobble = 3.5 * Math.sin(t) + 1.3 * Math.sin(3 * t)
      return pose({
        lean: wobble, hip: [-wobble * .4, 99 + Math.cos(2 * t), -3], tilt: 6,
        ankles: pair(s => [s * 21, 19 + s * 21 * Math.sin(wobble * rad), 0]),
        hands: pair(s => [s * 70, 124 - s * wobble * 4, 12 + s * Math.cos(t) * 8]),
      })
    },
  },
  'barbell-full-squat': squatWith('back', false, 19, 31),
  'barbell-hack-squat': {
    tool: 'barbell', yaw: 119,
    sample(t) {
      const p = squat(t)
      p.tilt = 18 * t
      const [, y, z] = shoulder(p, 1)
      p.hands = mirror(25, y - Math.sqrt(64.7 ** 2 - 6.4 ** 2 - (z + 15 + 20 * t) ** 2), -15 - 20 * t)
      return p
    },
  },
  'barbell-seated-calf-raise': seatedCalf('barbell'),
  'barbell-side-split-squat': {
    tool: 'barbell', yaw: 24, seconds: 4,
    sample(t) {
      const p = stance(45, 12)
      p.hip = [23 * t, mix(p.hip[1], 52, t), -19 * t]
      p.toes = [38, -6]
      p.knees[0] = [.8, 0, 1]
      p.tilt = 23 * t
      return rack(p)
    },
  },
  'barbell-squat-to-a-bench': squatWith('back', true),
  'barbell-step-ups': stepUp(false),
  'barbell-walking-lunge': {
    tool: 'barbell', yaw: 63, seconds: 6,
    sample(_, phase) {
      const lead = phase < .5 ? 1 : -1
      const p = stride(cycle(2 * phase), lead, 'walking')
      const step = (phase * 2) % 1
      const moving = step < .5 ? lead : -lead
      p.ankles[moving === 1 ? 0 : 1][1] += 12 * Math.sin(Math.PI * ease(step, step < .5 ? 0 : .73, step < .5 ? .27 : 1))
      return rack(p)
    },
  },
  'cable-deadlifts': deadlift('cable'),
  'calf-press': press(15, true, true),
  'calf-press-on-the-leg-press-machine': press(16, true),
  'calf-raise-on-a-dumbbell': calf('roll'),
  'chair-squat': {
    tool: 'barbell', machine: 'smith', yaw: 62,
    sample: t => rack(pose({ hip: [0, 85 - 36 * t, -36], ankles: mirror(16, 9, 0), toes: [14, -14] })),
  },
  'dumbbell-lunges': { tool: 'dumbbell', yaw: -54, seconds: 4, sample: t => dumbbells(stride(t, -1, 'forward')) },
  'dumbbell-rear-lunge': {
    tool: 'dumbbell', yaw: 54, seconds: 6,
    sample: (_, phase) => dumbbells(stride(cycle(2 * phase), phase < .5 ? 1 : -1, 'reverse')),
  },
  'dumbbell-seated-one-leg-calf-raise': seatedCalf('dumbbell'),
  'dumbbell-squat': squatWith('side'),
  'dumbbell-squat-to-a-bench': squatWith('side', true),
  'dumbbell-step-ups': stepUp(true),
  'elevated-back-lunge': {
    tool: 'barbell', yaw: 54, seconds: 7, block: { center: [0, 5, 6], size: [60, 10, 40] },
    sample: (_, phase) => rack(stride(cycle(2 * phase), phase < .5 ? 1 : -1, 'reverse', 10)),
  },
  'front-barbell-squat': squatWith('front'),
  'front-barbell-squat-to-a-bench': squatWith('front', true),
  'hack-squat': hack(18),
  'iron-cross': {
    tool: 'dumbbell', vertical: true, yaw: 30,
    sample(t) {
      const p = squat(1 - t), angle = (95 * t - 5) * rad
      p.hands = pair(s => add(shoulder(p, s), [s * 64 * Math.sin(angle), 0, 64 * Math.cos(angle)]))
      p.elbows = mirror(.28, -.9, -.35)
      return p
    },
  },
  'leg-press': press(17),
  'leverage-deadlift': deadlift('lever'),
  'lying-leg-curls': kneeMachine('prone'),
  'lying-machine-squat': hack(17, true),
  'narrow-stance-hack-squats': hack(8),
  'narrow-stance-leg-press': press(8),
  'narrow-stance-squats': squatWith('back', false, 9),
  'one-arm-side-deadlift': deadlift('side'),
  'one-leg-barbell-squat': splitSquat('barbell'),
  'one-legged-cable-kickback': {
    tool: 'cable', attachment: 'ankle', hold: 'left', anchors: mirror(11, 8, 80), yaw: 116,
    sample(t) {
      const a = (6 + 45 * t) * rad
      return pose({
        hip: [0, 89, -3], tilt: 25, hands: mirror(20, 117, 80),
        ankles: [[11, 89 - 78 * Math.cos(a), -3 - 78 * Math.sin(a)], [-11, 9, 0]], feet: [14 + 39 * t, 0],
      })
    },
  },
  'plie-dumbbell-squat': {
    tool: 'dumbbell', hold: 'shared', vertical: true, yaw: 34, seconds: 4,
    sample(t) {
      const p = stance(39, 43)
      p.tilt = 12 * t
      p.hip = [0, mix(p.hip[1], 51, t), -13 * t]
      const [, y, z] = shoulder(p, 1)
      p.hands = mirror(5, y - 61, z + 12)
      return p
    },
  },
  'pull-through': {
    tool: 'cable', anchors: mirror(0, 5, -120), attachment: 'rope', yaw: 112,
    sample(t) {
      const p = hinge(1 - t, true)
      p.hip[1] -= 3
      p.ankles = mirror(25, 9, 0)
      p.knees = mirror(.36, 0, 1)
      const [, y, z] = shoulder(p, 1), dz = mix(-46, 12, t)
      p.hands = mirror(6, y - Math.sqrt(62 ** 2 - dz ** 2), z + dz)
      return p
    },
  },
  'rocking-standing-calf-raise': calf('rock'),
  'seated-calf-raise': seatedCalf('machine'),
  'seated-leg-curl': kneeMachine('curl'),
  'single-leg-leg-extension': kneeMachine('extension'),
  'smith-single-leg-split-squat': splitSquat('smith'),
  'speed-squats': { tool: 'barbell', yaw: 52, seconds: 1.65, sample: (_, t) => rack(squat(pulse(t, 0, .57, .59, .98))) },
  'split-squat-with-dumbbells': splitSquat('dumbbell'),
  'squat-with-plate-movers': { tool: 'barbell', seconds: 8, yaw: 20, sample: (_, t) => movePlate(t) },
  'standing-barbell-calf-raise': calf('barbell'),
  'standing-calf-raises': calf('machine'),
  'standing-dumbbell-calf-raise': calf('dumbbell'),
  'standing-leg-curl': kneeMachine('standing'),
  'stiff-leg-barbell-good-morning': { tool: 'barbell', yaw: 61, sample: t => stiff(t, 'back') },
  'stiff-legged-barbell-deadlift': { tool: 'barbell', yaw: 61, sample: t => stiff(t, 'bar') },
  'stiff-legged-dumbbell-deadlift': { tool: 'dumbbell', yaw: 118, sample: t => stiff(t, 'side') },
  'thigh-abductor': thigh(true),
  'thigh-adductor': thigh(false),
  'trap-bar-deadlift': deadlift('trap'),
  'wide-stance-barbell-squat': squatWith('back', false, 33),
}
