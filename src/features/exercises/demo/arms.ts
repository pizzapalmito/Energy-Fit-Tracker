import { bench, seated } from './foundations'
import {
  add, cycle, mirror, mix, pose, rad, shoulder,
  type Library, type Motion, type Pose, type Side, type Tool, type Vec,
} from './motion'

const sides = [1,-1] as const
const seat: Motion['bench'] = { seat:[0,43,0], incline:0, pad:'seat' }
const preacher: Motion['bench'] = { ...seat, pad:'preacher' }
const prone = (angle:number, height:number): Motion['bench'] =>
  ({ seat:[0,height-12,0], incline:angle, pad:'prone' })

function interval(phase:number, start:number, end:number) {
  const u = Math.min(1,Math.max(0,(phase-start)/(end-start)))
  return u*u*(3-2*u)
}

function faceDown(angle:number, height:number) {
  const flat = angle === 0
  return pose({
    hip:[0,height,0], tilt:90-angle,
    ankles:flat ? mirror(12,height-5,-84.8) : mirror(24,16.5,-59),
    knees:mirror(.37,-1,.6), feet:flat ? [83,83] : [27,27],
  })
}

// Sagittal arcs in world space. Zero points down, 90 forward and 180 up.
// Preserving bone lengths as the grip changes width keeps the elbow fixed
// during isolated curls, extensions, and forearm rotation.
function arc(p:Pose, s:Side, elbowX:number, upper:number, handX:number, lower:number, grip:number) {
  const i = s === 1 ? 0 : 1
  const root = shoulder(p,s)
  const dx = s*elbowX-root[0], reach = Math.sqrt(31**2-dx**2)
  const r = Math.sqrt(34**2-(handX-elbowX)**2)
  const arm:Vec = [dx,-reach*Math.cos(upper*rad),reach*Math.sin(upper*rad)]
  const elbow = add(root,arm)
  p.hands[i] = [s*handX,elbow[1]-r*Math.cos(lower*rad),elbow[2]+r*Math.sin(lower*rad)]
  p.elbows[i] = arm
  // Keep the handle perpendicular to the forearm as the wrist turns.
  // The handle can pass through vertical during a neutral-grip curl.
  const bend = (lower-(upper>100?180:0))*rad
  const g = grip*rad
  if (grip===90) {
    p.roll ??= [0,0]
    p.roll[i] = s*bend/rad
    p.grip[i] = s*grip
  } else if (grip!==0 && grip!==180) {
    p.roll ??= [0,0]
    p.roll[i] = s*Math.asin(Math.sin(g)*Math.sin(bend))/rad
    p.grip[i] = s*Math.atan2(Math.sin(g)*Math.cos(bend),Math.cos(g))/rad
  } else p.grip[i] = s*grip
}

function both(p:Pose, elbowX:number, upper:number, handX:number, lower:number, grip=0) {
  for (const s of sides) arc(p,s,elbowX,upper,handX,lower,grip)
  return p
}

type Grip = 'rotate' | 'hammer' | 'reverse' | 'fixed' | 'zottman' | 'inner' | 'cross'

// In a Zottman curl the turn happens while the elbow pauses at each end.
function zottman(phase:number, pad:boolean) {
  if (pad) {
    return {
      flex: 1-interval(phase,0,.39)+interval(phase,.5,.89),
      wrist: 180*(interval(phase,.39,.5)-interval(phase,.89,1)),
    }
  }
  return {
    flex: interval(phase,0,.4)-interval(phase,.54,.95),
    wrist: 90+90*interval(phase,.06,.32)-180*interval(phase,.4,.54)+90*interval(phase,.88,1),
  }
}

