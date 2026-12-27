import { OrthographicCamera, Vector3 } from 'three'
import { local, rad, type Motion } from './motion'
import { solve } from './rig'

// Project a whole cycle into the chosen view once. The camera stays still
// through the rep, including when the bar changes direction.
export function framing(motion: Motion) {
  const bounds: { point:Vector3, radius:number }[] = []
  const include = (point:Vector3,radius:number) => bounds.push({point,radius})
  if (motion.tool === 'sled') include(new Vector3(0,14,217),31)
  if (motion.tool === 'ropes') include(new Vector3(0,20,148),14)
  if (motion.machine === 'legPress') {
    const rest = motion.sample(0,0)
    for (const s of [-1,1]) {
      include(new Vector3(...local(rest,39*s,6,103)),15)
      include(new Vector3(39*s,4,local(rest,0,6,109)[2]),7)
    }
  }
  if (motion.bench) {
    const [x,,z] = motion.bench.seat
    for (const s of [-1,1]) for (const dz of [-35,20]) include(new Vector3(x+s*22,2,z+dz),5)
  }
  for (let step=0; step<20; step++) {
    const { p, arms, legs } = solve(motion,step/20)
    include(new Vector3(...local(p,0,74,0)),14)
    include(new Vector3(...p.hip),15)
    for (const {root,joint,end} of arms) {
      include(root,10)
      include(joint,8)
      include(end,['dumbbell','kettlebell','plate'].includes(motion.tool) ? 18 : 8)
    }
    for (const {joint,end} of legs) {
      include(joint,8)
      include(end,13)
    }
    if (motion.tool === 'barbell' || motion.tool === 'ez') {
      const i = motion.hold === 'right' ? 1 : 0
      const single = motion.hold === 'left' || motion.hold === 'right'
      const axis = single ? new Vector3(Math.cos(p.grip[i]*rad),0,Math.sin(p.grip[i]*rad))
        : arms[0].end.clone().sub(arms[1].end).normalize()
      const center = single ? arms[i].end : arms[0].end.clone().lerp(arms[1].end,.5)
      for (const s of [-1,1]) include(center.clone().addScaledVector(axis,s*(motion.tool === 'ez' ? 52 : 79)),motion.tool === 'ez'?14:23)
    }
  }
  const camera = new OrthographicCamera(-100,100,100,-100,.1,900)
  function frame(yaw: number,aspect: number) {
    const low = bounds.every(b => b.point.y < 142)
    const dir = new Vector3(Math.sin(yaw*rad),low ? .51 : .21,Math.cos(yaw*rad)).normalize()
    const across = new Vector3(dir.z,0,-dir.x).normalize()
    const up = dir.clone().cross(across)
    const range = (v: Vector3) => {
      let lo = Infinity, hi = -Infinity
      for (const {point,radius} of bounds) {
        const c = point.dot(v)
        lo = Math.min(lo,c-radius)
        hi = Math.max(hi,c+radius)
      }
      return {center:(lo+hi)/2,half:(hi-lo)/2}
    }
    const x = range(across), y = range(up)
    const center = across.multiplyScalar(x.center).addScaledVector(up,y.center)
    camera.position.copy(center).addScaledVector(dir,420)
    camera.lookAt(center)
    camera.top = Math.max(x.half/aspect,y.half)*1.06
    camera.bottom = -camera.top
    camera.right = camera.top * aspect
    camera.left = -camera.right
    camera.updateProjectionMatrix()
  }
  return {camera,frame}
}
