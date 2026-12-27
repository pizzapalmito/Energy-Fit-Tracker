import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { cycle, local, pair, rad, shoulder, type Motion, type Pose, type Side, type Vec } from './motion'

const v = (point: Vec) => new Vector3(...point)

// Intersect the two reach spheres and choose a point on the resulting circle
// in the bend plane. The slight bend at full reach keeps the pole continuous.
function chain(root: Vector3, target: Vec, pole: Vec, a: number, b: number) {
  const dir = v(target).sub(root)
  const length = Math.max(Math.abs(a-b)+.01, Math.min(a+b-.015,dir.length()))
  if (dir.lengthSq() < .0001) dir.set(0,-1,0)
  dir.normalize()
  const end = root.clone().addScaledVector(dir,length)
  const along = (a*a - b*b + length*length)/(2*length)
  const out = v(pole)
  out.addScaledVector(dir,-dir.dot(out))
  if (out.lengthSq() < .0001) out.crossVectors(dir, Math.abs(dir.y) < .9 ? up : front)
  out.normalize()
  const joint = root.clone().addScaledVector(dir,along).addScaledVector(out,Math.sqrt(Math.max(0,a*a-along*along)))
  return { root, joint, end, out }
}

const front = new Vector3(0,0,1), up = new Vector3(0,1,0)

function pelvis(p: Pose, s: Side) {
  return p.pelvis ? local({...p,twist:p.pelvis},8.5*s,0,0) : [p.hip[0]+8.5*s,p.hip[1],p.hip[2]] as Vec
}

export function solve(motion: Motion, phase: number) {
  const p = motion.sample(cycle(phase),phase)
  const arms = pair((s,i) => chain(v(shoulder(p,s)),p.hands[i],p.elbows[i],31,34))
  const legs = pair((s,i) => chain(v(pelvis(p,s)),p.ankles[i],p.knees[i],44,41))
  const solved = {...p, hands: pair<Vec>((_,i) => arms[i].end.toArray()), ankles: pair<Vec>((_,i) => legs[i].end.toArray())}
  return { p: solved, arms, legs }
}

// A local frame pins the long axis to the limb and the muscle surface to
// the bend plane. This also handles rotations past vertical in overhead lifts.
function frame(start: Vector3, end: Vector3, forward: Vector3) {
  const y = start.clone().sub(end).normalize()
  const x = y.clone().cross(forward).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,x.clone().cross(y)))
}

export function rig(female: boolean) {
  const matrices = Array.from({length:15}, () => new Matrix4())
  const rest = pair(s => {
    const w = female ? 16 : 18.6
    const shoulder = new Vector3(w*s,55,0), elbow = new Vector3((w+6.6)*s,25,-1.6)
    const grip = new Vector3((w+15.5)*s,-7.4,6)
    const hip = new Vector3((female?9:8.1)*s,5,0), knee = new Vector3(10.4*s,-39,1), foot = new Vector3(12*s,-80,-3.2)
    return { shoulder, elbow, grip, hip, knee, foot,
      upper:frame(shoulder,elbow,front).invert(), lower:frame(elbow,grip,front).invert(),
      thigh:frame(hip,knee,front).invert(), shin:frame(knee,foot,front).invert(),
    }
  })
  function bind(index: number, from: Vector3, to: Vector3, rotation: Quaternion) {
    matrices[index]!.makeRotationFromQuaternion(rotation)
      .setPosition(to.clone().sub(from.clone().applyQuaternion(rotation)))
  }

  function move({ p, arms, legs }: ReturnType<typeof solve>) {
    const rotation = new Quaternion().setFromEuler(new Euler(p.tilt*rad,p.twist*rad,-p.lean*rad,'XZY'))
    const origin = new Vector3(0,4,0)
    bind(0,origin,v(p.hip),rotation)
    const neck = v(local(p,0,61,0))
    const correction = Math.max(0,Math.min(22,p.tilt*.44,(90-p.tilt)*1.4))
    bind(1,new Vector3(0,65,0),neck,rotation.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-correction*rad)))
    // Elevate the shoulder girdle independently on shrugs.
    bind(2,origin,v(local(p,0,p.shrug,p.protraction ?? 0)),rotation)
    for (const i of [0,1] as const) {
      const offset = 3+i*6, r = rest[i], a = arms[i], l = legs[i]
      const biceps = a.out.clone().negate()
      bind(offset,r.shoulder,a.root,frame(a.root,a.joint,biceps).multiply(r.upper))
      const fore = frame(a.joint,a.end,biceps).multiply(r.lower)
      bind(offset+1,r.elbow,a.joint,fore)
      const grip = p.grip[i]*rad
      const roll = (p.roll?.[i]??0)*rad
      const axis = new Vector3(Math.cos(grip)*Math.cos(roll),Math.sin(roll),Math.sin(grip)*Math.cos(roll))
      const y = a.joint.clone().sub(a.end).normalize()
      const z = axis.cross(y)
      const hand = z.lengthSq() < .02 ? fore : new Quaternion().setFromRotationMatrix(
        new Matrix4().makeBasis(y.clone().cross(z.normalize()),y,z))
      bind(offset+2,r.grip,a.end,hand)
      bind(offset+3,r.hip,l.root,frame(l.root,l.joint,l.out).multiply(r.thigh))
      bind(offset+4,r.knee,l.joint,frame(l.joint,l.end,l.out).multiply(r.shin))
      bind(offset+5,r.foot,l.end,new Quaternion().setFromEuler(new Euler(p.feet[i]*rad,(p.toes?.[i]??0)*rad,0,'YXZ')))
    }
  }
  return { matrices, move }
}