function curls(grip:Grip, incline=0, alternate=false): Motion {
  return {
    tool:'dumbbell', bench:incline===90 ? seat : incline ? bench(incline) : undefined,
    yaw:grip==='cross' || grip==='inner' ? 20 : 46, seconds:alternate ? 6.2 : grip==='zottman' ? 4.5 : 3.6,
    sample(rep,phase) {
      const p = incline ? seated(incline) : pose()
      if (incline && grip==='hammer') p.ankles = mirror(7,9,50)
      for (const s of sides) {
        const z = zottman(phase,false)
        const active = s===-1 ? phase < .5 : phase >= .5
        const t = alternate ? (active ? cycle(phase*2) : 0) : grip==='zottman' ? z.flex : rep
        const turn = interval(t,.04,.68)
        if (grip==='cross') {
          arc(p,s,24-8*t,5+25*t,28-34*t,13+130*t,81)
        } else if (grip==='inner') {
          // Open the forearm path toward the outside of the deltoid.
          const a = (9+136*t)*rad
          const arm:Vec = [s*6,-30.35,1.8]
          const elbow = add(shoulder(p,s),arm)
          const i = s===1 ? 0 : 1
          p.elbows[i] = arm
          p.hands[i] = add(elbow,[s*26*Math.sin(a),-34*Math.cos(a),Math.sqrt(480)*Math.sin(a)])
          p.grip[i] = s*(90+47*turn)
        } else {
          const angle = grip==='hammer' ? 82 : grip==='reverse' ? 0 : grip==='fixed' ? 180 :
            grip==='zottman' ? z.wrist : 90+90*turn
          const width = incline && grip!=='hammer' ? 35-2.5*turn : 27
          const low = grip==='reverse' ? 26 : 14
          arc(p,s,24,4,width,mix(low,144,t),angle)
        }
      }
      return p
    },
  }
}

function barCurl(tool:Tool, width:number, grip=180): Motion {
  const cable = tool==='cable'
  return {
    tool, yaw:width>30 ? 31 : 47, attachment:cable ? 'bar' : undefined,
    anchors:cable ? mirror(0,8,78) : undefined,
    sample:t => both(pose(),22,7,width,mix(23,146,t),grip),
  }
}

function padCurl(tool:Tool, width:number, grip:number, kind?:'one'|'standing'|'zottman'|'extend'|'lower'): Motion {
  const one = kind==='one' || kind==='standing', standing = kind==='standing'
  const machine = tool==='machine', cable = tool==='cable'
  return {
    tool, yaw:one ? -54 : 54, machine:machine ? 'curl' : undefined, hold:one ? 'right' : undefined,
    bench:standing ? {seat:[0,53,85],incline:53} : preacher,
    attachment:cable ? 'bar' : undefined, anchors:cable ? mirror(0,7,109) : undefined,
    seconds:kind==='zottman' ? 4.6 : 3.8,
    sample(rep,phase) {
      const p = standing ? pose({hip:[0,90,-14],tilt:24,ankles:mirror(24,9,0)}) : seated(104)
      const z = zottman(phase,true)
      const t = kind==='zottman' ? z.flex : kind==='extend' || kind==='one' || kind==='lower' ? 1-rep : rep
      const a = standing ? 37 : 47
      if (!standing) p.ankles = mirror(28,9,52)
      both(p,19,a,width,mix(a+9,standing?168:177,t),kind==='zottman' ? z.wrist : grip)
      if (one) {
        p.hands[0] = standing ? [15,125,27] : [23,91,27]
        p.elbows[0] = [.9,-1,-.1]
      }
      return p
    },
  }
}

function proneCurl(tool:Tool, incline:number): Motion {
  const height = incline ? 68 : 90
  return {
    tool, bench:prone(incline,height), yaw:59,
    sample(t) {
      const p = faceDown(incline,height)
      return both(p,22,8,tool==='dumbbell'?26:21,18+(incline?129:100)*t,180)
    },
  }
}

function concentration(standing=false, bar=false): Motion {
  return {
    tool:bar ? 'barbell' : 'dumbbell', hold:bar ? undefined : 'right',
    bench:standing ? undefined : seat, yaw:-36,
    sample(t) {
      const p = standing ? pose({hip:[0,82,-19],tilt:69,ankles:mirror(27,9,0)}) : seated(136)
      if (!standing) {
        p.ankles = mirror(41,9,30)
        p.knees = mirror(.8,.1,1)
        p.toes = [35,-35]
      }
      if (bar) return both(p,16,15,10,30+112*t,180)
      p.hands[0] = standing ? [27,52,14] : [35,59,28]
      p.elbows[0] = [1,0,-.4]
      arc(p,-1,17,3,standing?15:5,12+(standing?110:130)*t,180)
      return p
    },
  }
}

