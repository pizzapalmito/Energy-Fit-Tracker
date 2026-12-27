import { add, cycle, local, mirror, mix, pair, pose, rad, shoulder, type Library, type Motion, type Pose, type Tool, type Vec } from './motion'

export function seated(incline = 80, height = 55): Pose {
  return pose({ hip: [0,height,0], tilt: incline - 90, ankles: mirror(19,9,51) })
}

export function bench(incline = 0, height = 55): Motion['bench'] {
  return { seat: [0,height-12,0], incline }
}

// The bar arcs from above the shoulder to the sternum. At the bottom
// the wrist stays over the elbow. Flyes follow a longer circular path.
export function chest(tool: Tool, incline = 0, width = 38, fly = false, grip = 0): Motion {
  const cable = tool === 'cable', free = tool === 'dumbbell' || cable
  const height = incline < 0 ? 69 : 55
  return { tool, bench: bench(incline,height), yaw: incline ? 45 : 35,
    anchors: cable ? mirror(105,6,-43) : undefined,
    sample(t) {
      const p = seated(incline,height)
      if (incline < 0) p.ankles = mirror(14,46,65)
      const a = (9 + t * 78) * rad
      p.hands = pair<Vec>(s => add(shoulder(p,s), [
        s * (fly ? 62 * Math.sin(a) - 18 : (free ? mix(grip ? 13 : 18,width,t) : width)-18.6),
        fly ? 62 * Math.cos(a) : mix(Math.sqrt(4150 - (free ? 0 : (width-18.6)**2)),19 + incline * .32,t),
        (12 + incline * .17) * t,
      ]))
      p.elbows = mirror(fly ? .35 : .78,-.52,fly ? .8 : .52)
      p.grip = [grip,-grip]
      return p
    },
  }
}

export function overhead(tool: Tool, standing = false, grip = 0): Motion {
  const cable = tool === 'cable', fixed = tool === 'barbell'
  return { tool, bench: standing ? undefined : bench(82), yaw: 32,
    anchors: cable ? mirror(65,4,-18) : undefined,
    sample(t) {
      const p = standing ? pose({ tilt: -4 }) : seated(82)
      p.hands = pair<Vec>(s => add(shoulder(p,s), [
        s * ((fixed ? 34 : mix(grip ? 12 : 19,39,t)) - 18.6),
        mix(fixed ? 62 : 64, fixed ? 6 : 10,t), mix(0, fixed ? 19 : 7,t),
      ]))
      p.elbows = mirror(grip ? .27 : 1,-.65,-.32)
      p.grip = [grip,-grip]
      return p
    },
  }
}

function curl(tool: Tool, grip: number): Motion {
  return { tool, yaw: 43, sample(t) {
    const a = (20 + 122*t) * rad, x = tool === 'barbell' ? 22 : 27
    return pose({hands: mirror(x,114.5-33*Math.cos(a),4+33*Math.sin(a)), grip:[grip,-grip], roll:grip===90?[a/rad,-a/rad]:[0,0], elbows:mirror(.09,-1,-.3)})
  } }
}

export function shrug(tool: Tool): Motion {
  return { tool, yaw: 151, sample(t) {
    const bar = tool === 'barbell'
    return pose({ shrug:t*7, hands:mirror(bar?26:32,(bar?82:81.8)+t*7,bar?14:2), grip:bar?[0,0]:[90,-90] })
  } }
}

export function raise(front: boolean): Motion {
  return { tool:'dumbbell', yaw:front ? 54 : 16, seconds:front ? 6 : 3.6, sample(t,phase) {
    const p = pose()
    p.hands = pair<Vec>((s,i) => {
      const amount = front ? cycle(Math.min(1,Math.max(0,phase*2-i))) : t
      const angle = (12 + 82 * amount)*rad
      return add(shoulder(p,s), [s * (front ? 4 : 62*Math.sin(angle)), -62*Math.cos(angle), front ? 62*Math.sin(angle)+2 : 10])
    })
    p.grip = front ? [0,0] : [90,-90]
    p.elbows = front ? mirror(.1,-.2,-1) : mirror(.2,.35,-1)
    return p
  } }
}

export function rack(p: Pose) {
  p.hands = pair<Vec>(s => local(p,s*38,53,-11))
  p.elbows = mirror(.28,-1,-.44)
  return p
}

