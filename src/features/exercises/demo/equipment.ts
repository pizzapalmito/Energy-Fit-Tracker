import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, DynamicDrawUsage, Float32BufferAttribute,
  Group, LatheGeometry, Matrix4, Mesh, Quaternion, ShaderMaterial, SphereGeometry, TorusGeometry, Vector2, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { local, mirror, rad, type Motion, type Pose, type Vec } from './motion'

const rubber = 0x283341, pad = 0x344457, frame = 0x566777, steel = 0xabbccc, gold = 0xe7b765
const across = new Vector3(1, 0, 0), up = new Vector3(0, 1, 0)
const sides = [-1, 1] as const

// Match the anatomical model's view-space light rig. The scene has no lights
// or environment map. A single material covers weights, padding and frames.
function finish() {
  return new ShaderMaterial({
    vertexColors: true,
    vertexShader: `
      varying vec3 tint;
      varying vec3 surface;
      void main() {
        tint = color;
        surface = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 tint;
      varying vec3 surface;
      void main() {
        vec3 n = normalize(surface);
        float key = max(0., dot(n, normalize(vec3(-.68, .86, .56))));
        float fill = max(0., dot(n, normalize(vec3(.88, .32, -.26))));
        float rim = 1. - clamp(n.z, 0., 1.);
        float shine = max(0., dot(n, normalize(vec3(-.54, .86, 1.28))));
        vec3 c = tint * (.39 + .82 * key + .34 * fill);
        c += vec3(.59,.77,1.) * (.075 * rim * rim + pow(shine, 22.) * (.028 + tint.g));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }
    `,
  })
}

// Bake the pieces that move together into one indexed draw. Strip UVs, groups
// and source transforms. Only the resulting mesh moves during playback.
class Parts {
  positions: number[] = []
  normals: number[] = []
  colors: number[] = []
  indices: number[] = []

  add(shape: BufferGeometry, hex: number, [x,y,z]: Vec) {
    const offset = this.positions.length / 3
    const position = shape.getAttribute('position'), normal = shape.getAttribute('normal')
    const color = new Color(hex)
    for (let i = 0; i < position.count; i++) {
      this.positions.push(x + position.getX(i), y + position.getY(i), z + position.getZ(i))
      this.normals.push(normal.getX(i), normal.getY(i), normal.getZ(i))
      this.colors.push(color.r, color.g, color.b)
    }
    const index = shape.index
    for (let i = 0; i < (index?.count ?? position.count); i++) {
      this.indices.push(offset + (index ? index.getX(i) : i))
    }
    shape.dispose()
  }

  box(at: Vec, size: Vec, color: number, rounding = 0, pitch = 0) {
    const box = rounding ? new RoundedBoxGeometry(...size, 1, rounding) : new BoxGeometry(...size)
    this.add(box.rotateX(pitch), color, at)
  }