function highCurl(height:number): Motion {
  return {
    tool:'cable', anchors:mirror(117,height,1), attachment:'handles', yaw:18,
    sample(t) {
      const a = (8+129*t)*rad
      return pose({hands:mirror(49.6+34*Math.cos(a),145+34*Math.sin(a),0),
        elbows:mirror(1,0,0), grip:[90,-90]})
    },
  }
}

function lowCurl(rope:boolean): Motion {
  return {
    tool:'cable', anchors:rope ? mirror(0,7,64) : mirror(23,6,72), attachment:rope ? 'rope' : 'handles',
    hold:rope ? undefined : 'left', yaw:48,
    sample(t) {
      if (rope) return both(pose(),22,7,15,23+119*t,82)
      const p = pose()
      arc(p,1,22,5,24,15+129*t,180)
      p.hands[1] = [-16,96,3]
      p.elbows[1] = [-1,0,-.7]
      return p
    },
  }
}

function overhead(tool:Tool, kind?:'seated'|'one'|'oneSeated'|'incline'|'cableOne'|'stagger'): Motion {
  const cable = tool==='cable', db = tool==='dumbbell'
  const single = kind==='one' || kind==='oneSeated' || kind==='cableOne'
  const incline = kind==='incline' ? 48 : kind==='seated' || kind==='oneSeated' ? 84 : 0
  const shared = !single && (db || tool==='kettlebell')
  const width = single ? 17 : shared ? 5 : 12
  return {
    tool, bench:incline ? { ...bench(incline)!, short:true } : undefined, vertical:shared && db,
    yaw:kind==='cableOne' ? 117 : -115,
    hold:single ? (kind==='cableOne' ? 'left' : 'right') : shared ? 'shared' : undefined,
    attachment:cable ? (single ? 'handles' : 'rope') : undefined,
    anchors:cable ? mirror(single ? 18 : 0,7,-85) : undefined,
    sample(rep) {
      const stagger = kind==='stagger'
      const p = incline ? seated(incline) : stagger ?
        pose({hip:[0,90,0], tilt:6, ankles:[[13,9,21],[-13,9,-21]]}) : pose()
      const t = stagger ? 1-rep : rep
      const upper = kind==='incline' ? 222 : 182
      both(p,single ? 18 : 14,upper,width,upper+10+t*119,cable && !single ? 90 : 0)
      if (kind==='cableOne') {
        p.hands[1] = [14,175,5]
        p.elbows[1] = [-.65,.3,1]
      } else if (single) {
        p.hands[0] = incline ? [20,65,32] : [15,97,5]
        p.elbows[0] = [1,0,-.75]
      }
      if (shared) {
        const [,y,z] = p.hands[0]
        p.weight = [0,y-(db?7:0),z]
        p.bellTilt = -25
      }
      return p
    },
  }
}