export function squat(t: number): Pose {
  return pose({ hip:[0,93-46*t,-26*t], tilt:4+31*t, ankles:mirror(21,9,0), toes:[18,-18], knees:mirror(.35,0,1) })
}

export function hinge(t: number, stiff = false): Pose {
  // Keep the bar close to the shins and let the hips travel backwards.
  const p = pose({ hip:[0,94-t*(stiff?12:33),-t*(stiff?30:25)], tilt:(stiff?73:59)*t })
  const [,y,z] = shoulder(p,1)
  const barZ = 14 + 5 * Math.sin(Math.PI*t) - 6*t
  p.hands = mirror(25,y-Math.sqrt(64.97**2-6.4**2-(z-barZ)**2),barZ)
  return p
}

export function lunge(t: number, s: 1|-1 = 1): Pose {
  const step = Math.min(1,t*2.35)
  const bend = Math.max(0,(t-.4)/.6)
  const p = pose({hip:[0,93-14*step-27*bend,38*step+6*bend],tilt:5+5*bend})
  p.ankles = pair<Vec>(side => side === s ? [12*side,9+8*Math.sin(step*Math.PI),88*step] : [12*side,9+11*bend,9*bend])
  p.feet = pair(side => side === s ? -9*Math.sin(step*Math.PI) : 66*bend)
  return p
}

export function bentRow(tool: Tool, high = false, neutral = false): Motion {
  const width = tool === 'barbell' ? 26 : 29
  return { tool, yaw:126, sample(t) {
    const bell = tool === 'kettlebell'
    const p = pose({hip:[0,bell?81:85,-20], tilt:bell?81:high?78:67})
    const [,y,z] = shoulder(p,1)
    p.hands = mirror(high?37:width,y-mix(high?61:63.7,high?19:30,t),z-(high?8:24)*t)
    p.elbows = high ? mirror(1,.65,-.3) : mirror(.12,.45,-1)
    p.grip = neutral ? [90,-90] : [0,0]
    return p
  } }
}

export function pulldown(width = 45): Motion {
  return { tool:'cable', attachment:'bar', anchors:mirror(0,202,17), yaw:148, bench:{...bench()!,pad:'seat'},
    sample(t) {
      const p = seated(84-7*t)
      p.hands = mirror(width,mix(161,104,t),16-5*t)
      p.elbows = mirror(.7,-1,-.66)
      return p
    },
  }
}

export const foundations: Library = {
  'barbell-bench-press-medium-grip': chest('barbell'),
  'barbell-curl': curl('barbell',180),
  'barbell-deadlift': { tool:'barbell', yaw:63, sample:t => hinge(1-t) },
  'barbell-incline-bench-press-medium-grip': chest('barbell',32),
  'barbell-lunge': { tool:'barbell', yaw:62, seconds:4.5, sample:t => rack(lunge(t)) },
  'barbell-shoulder-press': overhead('barbell'),
  'barbell-shrug': shrug('barbell'),
  'barbell-squat': { tool:'barbell', yaw:51, seconds:4, sample:t => rack(squat(t)) },
  'bent-over-barbell-row': bentRow('barbell'),
  'dumbbell-bench-press': chest('dumbbell',0,42),
  'dumbbell-bicep-curl': curl('dumbbell',180),
  'dumbbell-flyes': chest('dumbbell',0,0,true,90),
  'dumbbell-shoulder-press': overhead('dumbbell'),
  'front-dumbbell-raise': raise(true),
  'hammer-curls': curl('dumbbell',90),
  'leg-extensions': {
    tool:'machine', machine:'legExtension', bench:bench(80,65), yaw:57,
    sample(t) {
      const p = seated(80,65)
      const a = (85*t-7)*rad
      p.ankles = mirror(11,65-41*Math.cos(a),44+41*Math.sin(a))
      p.feet = [-85*t,-85*t]
      p.hands = mirror(22,59,9)
      p.grip = [90,-90]
      return p
    },
  },
  'romanian-deadlift': { tool:'barbell', yaw:117, sample:t => hinge(t,true) },
  'side-lateral-raise': raise(false),
  'triceps-pushdown': {
    tool:'cable', attachment:'bar', anchors:mirror(0,215,49), yaw:108,
    sample(t) {
      const a = (98-83*t)*rad
      return pose({tilt:9,hands:mirror(18,114-34*Math.cos(a),9+34*Math.sin(a)),elbows:mirror(.08,-1,-.2)})
    },
  },
  'wide-grip-lat-pulldown': pulldown(),
}