  rod(a: Vec, b: Vec, radius: number, color: number, segments = 10) {
    const axis = new Vector3().fromArray(b).sub(new Vector3().fromArray(a))
    const rod = new CylinderGeometry(radius, radius, axis.length(), segments)
    rod.applyQuaternion(new Quaternion().setFromUnitVectors(up, axis.normalize()))
    this.add(rod, color, [(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2])
  }

  shaft(x: number, width: number, radius: number, color: number, y = 0, z = 0) {
    this.rod([x-width/2,y,z], [x+width/2,y,z], radius, color, radius > 3 ? 20 : 12)
  }

  geometry() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    g.setAttribute('normal', new Float32BufferAttribute(this.normals, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.indices)
    this.positions.length = this.normals.length = this.colors.length = this.indices.length = 0
    return g
  }
}

// Turn a chamfered rubber plate around its axle. The hub and outer lip give
// the weight a readable silhouette even when viewed edge-on at phone sizes.
function plate(parts: Parts, x: number, r: number, width: number) {
  const h = width / 2
  const profile = [
    new Vector2(0,-h), new Vector2(r-1.8,-h), new Vector2(r-.9,-h), new Vector2(r,-h+.85),
    new Vector2(r,h-.85), new Vector2(r-.9,h), new Vector2(r-1.8,h), new Vector2(0,h),
  ]
  parts.add(new LatheGeometry(profile, 28).rotateZ(-Math.PI/2), rubber, [x,0,0])
  parts.shaft(x, width+.4, r*.47, frame)
  parts.shaft(x, width+.7, r*.32, rubber)
  for (const s of sides) {
    parts.add(new TorusGeometry(r*.79, .39, 5, 24).rotateY(Math.PI/2), frame, [x+s*h,0,0])
  }
}

function barbell(smith: boolean) {
  const parts = new Parts()
  parts.shaft(0, 132, 1.45, steel)
  for (const s of sides) {
    parts.shaft(s*40, 1, 1.51, frame)
    parts.shaft(s*64.5, 3, 3.9, frame)
    parts.shaft(s*82, 32, 2.5, steel)
    plate(parts, s*70, 21.5, 7.5)
    parts.shaft(s*76, 4, 3.8, gold)
    parts.shaft(s*98, .5, 2.3, frame)
    if (smith) {
      parts.rod([s*56,-5,0], [s*56,5,0], 3.5, frame)
      parts.rod([s*56,-1,0], [s*56,1,0], 3.6, gold)
    }
  }
  return parts.geometry()
}

function curlBar() {
  const parts = new Parts()
  for (const s of sides) {
    // The shallow double bend offers both a narrow and a wide grip.
    parts.rod([0,0,0], [s*9,0,-3], 1.45, steel)
    parts.rod([s*8,0,-3], [s*24,0,3], 1.6, steel)
    parts.rod([s*23,0,3], [s*34,0,0], 1.45, steel)
    parts.shaft(s*38, 10, 1.5, steel)
    parts.shaft(s*51, 26, 2.35, steel)
    plate(parts, s*44, 14, 6.8)
    parts.shaft(s*49, 2, 3.6, gold)
  }
  return parts.geometry()
}

function trapBar(half: number) {
  const parts = new Parts()
  for (const s of sides) {
    parts.rod([s*half,0,-13], [s*half,0,13], 1.7, rubber)
    for (const z of [-13,13]) {
      parts.rod([s*half,0,z], [s*(half+7),0,z], 1.8, frame)
      parts.rod([s*(half+7),0,z], [s*18,0,z*2.4], 1.7, steel)
      parts.rod([s*(half+7),0,z], [s*(half+7),0,0], 1.7, steel)
    }
    parts.shaft(0, 37, 1.7, steel, 0, s*31.2)
    parts.shaft(s*(half+24), 36, 2.4, steel)
    plate(parts, s*(half+22), 21.5, 7.5)
    parts.shaft(s*(half+27), 2, 3.6, gold)
  }
  return parts.geometry()
}

function kettle() {
  const parts = new Parts()
  const shape = [[0,-25],[5,-25],[8,-22.5],[9.5,-19],[9.7,-16],[9.1,-13],[7,-10],[4,-8.5],[0,-8]]
  parts.add(new LatheGeometry(shape.map(([r,h]) => new Vector2(r,h)), 22), rubber, [0,0,0])
  parts.shaft(0, 12, 1.8, frame)
  for (const s of sides) {
    const corner = new TorusGeometry(4, 1.8, 9, 6, Math.PI/2)
    if (s < 0) corner.rotateY(Math.PI)
    parts.add(corner, frame, [s*6,-4,0])
    parts.rod([s*10,-4,0], [s*5.5,-13,0], 1.85, frame)
    parts.rod([s*7.5,-9,0], [s*6.8,-10.4,0], 2, gold)
    parts.rod([0,-17,s*9], [0,-17,s*9.7], 3, frame)
  }
  return parts.geometry()
}

function loosePlate() {
  const parts = new Parts()
  plate(parts, 0, 15, 3.2)
  parts.shaft(0, 4.1, 3, gold)
  parts.shaft(0, 4.3, 2.25, rubber)
  return parts.geometry().rotateY(-Math.PI/2)
}

function dumbbell() {
  const parts = new Parts()
  parts.shaft(0, 31, 1.55, steel)
  for (const s of sides) {
    parts.shaft(s*6.7, 1, 2.5, gold)
    plate(parts, s*11.3, 8.2, 8)
    parts.shaft(s*15.8, .45, 1.7, gold)
  }
  return parts.geometry()
}

function bench(parts: Parts, { seat: [x,y,z], incline, pad: type, crosswise, short }: NonNullable<Motion['bench']>) {
  if (crosswise) {
    parts.box([x,y-3.5,z], [115,7,31], pad, 2)
    parts.box([x,y-9,z], [106,5,8], frame)
    for (const s of sides) {
      parts.box([x+s*43,3,z], [7,6,47], frame, 1)
      parts.box([x+s*43,(y-6)/2,z], [6,y-10,6], frame)
    }
    return
  }
  const prone = type === 'prone'
  const direction = prone ? 1 : -1
  const pitch = -direction * incline * rad
  const hinge = Math.max(4, Math.abs(Math.sin(pitch))*10)
  const back = type !== 'seat' && type !== 'preacher'
  const padLength = prone ? 53-hinge : short ? 41 : 85
  const length = back ? hinge + padLength*Math.cos(pitch) : 16
  const rear = z + direction * (prone ? 19 : Math.max(length*.73, back ? 35 : 17))
  const front = z - direction * (prone ? 37 : 20)

  // Cross feet with non-slip end caps, central rail and telescoping seat post.
  for (const end of [front, rear]) {
    parts.box([x,3,end], [47,4,6], frame)
    for (const s of sides) parts.box([x+s*22,3,end], [5,6,7], rubber, 1)
  }
  parts.box([x,6,(rear+front)/2], [6,6,Math.abs(rear-front)+4], frame)
  parts.box([x,(y+2)/2,z], [6,y-14,6], frame)
  parts.box([x,y-9,z], [10,4,28], frame)
  parts.shaft(x, 9, 2.3, gold, y-16, z)

  const cushion = (distance: number, depth: number, width: number, angle: number, start: number) => {
    function center(offset: number): Vec {
      return [x, y - offset*Math.cos(angle) - distance*Math.sin(angle),
        z + start + distance*Math.cos(angle) - offset*Math.sin(angle)]
    }
    parts.box(center(3.4), [width,6.8,depth], pad, 2.3, angle)
    parts.box(center(6.7), [width-1,1.6,depth-1], rubber, .75, angle)
    parts.box(center(9), [7,4,depth-6], frame, 0, angle)
    return center(10)
  }
  const seatEnd = back ? hinge : 14
  const seatStart = prone ? (incline ? 12 : 45) : 27
  cushion(direction*(seatEnd-seatStart)/2, seatEnd+seatStart, 31, 0, 0)
  if (back) {
    const support = cushion(direction*padLength/2, padLength, 29, pitch, direction*(hinge+1))
    parts.rod([x,8,rear], support, 2.6, frame)
    parts.shaft(x, 9, 2.2, gold, support[1], support[2])
  }
  if (type === 'preacher') {
    parts.rod([x,6,front], [x,y+37,z+24], 3.4, frame)
    parts.box([x,y+37,z+24], [52,8,40], pad, 2.3, .74)
  }
}

// A straight pushdown bar and a wider lat bar with swept ends.
function cableBar(half: number, bend: number) {
  const parts = new Parts()
  parts.shaft(0, (half-8)*2, 1.45, steel, bend)
  for (const s of sides) {
    const end = s*(half+9)
    parts.rod([s*(half-8),bend,0], [end,-bend,0], 1.85, rubber)
    parts.shaft(end, 1.4, 2.3, gold, -bend)
  }
  parts.shaft(0, 4, 2.8, frame, bend)
  return parts.geometry()
}

function midpoint(target: Vector3, a: Vec, b: Vec) {
  target.set((a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2)
}

// Assembly helpers are scoped to one preview. All paths below share the
// same material, static draw, update loop and geometry lifetime.
function assembly(motion: Motion) {
  const group = new Group(), material = finish()
  const meshes = new Set<BufferGeometry>()
  const frameParts = new Parts()
  const animate: ((p: Pose) => void)[] = []
  const direction = new Vector3()
  const { hold } = motion
  const rest = motion.sample(0,0)
  const halfWidth = Math.abs(rest.hands[0][0]-rest.hands[1][0])/2
  const single = hold === 'left' || hold === 'right'
  const index = hold === 'right' ? 1 : 0
  const active: (0 | 1)[] = single ? [index] : [0,1]

  function unit(geometry: BufferGeometry) {
    const mesh = new Mesh(geometry, material)
    meshes.add(geometry)
    group.add(mesh)
    return mesh
  }

  // Dynamic rods, pivots and cables share one transform rule. Scale the long
  // axis only, preserving diameter at every point in the movement.
  function link(radius: number, color: number) {
    const rod = new Parts()
    rod.rod([0,0,0], [0,1,0], radius, color)
    const mesh = unit(rod.geometry())
    return (start: Vec, end: Vector3) => {
      mesh.position.fromArray(start)
      direction.subVectors(end, mesh.position)
      mesh.scale.y = Math.max(.001, direction.length())
      mesh.quaternion.setFromUnitVectors(up, direction.normalize())
    }
  }

  function hand(mesh: Mesh, p: Pose, i: 0 | 1) {
    mesh.position.fromArray(p.hands[i])
    mesh.rotation.y = -p.grip[i]*rad
  }

  function betweenHands(mesh: Mesh, p: Pose) {
    if (single) return hand(mesh, p, index)
    midpoint(mesh.position, p.hands[0], p.hands[1])
    direction.fromArray(p.hands[0]).sub(mesh.position).normalize()
    mesh.quaternion.setFromUnitVectors(across, direction)
  }

  function start() {
    if (frameParts.indices.length) unit(frameParts.geometry())
    return {
      group,
      update(p: Pose) {
        for (const move of animate) move(p)
      },
      dispose() {
        group.clear()
        for (const geometry of meshes) geometry.dispose()
        material.dispose()
      },
    }
  }

  return { motion, rest, active, single, index, halfWidth, frameParts, animate, unit, link, hand, betweenHands, start } as const
}

type Assembly = ReturnType<typeof assembly>

function supports(parts: Assembly) {
  const { motion, frameParts, rest } = parts
  if (motion.tool === 'dumbbell' && rest.weight && rest.weight[1] < 10) fixedHandles(parts)
  if (motion.bench) {
    bench(frameParts, motion.bench)
    const [x,y,z] = motion.bench.seat
    const [,ay,az] = rest.ankles[0]
    if (!motion.machine && ay > 20 && az > z+50) {
      frameParts.rod([x,y-9,z+11], [x,ay-9,az], 2.6, frame)
      frameParts.shaft(x, 48, 2.1, steel, ay-9, az)
      for (const s of sides) frameParts.shaft(x+s*14, 18, 5, pad, ay-9, az)
    }
  }
  if (motion.block) {
    const { center, size } = motion.block
    const [x,y,z] = center, [w,h,d] = size
    const row = motion.tool === 'cable' && rest.hip[1] < 70 && d > 42
    // Tall padded supports use an open frame, so the camera can also see
    // the far leg. Keep solid platforms for step-ups and raised deadlifts.
    if (row || (motion.tool === 'dumbbell' && h > 40 && w > 20)) {
      frameParts.box([x,y+h/2-3,z], [w,6,d], pad, 2)
      frameParts.box([x,y+h/2-8,z], [6,5,d-6], frame)
      for (const s of sides) {
        frameParts.box([x,y-3,z+s*d*.34], [6,h-8,6], frame)
        frameParts.box([x,3,z+s*d*.34], [w+8,6,7], frame, 1)
      }
      if (row) {
        const [,ay,az] = rest.ankles[0]
        frameParts.box([0,ay-1,az+10], [55,4,30], rubber, 1, -.82)
        frameParts.box([0,3,az/2], [6,5,az], frame)
      }
    } else {
      frameParts.box(center, size, frame, 1.5)
      frameParts.box([x,y+h/2-.5,z], [w,1,d], rubber)
    }
  }
  if (motion.ball) {
    frameParts.add(new SphereGeometry(25, 28, 18), pad, motion.ball)
    for (let i=-3; i<=3; i++) {
      frameParts.add(new TorusGeometry(Math.sqrt(625-(i*6)**2), .3, 5, 32).rotateX(Math.PI/2),
        frame, [motion.ball[0],motion.ball[1]+i*6,motion.ball[2]])
    }
  }
}

function weights({ motion, rest, active, single, index, halfWidth, frameParts, animate, unit, link, betweenHands }: Assembly) {
  const { tool, hold, anchors } = motion
  if (tool === 'barbell' || tool === 'ez' || tool === 'trap') {
    const smith = motion.machine === 'smith'
    const bar = unit(tool === 'trap' ? trapBar(halfWidth) : tool === 'ez' ? curlBar() : barbell(smith))
    animate.push(p => betweenHands(bar, p))
    if (smith) {
      const z = rest.hands[0][2]
      const height = Math.max(rest.hands[0][1], motion.sample(1,.5).hands[0][1])+17
      for (const s of sides) {
        frameParts.rod([s*56,3,z], [s*56,height,z], 2.2, steel)
        frameParts.box([s*56,3,z], [8,6,68], frame, 1)
      }
      frameParts.box([0,height,z], [120,6,7], frame)
    }
  }
  if (tool === 'dumbbell' || tool === 'kettlebell') {
    const geometry = tool === 'dumbbell' ? dumbbell() : kettle()
    for (const i of hold === 'shared' ? [index] as const : active) {
      const weight = unit(geometry)
      animate.push(p => {
        if (hold === 'shared') midpoint(weight.position, p.hands[0], p.hands[1])
        else weight.position.fromArray(p.hands[i])
        if (p.weight) weight.position.fromArray(p.weight)
        if (tool === 'kettlebell') {
          // A racked bell rests against the outside of the forearm. A swing,
          // clean or inverted lift can specify its own path around the grip.
          const rack = p.tilt < -80 ? 1 : Math.max(0, Math.min(1, (weight.position.y-p.hip[1]-23)/28))
          const swivel = hold === 'shared' || p.bellTilt != null ? 0 : rack * (i ? -.74 : .74)
          weight.rotation.set(-(p.bellTilt ?? 0)*rad, -p.grip[i]*rad, swivel, 'ZXY')
        } else if (motion.vertical) {
          weight.rotation.z = Math.PI/2
          if (hold === 'shared' && !p.weight) weight.position.y -= 10
        } else weight.rotation.set(0,-p.grip[i]*rad,(p.roll?.[i] ?? 0)*rad,'YXZ')
      })
    }
  }
  if (tool === 'plate' || rest.plateX != null) {
    const disk = unit(loosePlate())
    animate.push(p => {
      if (p.plateX != null) {
        disk.position.set(p.plateX,2,6)
        disk.rotation.x = Math.PI/2
      } else {
        betweenHands(disk,p)
        if (halfWidth < 5) disk.rotateY(Math.PI/2)
        else if (rest.tilt < -68) disk.rotateX(-Math.PI/2)
        if (p.weight) disk.position.fromArray(p.weight)
      }
    })
  }
  if (tool === 'board') {
    const board = new Parts()
    board.add(new CylinderGeometry(31,31,3,32), rubber, [0,-1.5,0])
    board.add(new CylinderGeometry(31.1,31.1,.6,32), gold, [0,-2,0])
    board.add(new SphereGeometry(13,20,10).scale(1,.55,1), frame, [0,-3,0])
    const balance = unit(board.geometry())
    balance.position.y = 10
    animate.push(p => { balance.rotation.z = p.lean*rad })
  }
  if (tool === 'landmine' && anchors) {
    const base = anchors[0]
    frameParts.box([base[0],base[1]/2,base[2]], [26,base[1],26], rubber, 2)
    frameParts.shaft(base[0], 14, 4, frame, base[1], base[2])
    const head = new Parts()
    const reversed = base[2] < 0
    head.shaft(reversed ? 5 : -15, 52, 2.4, steel)
    plate(head, reversed ? 21 : -21, 19, 6)
    head.shaft(reversed ? 26 : -16, 2, 3.6, gold)
    if (!single && halfWidth > 5) {
      head.rod([0,0,-halfWidth], [0,0,halfWidth], 1.7, frame)
      if (reversed) for (const s of sides) head.shaft(0,15,1.8,rubber,0,s*halfWidth)
    }
    const tip = unit(head.geometry())
    const shaft = link(1.5, steel)
    const origin = new Vector3(...base)
    const direction = new Vector3(), lateral = new Vector3(), normal = new Vector3(), rotation = new Matrix4()
    animate.push(p => {
      if (single) tip.position.fromArray(p.hands[index])
      else midpoint(tip.position, p.hands[0], p.hands[1])
      direction.subVectors(tip.position,origin).normalize()
      // Keep the T handle level even as the loaded shaft pitches up.
      normal.crossVectors(across,direction).normalize()
      lateral.crossVectors(direction,normal)
      tip.quaternion.setFromRotationMatrix(rotation.makeBasis(direction,normal,lateral))
      shaft(base,tip.position)
    })
  }
}

function cables({ motion, rest, active, halfWidth, frameParts, animate, unit, link, hand, betweenHands }: Assembly) {
  const { hold, attachment } = motion
  const anchors = motion.anchors ?? mirror(54,6,75)
  const center = attachment === 'bar' || attachment === 'rope' || hold === 'shared'
  const joint = new Vector3()
  for (const i of center ? [0] as const : active) {
    const [x,y,z] = anchors[i]
    if (i === 1 && active.length === 2 && anchors[0].every((v,k) => v === anchors[1][k])) continue
    frameParts.shaft(x, 3, 4.5, rubber, y, z)
    frameParts.shaft(x, 4, 1.8, gold, y, z)
  }
  if (motion.bench?.pad === 'seat' && anchors[0][1] > 170) {
    const [x,y,z] = motion.bench.seat
    frameParts.rod([x,y-6,z+17], [x,y+24,z+29], 2.4, frame)
    frameParts.shaft(x, 53, 2.1, frame, y+24, z+29)
    for (const s of sides) frameParts.shaft(x+s*14, 21, 5.8, pad, y+24, z+29)
  }
  if (attachment === 'bar') {
    const half = Math.max(12, halfWidth)
    const bend = half > 32 ? 5 : 0
    const bar = unit(cableBar(half, bend))
    const cable = link(.57, steel)
    animate.push(p => {
      betweenHands(bar, p)
      joint.set(0,bend,0).applyQuaternion(bar.quaternion).add(bar.position)
      cable(anchors[0], joint)
    })
    return
  }
  if (attachment === 'ankle') {
    if (active.length === 1) {
      for (const [x,y,z] of rest.hands) {
        frameParts.rod([x,2,z], [x,y+14,z], 2.1, frame)
        frameParts.rod([x,y-9,z], [x,y+9,z], 2.35, rubber)
      }
    }
    for (const i of active) {
      const cuff = new Parts()
      cuff.add(new CylinderGeometry(5,5,6,14), pad, [0,2,0])
      const strap = unit(cuff.geometry()), cable = link(.57, steel)
      animate.push(p => {
        strap.position.fromArray(p.ankles[i])
        strap.rotation.x = p.feet[i]*rad
        cable(anchors[i], strap.position)
      })
    }
    return
  }
  if (center) {
    // A rope (or rigid V handle) splits at a single swivel. Track that joint
    // from the solved grips, so neither end floats during triceps extensions.
    const origin = new Vector3(...anchors[0]), midpointOfHands = new Vector3()
    const rope = attachment === 'rope'
    const swivel: Vec = [0,0,0]
    const cable = link(.57, steel)
    animate.push(p => {
      midpoint(midpointOfHands,p.hands[0],p.hands[1])
      joint.subVectors(origin,midpointOfHands)
      const reach = Math.min(rope ? 24 : 11, joint.length()*.8)
      joint.normalize().multiplyScalar(reach).add(midpointOfHands).toArray(swivel)
      cable(anchors[0],joint)
    })
    for (const i of active) {
      const branch = link(1.65, rope ? pad : steel)
      const ends = new Parts()
      ends.add(new SphereGeometry(rope ? 3.6 : 2.3,10,7), rope ? rubber : gold, [0,0,0])
      const cap = unit(ends.geometry())
      animate.push(p => {
        cap.position.fromArray(p.hands[i])
        cap.position.lerp(joint,-.22)
        branch(swivel,cap.position)
      })
    }
    return
  }
  const handle = grip()
  for (const i of active) {
    const gripMesh = unit(handle)
    const cord = link(motion.tool === 'band' ? 1.2 : .57, motion.tool === 'band' ? gold : steel)
    animate.push(p => {
      hand(gripMesh,p,i)
      cord(anchors[i],gripMesh.position)
    })
  }
}

function grip() {
  const parts = new Parts()
  parts.shaft(0, 14, 1.7, rubber)
  for (const s of sides) parts.shaft(s*7, 1.6, 2.1, gold)
  return parts.geometry()
}

// Send the hand's oscillation down a tapered wave. Reuse the same two tubes
// and rewrite only the surface coordinates and normals as the wave passes.
function battleRopes({ motion, frameParts, animate, unit }: Assembly) {
  const anchors = motion.anchors ?? mirror(0,5,220)
  const rings = 48, sides = 7
  const [x,y,z] = anchors[0]
  frameParts.shaft(x, 24, 5, frame, y, z)
  for (const i of [0,1] as const) {
    const parts = new Parts()
    parts.add(new CylinderGeometry(2,2,1,sides,rings,true), pad, [0,0,0])
    const tube = unit(parts.geometry())
    tube.frustumCulled = false
    const position = tube.geometry.getAttribute('position') as Float32BufferAttribute
    const normal = tube.geometry.getAttribute('normal') as Float32BufferAttribute
    position.setUsage(DynamicDrawUsage)
    normal.setUsage(DynamicDrawUsage)
    const circle = Array.from({length:sides+1}, (_,j) => {
      const a = j*2*Math.PI/sides
      return new Vector2(Math.sin(a),Math.cos(a))
    })
    const heights = new Float32Array(rings+1)
    const [ax,ay,az] = anchors[i]
    animate.push(p => {
      const [hx,hy,hz] = p.hands[i]
      const phase = Math.atan2((p.hands[0][1]-107)/31, p.twist/4) + i*Math.PI
      for (let j=0; j<=rings; j++) {
        const u = j/rings, fade = (1-u)**1.4
        const pulse = 31*(Math.sin(phase-u*12)-Math.sin(phase))
        heights[j] = Math.max(2.1,ay + fade*(hy-ay+pulse))
      }
      for (let j=0; j<=rings; j++) {
        const u = j/rings, left = Math.max(0,j-1), right = Math.min(rings,j+1)
        const dy = heights[right]!-heights[left]!, dz = (right-left)*(az-hz)/rings
        const length = Math.max(.01,Math.hypot(dy,dz))
        for (let k=0; k<=sides; k++) {
          const vertex = j*(sides+1)+k, c = circle[k]!
          const ny = c.y*dz/length, nz = -c.y*dy/length
          position.setXYZ(vertex, hx+(ax-hx)*u + c.x*2, heights[j]! + ny*2, hz+(az-hz)*u + nz*2)
          normal.setXYZ(vertex,c.x,ny,nz)
        }
      }
      position.needsUpdate = true
      normal.needsUpdate = true
    })
  }
}

function weightedSled({ motion, rest, animate, unit, link, hand }: Assembly) {
  const [x,y,z] = motion.anchors?.[0] ?? [0,5,195]
  const body = new Parts()
  body.box([0,0,23], [53,5,42], frame, 1)
  for (const s of sides) body.box([s*24,-2,24], [7,5,62], rubber, 1.5)
  body.rod([0,0,23], [0,44,23], 2.5, steel)
  for (let j=0; j<3; j++) body.add(new CylinderGeometry(19,19,6,24), rubber, [0,6+j*6.4,23])
  const sled = unit(body.geometry())
  const hitch: Vec = [x,y,z]
  animate.push(p => {
    hitch[2] = z + p.hands[0][2]-rest.hands[0][2]
    sled.position.fromArray(hitch)
  })
  const handle = grip()
  for (const i of [0,1] as const) {
    const strap = link(.98,frame), gripMesh = unit(handle)
    animate.push(p => {
      hand(gripMesh,p,i)
      strap(hitch,gripMesh.position)
    })
  }
}

function pivot(parts: Parts, point: Vec) {
  const [x,y,z] = point
  parts.rod([x,3,z], point, 3, frame)
  parts.box([x,3,z], [9,6,46], frame, 1)
  parts.shaft(x, 7, 5, rubber, y, z)
  parts.shaft(x, 8, 2.5, gold, y, z)
}

function fixedHandles({ rest, frameParts }: Assembly) {
  for (const [x,y,z] of rest.hands) {
    const base: Vec = z > 50 ? [x,3,z-8] : [0,y-15,0]
    frameParts.rod(base, [x,y,z-8], 1.6, frame)
    frameParts.rod([x,y,z-8], [x,y,z+8], 1.8, rubber)
  }
}

function kneeMachine({ motion, rest, frameParts, animate, unit, link, single, index }: Assembly) {
  const sign = index ? -1 : 1
  const rollers = new Parts()
  const edge = single ? sign*16 : 26
  if (single) {
    rollers.shaft(edge/2, 18, 2, steel)
    rollers.shaft(0, 18, 6, pad)
  } else {
    rollers.shaft(0, 52, 2, steel)
    for (const s of sides) rollers.shaft(s*12, 18, 6, pad)
  }
  rollers.shaft(edge, 2, 2.7, gold)
  const roller = unit(rollers.geometry())
  const knee = motion.anchors?.[index] ?? [0, rest.hip[1], 44]
  const hub: Vec = [sign*26,knee[1],knee[2]]
  const arm = link(2.1, frame)
  const end = new Vector3()
  const contact = motion.machine === 'legExtension' ? 9 : -9
  pivot(frameParts,hub)
  animate.push(p => {
    if (single) roller.position.fromArray(p.ankles[index])
    else midpoint(roller.position, p.ankles[0], p.ankles[1])
    // Offset towards the knee, then along the front or back shin normal.
    const dy = roller.position.y-hub[1], dz = roller.position.z-hub[2]
    const length = Math.max(1, Math.hypot(dy,dz))
    roller.position.y += (dz*contact-dy*6)/length
    roller.position.z -= (dy*contact+dz*6)/length
    end.copy(roller.position).x += edge
    arm(hub,end)
  })
}

function legPress({ rest, frameParts, animate, unit }: Assembly) {
  const plate = new Parts()
  plate.box([0,0,0], [65,39,5], rubber, 2)
  for (let i=-3; i<=3; i++) plate.box([0,i*5,-2.6], [61,1,.6], frame)
  const pitch = rest.tilt*rad
  for (const s of sides) {
    const base = local(rest, s*35, 6, 38), top = local(rest, s*35, 6, 109)
    frameParts.rod(base,top,1.9,steel)
    for (const [x,y,z] of [base,top]) {
      frameParts.rod([x,3,z], [x,y,z], 2.5, frame)
      frameParts.box([x,3,z], [9,6,14], frame)
    }
    plate.box([s*35,0,0], [8,9,15], frame, 1)
  }
  const sled = unit(plate.geometry())
  sled.rotation.x = pitch
  animate.push(p => {
    midpoint(sled.position,p.ankles[0],p.ankles[1])
    // In calf presses the toe stays on the plate while the heel pivots.
    const delta = p.feet[0]*rad-pitch + Math.PI/2
    const offset = 2.6 + 9*Math.cos(delta) + 15*Math.sin(delta)
    sled.position.y += 6*Math.cos(pitch)-offset*Math.sin(pitch)
    sled.position.z += 6*Math.sin(pitch)+offset*Math.cos(pitch)
  })
}

function thighMachine({ rest, animate, unit, link }: Assembly) {
  const inward = rest.ankles[0][0] > 20
  for (const i of [0,1] as const) {
    const s = i ? -1 : 1
    const pads = new Parts()
    const side = s*(inward ? -8 : 10)
    pads.box([side,39,-6], [5,18,22], pad, 2)
    pads.box([side,19,-6], [4,36,4], frame)
    pads.box([0,-10,6], [18,3,25], rubber, 1)
    pads.rod([side,5,-6], [side,-10,1], 2, frame)
    const brace = unit(pads.geometry())
    const arm = link(2.1,frame)
    const origin: Vec = [s*8,19,0], end = new Vector3()
    animate.push(p => {
      brace.position.fromArray(p.ankles[i])
      brace.rotation.y = (p.toes?.[i] ?? 0)*rad
      end.set(side,2,-6).applyQuaternion(brace.quaternion).add(brace.position)
      arm(origin,end)
    })
  }
}

function shoulderSled({ rest, motion, frameParts, unit, animate }: Assembly) {
  const hack = motion.machine === 'hack'
  if (hack) {
    const foot = new Vector3(0,-12,7).applyAxisAngle(across,rest.tilt*rad)
    frameParts.box([0,foot.y+rest.ankles[0][1],foot.z], [76,6,38], rubber, 2, rest.tilt*rad)
  }
  const carriage = new Parts()
  if (hack) carriage.box([0,27,-11], [34,66,5], pad, 2)
  carriage.box([0,56,-14], [56,7,6], frame)
  const handleY = hack ? 48 : rest.hands[0][1]-rest.hip[1]
  for (const s of sides) {
    carriage.box([s*19,57,0], [12,8,35], pad, 2)
    carriage.rod([s*22,57,10], [s*27,handleY,17], 1.7, frame)
    carriage.shaft(s*27, 14, 1.8, rubber, handleY, 17)
    const start = local(rest,s*25,hack ? -36 : -85,-15), end = local(rest,s*25,78,-15)
    start[1] = Math.max(3,start[1])
    frameParts.rod(start,end,2,steel)
    for (const [x,y,z] of [start,end]) {
      if (y > 2 && (hack || y < 100)) {
        frameParts.rod([x,2,z], [x,y,z], 2.5, frame)
        frameParts.box([x,3,z], [9,6,31], frame)
      }
    }
  }
  const pads = unit(carriage.geometry())
  animate.push(p => {
    pads.position.fromArray(p.hip)
    pads.position.y += p.shrug
    pads.rotation.x = p.tilt*rad
  })
}

// Two independent arms follow the grip paths. A motion can specify exact
// pivots for its station or use the conventional seat-relative placement.
function leverMachine({ motion, rest, frameParts, animate, unit, link, active, hand }: Assembly) {
  const { machine } = motion
  const y = rest.hip[1]
  const hubs = motion.anchors ?? (
    machine === 'lever' ? mirror(38,23,76) :
    machine === 'curl' ? mirror(37,y+30,36) :
    machine === 'dip' ? mirror(39,y+12,-36) :
    machine === 'calf' ? mirror(34,28,72) :
    machine === 'crunch' ? mirror(34,y+27,-7) :
    machine === 'row' ? mirror(35,y+65,68) :
    machine === 'fly' ? mirror(22,y+89,-6) : mirror(52,y+3,-18)
  )
  if (machine === 'fly') {
    const [x,y] = hubs[0]
    frameParts.box([0,y/2,-32], [7,y,6], frame)
    frameParts.box([0,y,-32], [x*2+6,5,6], frame)
    frameParts.box([0,3,-32], [56,6,9], frame)
  }
  if (machine === 'crunch') {
    const rollers = new Parts()
    rollers.shaft(0, 45, 2, steel)
    for (const s of sides) rollers.shaft(s*12, 17, 5, pad)
    const brace = unit(rollers.geometry())
    const arm = link(2.4,frame)
    const axle: Vec = [0,rest.hip[1]-19,16]
    animate.push(p => {
      midpoint(brace.position,p.ankles[0],p.ankles[1])
      brace.position.y -= 8
      arm(axle,brace.position)
    })
  }
  for (const i of active) {
    const s = i ? -1 : 1
    const hub = hubs[i]
    if (machine === 'fly') {
      frameParts.rod([hub[0],hub[1],-32],hub,2.8,frame)
      frameParts.shaft(hub[0],7,3.5,gold,hub[1],hub[2])
    } else pivot(frameParts,hub)
    const arm = link(2.5,frame), end = new Vector3()
    const parts = new Parts()
    parts.shaft(0, 16, 1.8, rubber)
    parts.shaft(s*8, 1.2, 2.3, gold)
    if (machine === 'calf') parts.box([0,-4,0], [18,7,24], pad, 2)
    const grip = unit(parts.geometry())
    animate.push(p => {
      hand(grip,p,i)
      end.set(s*8,0,0).applyQuaternion(grip.quaternion).add(grip.position)
      arm(hub,end)
    })
  }
}

function machines(parts: Assembly) {
  const type = parts.motion.machine
  if (type === 'smith') return
  if (type === 'legCurl' || type === 'legExtension' || type === 'legPress' || type === 'thigh') {
    fixedHandles(parts)
    if (type === 'thigh') thighMachine(parts)
    else if (type === 'legPress') legPress(parts)
    else kneeMachine(parts)
  } else if (type === 'hack' || (type === 'calf' && !parts.motion.bench)) shoulderSled(parts)
  else leverMachine(parts)
}

export function createEquipment(motion: Motion) {
  const parts = assembly(motion)
  supports(parts)
  weights(parts)
  if (motion.tool === 'cable' || motion.tool === 'band') cables(parts)
  if (motion.tool === 'ropes') battleRopes(parts)
  if (motion.tool === 'sled') weightedSled(parts)
  if (motion.machine) machines(parts)
  return parts.start()
}