function lyingExtension(tool:Tool, grip=0, kind?:'decline'|'one'|'combo'|'chin'|'rope'|'medium'): Motion {
  const decline = kind==='decline' || kind==='combo'
  const angle = decline ? -14 : 0, height = decline ? 69 : 55
  const db = tool==='dumbbell', cable = tool==='cable'
  const width = db ? (grip===90 ? 22 : 30) : kind==='medium' ? 18 : 13
  return {
    tool, bench:bench(angle,height), yaw:kind==='one' ? -62 : 62,
    hold:kind==='one' ? 'right' : undefined, seconds:kind==='combo' ? 6.8 : 3.8,
    anchors:cable ? mirror(0,9,-141) : undefined, attachment:cable ? (kind==='rope' ? 'rope' : 'bar') : undefined,
    sample(rep,phase) {
      const p = seated(angle,height)
      if (decline) p.ankles = mirror(13,45,65)
      const combo = kind==='combo', push = combo && phase < .5
      const t = combo ? cycle(phase*2) : kind==='rope' ? 1-rep : rep
      const upper = kind==='chin' ? 149 : db ? 174 : 169
      const end = kind==='rope' ? 270 : kind==='chin' ? 290 : decline ? 303 : 295
      // The combination alternates a close-grip press with a fixed-elbow arc.
      both(p,db ? 24 : 18,upper,width,upper+17+(end-upper-17)*(push?0:t),grip)
      if (push) {
        const [,y,z] = p.hands[0]
        const [,sy,sz] = shoulder(p,1)
        p.hands = mirror(width,mix(y,sy+23,t),mix(z,sz+11,t))
        p.elbows = mirror(mix(-.6/31,.1,t),mix(Math.cos(11*rad),-.4,t),mix(Math.sin(11*rad),1,t))
      }
      if (kind==='one') {
        const [x,y,z] = shoulder(p,-1)
        p.hands[0] = [x+3,y+17,z+5]
        p.elbows[0] = [.65,.2,1]
      }
      return p
    },
  }
}

function kickback(sit:boolean, one:boolean, tilt=73): Motion {
  return {
    tool:'dumbbell', bench:sit ? seat : undefined, hold:one ? 'right' : undefined, yaw:-118,
    sample(t) {
      const p = sit ? seated(157) : pose({hip:[0,85,-19],tilt})
      both(p,26,-82,29,mix(3,-76,t),90)
      if (one) {
        p.hands[0] = sit ? [20,60,39] : [17,56,11]
        p.elbows[0] = [.8,0,-1]
      }
      return p
    },
  }
}

function pushdown(kind:'rope'|'v'|'one'|'reverse'): Motion {
  const rope = kind==='rope', one = kind==='one', reverse = kind==='reverse'
  return {
    tool:'cable', anchors:mirror(one ? 22 : 0,211,57),
    hold:one ? 'right' : kind==='v' ? 'shared' : undefined, yaw:-121,
    attachment:rope ? 'rope' : reverse ? 'bar' : 'handles',
    sample(rep) {
      const t = reverse ? 1-rep : rep
      const p = pose({tilt:8})
      const width = rope ? mix(10,26,t*t) : one ? 23 : reverse ? 20 : 14
      both(p,22,4,width,mix(one?113:102,rope?10:16,t),rope ? 83 : reverse || one ? 180 : 25)
      if (one) {
        p.hands[0] = [16,97,4]
        p.elbows[0] = [1,0,-.7]
      }
      return p
    },
  }
}

// The JM press lowers toward the face, translates toward the chest with
// elbow flexion held, then presses up along a different return path.
function jmPress(phase:number) {
  const fold = interval(phase,0,.38), shift = interval(phase,.38,.55)
  const lift = interval(phase,.55,1)
  const p = seated(0)
  const upper = 172-28*shift*(1-lift)
  const flex = 10+91*fold*(1-lift)
  return both(p,20,upper,17,upper+flex)
}

function kneelingExtension(rep:number) {
  const p = pose({hip:[0,50,0], tilt:90, ankles:mirror(11,20,-38.5), feet:[84,84],
    knees:mirror(.06,-1,0)})
  return both(p,17,90,9,214-114*rep)
}

function sitUp(rep:number) {
  const p = seated(78*rep)
  p.ankles = mirror(15,32,64)
  const [,y,z] = shoulder(p,1)
  p.hands = mirror(31,y+19+44*rep,z+mix(12,3,rep)+9*Math.sin(rep*Math.PI))
  p.elbows = mirror(.8,-.7,.5)
  return p
}

function sweep(p:Pose, angle:number, plane:number, grip:number) {
  // Plane is measured from straight ahead out toward the sides.
  const [,y,z] = shoulder(p,1)
  const r = 63.3*Math.sin(angle*rad)
  p.hands = mirror(18.6+r*Math.sin(plane*rad),y-63.3*Math.cos(angle*rad),z+r*Math.cos(plane*rad))
  p.elbows = mirror(.38,.1,-1)
  p.grip = [grip,-grip]
  return p
}

function deltoids(t:number, phase:number, traverse:boolean) {
  const first = phase<.5
  const lift = traverse ? interval(t,0,.34)-interval(t,.66,1) : cycle(phase*2)
  const reach = traverse ? 1-interval(t,.33,.67) : first ? 0 : 1
  // The hand path and grip coincide at the bottom of both movements.
  const plane = mix(45,reach*83,interval(lift,0,.44))
  return sweep(pose(),15+76*lift,plane,-plane)
}

function front(tool:Tool, end:number, kind?:'shared'|'incline'|'prone'): Motion {
  const cable = tool==='cable', facingDown = kind==='prone', incline = kind==='incline', shared = kind==='shared'
  return {
    tool, bench:facingDown ? prone(39,65) : incline ? bench(49) : undefined, yaw:54,
    hold:cable ? 'left' : shared ? 'shared' : undefined, vertical:shared,
    anchors:cable ? mirror(26,7,-57) : undefined, attachment:cable ? 'handles' : undefined,
    sample(t) {
      const p = facingDown ? faceDown(39,65) : incline ? seated(49) : pose()
      const start = facingDown ? 9 : incline ? 63 : shared ? 28 : 19
      const a = mix(start,end,t)
      if (shared) {
        p.hip = [0,92,0]
        p.ankles = mirror(25,9,0)
        both(p,13,a-7,5,a+7)
        const [,y,z] = p.hands[0]
        p.weight = [0,y-10,z]
      } else if (cable) {
        arc(p,1,21,a-6,22,a+6,0)
        p.hands[1] = [-27,81.2,6]
      } else {
        both(p,21,a-7,tool==='barbell' ? (facingDown ? 26 : 14) : 22,a+7)
      }
      return p
    },
  }
}

function proneLateral(incline:number): Motion {
  const height = incline ? 63 : 79
  return {
    tool:'dumbbell', hold:'right', bench:prone(incline,height), yaw:-136,
    sample(t) {
      const p = faceDown(incline,height)
      sweep(p,8+82*t,90,90)
      p.hands[0] = [12,height-16,21]
      p.elbows[0] = [1,-.2,.2]
      return p
    },
  }
}

function unilateralRaise(t:number, cable:boolean) {
  const p = pose({lean:cable ? 0 : 12})
  const [x,y,z] = shoulder(p,1)
  const a = mix(cable ? -24 : 1,90,t)*rad
  const reach = cable ? 60 : 63
  p.hands = [[x+reach*Math.sin(a),y-reach*Math.cos(a),z+(cable ? 20 : 8)],[-54,108,20]]
  p.elbows = [[.35,.1,-1],[-.7,-.4,-1]]
  p.grip = [90,-90]
  return p
}

function sideLying(incline:number): Motion {
  return {
    tool:'dumbbell', hold:'right', bench:bench(incline,53), yaw:63,
    sample(t) {
      const p = seated(incline,60)
      p.twist = p.pelvis = 90
      p.ankles = [[4,9,57],[-3,16,63]]
      p.knees = [[1,.1,0],[1,.2,0]]
      p.toes = [90,90]
      const root = shoulder(p,-1)
      const a = t*87*rad
      p.hands[0] = [4,root[1]-24,root[2]-25-(incline?10:0)]
      p.elbows[0] = [1,.5,0]
      p.hands[1] = add(root,incline ? [63*Math.cos(a),63*Math.sin(a),4] : [34*Math.cos(a),34*Math.sin(a),31])
      p.elbows[1] = incline ? [0,.1,1] : [0,0,1]
      p.grip[1] = -90
      return p
    },
  }
}

function cuban(t:number) {
  const angle = 180*interval(t,0,.6)*rad
  const press = interval(t,.6,1)
  return pose({
    hands:mirror(49.6-24*press,145-34*Math.cos(angle)+30*press,34*Math.sin(angle)),
    elbows:mirror(1,0,0),
  })
}

function steering(phase:number) {
  const a = 72*rad*Math.sin(2*Math.PI*phase)
  const x = 15*Math.cos(a), y = 15*Math.sin(a)
  return pose({hands:[[x,145+y,56],[-x,145-y,56]], elbows:mirror(.4,-1,0), grip:[90,-90]})
}

function tatePress(phase:number) {
  const t = interval(phase,0,.65)-interval(phase,.65,1)
  return pose({
    hip:[0,55,0],tilt:-90,ankles:mirror(19,9,51),
    hands:mirror(26-15*t,119-30*t,-45+3*t), elbows:mirror(1,0,.1),
    roll:[78*t,-78*t],
  })
}

function crossedLateral(t:number) {
  const p = seated(159)
  sweep(p,-20+108*t,90,90)
  p.hands[0][2] += 12
  p.hands[1][2] += 8
  return p
}

function proneRotation(t:number) {
  const p = faceDown(0,61)
  const a = t*90*rad
  p.hands = [[4,53,74],[-49.6,61-34*Math.cos(a),51+34*Math.sin(a)]]
  p.elbows = [[1,-.2,0],[-1,0,0]]
  return p
}

export const arms: Library = {
  'alternate-hammer-curl': curls('hammer',0,true),
  'alternate-incline-dumbbell-curl': curls('rotate',54,true),
  'alternating-deltoid-raise': { tool:'dumbbell', yaw:36, seconds:6.5, sample:(t,phase)=>deltoids(t,phase,false) },
  'barbell-curls-lying-against-an-incline': proneCurl('barbell',44),
  'cable-hammer-curls-rope-attachment': lowCurl(true),
  'cable-incline-pushdown': {
    tool:'cable', bench:bench(52), attachment:'bar', anchors:mirror(0,218,-80), yaw:69,
    sample:t=>both(seated(52),20,63+136*t,20,74+136*t),
  },
  'cable-incline-triceps-extension': {
    tool:'cable', bench:bench(46), attachment:'bar', anchors:mirror(0,200,-105), yaw:62,
    sample:t=>both(seated(46),17,115,11,235-110*t),
  },
  'cable-iron-cross': {
    tool:'cable', attachment:'handles', anchors:mirror(114,204,0), yaw:16,
    sample:t=>sweep(pose(),90-79*t,86,90),
  },
  'cable-lying-triceps-extension': lyingExtension('cable'),
  'cable-one-arm-tricep-extension': pushdown('one'),
  'cable-preacher-curl': padCurl('cable',17,180),
  'cable-rope-overhead-triceps-extension': overhead('cable'),
  'cable-seated-lateral-raise': {
    tool:'cable', attachment:'handles', anchors:[[-102,7,56],[102,7,56]], bench:seat, yaw:135,
    sample:crossedLateral,
  },
  'car-drivers': { tool:'plate', hold:'shared', yaw:25, seconds:4, sample:(_,phase)=>steering(phase) },
  'close-grip-ez-bar-curl': barCurl('ez',11,157),
  'close-grip-standing-barbell-curl': barCurl('barbell',7),
  'concentration-curls': concentration(),
  'cross-body-hammer-curl': curls('cross',0,true),
  'cuban-press': { tool:'dumbbell', yaw:31, seconds:5, sample:cuban },
  'decline-close-grip-bench-to-skull-crusher': lyingExtension('barbell',0,'combo'),
  'decline-dumbbell-triceps-extension': lyingExtension('dumbbell',90,'decline'),
  'decline-ez-bar-triceps-extension': lyingExtension('ez',22,'decline'),
  'drag-curl': {
    tool:'barbell', yaw:57,
    sample:t=>pose({hands:mirror(22,82.4+50.6*t,16),elbows:mirror(.25,-.6,-1),grip:[180,-180]}),
  },
  'dumbbell-alternate-bicep-curl': curls('rotate',0,true),
  'dumbbell-lying-one-arm-rear-lateral-raise': proneLateral(15),
  'dumbbell-lying-pronation': { tool:'dumbbell', hold:'right', bench:prone(0,61), yaw:-57, sample:proneRotation },
  'dumbbell-lying-supination': sideLying(0),
  'dumbbell-one-arm-triceps-extension': overhead('dumbbell','oneSeated'),
  'dumbbell-prone-incline-curl': proneCurl('dumbbell',51),
  'dumbbell-raise': {
    tool:'dumbbell', yaw:23,
    sample:t=>pose({hands:mirror(26+8*t,84+61*t,20),elbows:mirror(1,.55,-.4)}),
  },
  'dumbbell-scaption': { tool:'dumbbell', yaw:28, sample:t=>sweep(pose({roll:[79*t,-79*t]}),11+79*t,30,90) },
  'dumbbell-tricep-extension-pronated-grip': lyingExtension('dumbbell'),
  'ez-bar-curl': barCurl('ez',27,163),
  'ez-bar-skullcrusher': lyingExtension('ez',22),
  'flexor-incline-dumbbell-curls': curls('fixed',45),
  'front-cable-raise': front('cable',98),
  'front-incline-dumbbell-raise': front('dumbbell',102,'incline'),
  'front-two-dumbbell-raise': front('dumbbell',97),
  'high-cable-curls': highCurl(183),
  'incline-barbell-triceps-extension': overhead('barbell','incline'),
  'incline-dumbbell-curl': curls('fixed',58),
  'incline-hammer-curls': curls('hammer',63),
  'incline-inner-biceps-curl': curls('inner',56),
  'jm-press': { tool:'barbell', bench:bench(), yaw:57, seconds:4.1, sample:(_,phase)=>jmPress(phase) },
  'kettlebell-overhead-triceps-extension': overhead('kettlebell'),
  'kneeling-cable-triceps-extension': {
    tool:'cable', attachment:'bar', anchors:mirror(0,180,-80), yaw:68,
    bench:{seat:[0,42,68],incline:0,crosswise:true}, sample:kneelingExtension,
  },
  'low-cable-triceps-extension': lyingExtension('cable',90,'rope'),
  'lying-cable-curl': {
    tool:'cable', attachment:'bar', anchors:mirror(0,10,96), yaw:64,
    sample:t=>both(pose({hip:[0,12,0],tilt:-90,ankles:mirror(10,9,84.8)}),21,100,19,111+123*t,180),
  },
  'lying-close-grip-bar-curl-on-high-pulley': {
    tool:'cable', bench:bench(), attachment:'bar', anchors:mirror(0,178,-50), yaw:59,
    sample:t=>both(seated(0),18,151,14,161+130*t,180),
  },
  'lying-close-grip-barbell-triceps-extension-behind-the-head': {
    tool:'barbell', bench:{...bench()!,short:true}, yaw:57, sample:t=>both(seated(0),19,265,18,274+86*t),
  },
  'lying-close-grip-barbell-triceps-press-to-chin': lyingExtension('ez',22,'chin'),
  'lying-dumbbell-tricep-extension': lyingExtension('dumbbell',90),
  'lying-high-bench-barbell-curl': proneCurl('barbell',0),
  'lying-one-arm-lateral-raise': proneLateral(0),
  'lying-supine-dumbbell-curl': {
    tool:'dumbbell', bench:bench(), yaw:68,
    sample:t=>both(seated(0),26,54,34,63+124*t,90+90*interval(t,.1,.68)),
  },
  'lying-triceps-press': lyingExtension('ez',18,'medium'),
  'machine-bicep-curl': padCurl('machine',22,90),
  'machine-preacher-curls': padCurl('machine',18,180),
  'machine-triceps-extension': padCurl('machine',21,90,'extend'),
  'one-arm-dumbbell-preacher-curl': padCurl('dumbbell',19,180,'one'),
  'one-arm-incline-lateral-raise': sideLying(24),
  'one-arm-pronated-dumbbell-triceps-extension': lyingExtension('dumbbell',0,'one'),
  'one-arm-side-laterals': {
    tool:'dumbbell', hold:'left', yaw:25, block:{center:[-54,52,20],size:[10,104,10]},
    sample:t=>unilateralRaise(t,false),
  },
  'one-arm-supinated-dumbbell-triceps-extension': lyingExtension('dumbbell',180,'one'),
  'overhead-cable-curl': highCurl(164),
  'power-partials': { tool:'dumbbell', yaw:16, sample:t=>sweep(pose(),11+79*t,85,90) },
  'preacher-curl': padCurl('ez',11,160,'lower'),
  'preacher-hammer-dumbbell-curl': padCurl('dumbbell',19,90,'lower'),
  'press-sit-up': { tool:'barbell', bench:bench(), yaw:63, seconds:4.5, sample:sitUp },
  'reverse-barbell-curl': barCurl('barbell',20,0),
  'reverse-barbell-preacher-curls': padCurl('ez',19,22),
  'reverse-cable-curl': barCurl('cable',20,0),
  'reverse-grip-triceps-pushdown': pushdown('reverse'),
  'seated-bent-over-one-arm-dumbbell-triceps-extension': kickback(true,true),
  'seated-bent-over-two-arm-dumbbell-triceps-extension': kickback(true,false),
  'seated-close-grip-concentration-barbell-curl': concentration(false,true),
  'seated-dumbbell-curl': curls('rotate',90),
  'seated-dumbbell-inner-biceps-curl': curls('inner',90),
  'seated-side-lateral-raise': { tool:'dumbbell', bench:seat, yaw:22, sample:t=>sweep(seated(90),12+78*t,83,90) },
  'seated-triceps-press': overhead('dumbbell','seated'),
  'side-laterals-to-front-raise': { tool:'dumbbell', yaw:37, seconds:8.2, sample:(t,phase)=>deltoids(t,phase,true) },
  'single-dumbbell-raise': front('dumbbell',101,'shared'),
  'spider-curl': proneCurl('ez',45),
  'standing-bent-over-one-arm-dumbbell-triceps-extension': kickback(false,true),
  'standing-bent-over-two-arm-dumbbell-triceps-extension': kickback(false,false),
  'standing-biceps-cable-curl': barCurl('cable',20),
  'standing-concentration-curl': concentration(true),
  'standing-dumbbell-reverse-curl': curls('reverse'),
  'standing-dumbbell-straight-arm-front-delt-raise-above-head': front('dumbbell',177),
  'standing-dumbbell-triceps-extension': overhead('dumbbell'),
  'standing-front-barbell-raise-over-head': front('barbell',175),
  'standing-inner-biceps-curl': curls('inner'),
  'standing-low-pulley-deltoid-raise': {
    tool:'cable', hold:'left', attachment:'handles', anchors:[[-54,6,20],[-54,6,20]], yaw:31,
    block:{center:[-54,54,20],size:[6,108,6]}, sample:t=>unilateralRaise(t,true),
  },
  'standing-low-pulley-one-arm-triceps-extension': overhead('cable','cableOne'),
  'standing-one-arm-cable-curl': lowCurl(false),
  'standing-one-arm-dumbbell-curl-over-incline-bench': padCurl('dumbbell',19,180,'standing'),
  'standing-one-arm-dumbbell-triceps-extension': overhead('dumbbell','one'),
  'standing-overhead-barbell-triceps-extension': overhead('barbell'),
  'straight-raises-on-incline-bench': front('barbell',130,'prone'),
  'tate-press': { tool:'dumbbell', bench:bench(), yaw:31, seconds:4, sample:(_,phase)=>tatePress(phase) },
  'tricep-dumbbell-kickback': kickback(false,false,79),
  'triceps-overhead-extension-with-rope': overhead('cable','stagger'),
  'triceps-pushdown-rope-attachment': pushdown('rope'),
  'triceps-pushdown-v-bar-attachment': pushdown('v'),
  'two-arm-dumbbell-preacher-curl': padCurl('dumbbell',21,180,'lower'),
  'wide-grip-standing-barbell-curl': barCurl('barbell',36),
  'zottman-curl': curls('zottman'),
  'zottman-preacher-curl': padCurl('dumbbell',22,180,'zottman'),
}
