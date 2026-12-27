import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import type { AnatomyBody } from './muscleMapData'

// The centerline uses the same crown-to-sole measurements as the muscle layer.
// The two radii allow a thin, curved blade or a flared shaft on the same mesh.
type Section = [x: number, height: number, z: number, radius: number, depth?: number]
const across = new Vector3(1, 0, 0)
const up = new Vector3(0, 1, 0)

export function createSkeleton(body: AnatomyBody): BufferGeometry {
  const female = body === 'female'
  const chest = female ? .84 : 1
  const hip = female ? 1.1 : 1
  const shoulder = female ? 16 : 18.6
  const positions: number[] = []
  const indices: number[] = []

  // Sweep oval rings along a curve, then cap the ends. The reference direction
  // keeps a rib's broad face vertical and the shoulder blade against the back.
  function bone(path: Section[], sides = 7, reference = across) {
    const first = positions.length / 3
    const centers = path.map(([x, y, z]) => new Vector3(x, 90 - y, z))
    for (let j = 0; j < path.length; j++) {
      const [, , , r, d = r] = path[j]!
      const p = centers[j]!
      const tangent = new Vector3().subVectors(centers[j + 1] ?? p, centers[j - 1] ?? p).normalize()
      const minor = new Vector3().crossVectors(tangent, reference).normalize()
      const major = new Vector3().crossVectors(minor, tangent)
      const start = first + j * sides
      for (let k = 0; k < sides; k++) {
        const angle = k * 2 * Math.PI / sides
        const v = p.clone().addScaledVector(major, r * Math.cos(angle)).addScaledVector(minor, d * Math.sin(angle))
        positions.push(v.x, v.y, v.z)
        if (j > 0) {
          const a = start + k
          const b = start + (k + 1) % sides
          indices.push(a - sides, b - sides, a, a, b - sides, b)
        }
      }
    }
    const last = positions.length / 3 - sides
    for (let k = 1; k < sides - 1; k++) {
      indices.push(first, first + k + 1, first + k, last, last + k, last + k + 1)
    }
  }

  // Cranial vault recedes beneath the brow and curves under the occiput.
  bone([[0,.95,-1.47,.69,.78],[0,1.46,-1.44,3.45,4.27],[0,2.55,-1.38,5.14,6.45],
    [0,4.14,-1.23,6.23,7.69],[0,6.6,-1.1,6.8,8.56],[0,8.35,-1.15,6.76,8.79],
    [0,9.62,-1.32,6.59,8.52],[0,11.55,-1.86,6.13,7.24],[0,13.4,-2.26,5.48,5.89],
    [0,15.37,-2.22,4.59,3.54],[0,16.82,-2.16,3.05,2.69],[0,17.64,-1.94,1.29,1.44]], 24)
  bone([[0,9.54,7.42,.69,.45],[0,10.83,7.6,.66,.63],[0,12.07,8.21,.48,.5],
    [0,13.06,8.7,.28,.36]], 9)

  // Cervical, thoracic and lumbar bodies with a gradually wider spinal canal.
  for (let i = 0; i < 24; i++) {
    const y = i < 7 ? 18.4 + 1.6 * i : i < 19 ? 30 + 2.3 * (i - 7) : 58.2 + 3.25 * (i - 19)
    const z = -2.1 - 4.9 * Math.exp(-(((y - 43) / 14) ** 2)) - Math.max(0, y - 66) * .28
    const r = .98 + .055 * i
    const h = i < 7 ? .7 : i < 19 ? 1 : 1.4
    bone([[0,y-h,z,r,.83*r],[0,y,z,.88*r,.77*r],[0,y+h,z,r,.86*r]], 8)
    bone([[-1.7*r,y,z-r,.17],[-.65*r,y,z-.8*r,.52],[0,y,z-r,.68],
      [.65*r,y,z-.8*r,.52],[1.7*r,y,z-r,.17]], 5, up)
    bone([[0,y,z-.8*r,.56],[0,y+.48*h,z-1.35*r,.44],[0,y+h,z-1.77*r,.16]], 5)
  }
  bone([[0,31,7,1.4,.5],[0,33,7.65,2.1,.8],[0,36,8.9,1.4,.55],[0,44,9.7,1.35,.62],
    [0,49,9.35,1.6,.65],[0,52,8.7,.38,.23]], 8)
  bone([[0,72,-4.2,3,2],[0,75,-5,4.4,1.7],[0,80,-7.8,3,1.4],[0,84,-8,1.35,.9],[0,87,-7.2,.36,.42]], 8)

  // Build one side, then reflect its vertices and reverse the winding once.
  const sideStart = positions.length
  const sideIndex = indices.length

  // Orbital rim, cheekbone, maxilla and mandible. The teeth are left out so
  // these remain legible with the face only a few pixels across on a phone.
  bone([[1.2,10.78,7.13,.24],[1.93,9.82,7.34,.37],[3.49,9.35,6.86,.42],
    [4.94,9.69,5.39,.3],[5.35,10.78,4.85,.26],[5.02,12.13,5.28,.36],
    [3.42,12.94,6.67,.32],[1.94,12.61,7.14,.24],[1.14,11.62,7.19,.2],
    [1.2,10.78,7.13,.21]], 7, new Vector3(0,0,1))
  bone([[5.97,12.16,.74,.33],[5.98,12.75,3.19,.61],[4.95,13.19,5.2,.59],
    [3.97,13.94,5.99,.51],[2.64,15.91,6.76,.47]], 7, up)
  bone([[.39,12.79,8.45,.18],[.71,13.9,8.18,.2],[1.29,15.15,7.77,.29],
    [1.63,16.39,7.34,1.25,.42],[1.31,17.11,7.06,1.19,.43]], 8)
  const jaw = female ? .89 : 1
  bone([[5.64*jaw,13.27,1.04,.51],[5.29*jaw,15.47,1.61,.57,.84],
    [4.71*jaw,17.89,2.93,.65,1.08],[3.58*jaw,19.08,5,.82,.76],
    [2.28*jaw,19.84,6.53,.91,.68],[.04,19.95,7.05,1.03,.65]], 8, up)
  const ribWidths = [6.6, 9.4, 11.8, 13, 14, 14.6, 14.8, 14.4, 13.7, 12.8, 11.9, 10.6]
  ribWidths.forEach((width, i) => {
    const x = width * chest
    const y = 30 + i * 2.3
    const z = -4.2 - 2.6 * Math.sin(Math.PI * i / 11)
    const back = z - 2.45
    const front = (i < 3 ? 7.55 + .68 * i : 9.65 - .14 * (i - 3)) * (female ? .94 : 1)
    const drop = 3.2 + .49 * i
    const rib: Section[] = [
      [1.15,y,z,.52], [2.8,y-.6,z-1.72,.48], [.5*x,y-.75,back,.62,.36],
      [.72*x,y-.22,back+.88,.67,.38], [.89*x,y+.23*drop,back*.68,.7,.37],
      [.98*x,y+.52*drop,back*.33,.7,.37], [x,y+.76*drop,0,.67,.38],
    ]
    if (i < 10) {
      // Lower costal cartilages converge on the arch. The final two pairs float.
      const end = 1.2 + Math.max(0, i - 6) * 1.52
      rib.push([.94*x,y+.91*drop,front*.38,.67,.38], [.8*x,y+drop,front*.69,.7,.34],
        [.61*x,y+drop-.25,front*.87,.64,.33], [(end + .61*x)/2,y+drop-1,front*.95,.56,.35],
        [end,Math.min(y+drop-1.6,49.4 + (i-6)*1.9),front,.44,.33])
    } else {
      rib.push([.95*x,y+drop,2.25,.14])
    }
    bone(rib, 6, up)
  })

  // Clavicle and scapula follow the slope of the upper ribs.
  bone([[1.45,32.4,7.2,.86],[5*chest,32.6,7.65,.76],[10*chest,31.9,6.1,.62],
    [14*chest,31,3.9,.75],[shoulder-1.3,31.6,2.1,1.1],[shoulder,32.3,.3,.84]])
  bone([[10*chest,32,-5.7,2,.42],[11.3*chest,34.6,-6.2,5.9,.52],
    [11.2*chest,37.2,-6.8,6,.48],[9.4*chest,42,-8.5,3.6,.43],
    [8.4*chest,47,-9.45,.61,.31]], 9, new Vector3(1,0,.49))
  bone([[6*chest,37.6,-9.25,.22],[11*chest,36,-8.3,.68],[15*chest,33.5,-5.8,.97],
    [shoulder,32.5,-2,1.12],[shoulder+.6,33,0,.85]], 7, up)

  // Iliac crest, acetabulum and the two branches enclosing the obturator foramen.
  bone([[8*hip,72,-3.5,1.6,.42],[7.7*hip,73.6,-3.5,4.3,.92],[8*hip,76.4,-3.25,6.2,1.28],
    [7.4*hip,79,-2,5.9,1.44],[7.4*hip,83,-1,3.35,1.68],[7.9*hip,85,-.3,2.48,1.97]],
  10, new Vector3(1,0,.62))
  bone([[8*hip,84,-.85,1.87],[6.6*hip,87,-2.2,1.58],[5*hip,91,-1.45,1.4],
    [3.4*hip,92,1,1.04],[1.77,91,4,.78],[.45,89,6.4,1.17]], 7)
  bone([[.35,88.6,6.4,1.3],[2.1*hip,87,5.7,.96],[5*hip,85.3,3.58,1.02],[8*hip,85,0,1.51]], 7, up)

  // Humerus, radius and ulna. Keep the two forearm shafts separate at the wrist.
  const arms = positions.length / 3
  const s = shoulder
  bone([[s,33.5,0,.94],[s+.3,35.5,0,2.48],[s+1,37.6,0,2.17],[s+1.5,40,0,1.35],
    [s+3,49,0,1.08],[s+5.4,60,-1.3,1.05],[s+6,62.7,-1.55,1.75,1.48],
    [s+6.3,64.4,-1.5,2.31,1.68],[s+6.5,65,-1.5,1.55,1.1]], 9)
  bone([[s+5.4,64,-2.7,1.08],[s+5.65,65.7,-2.85,1.29],[s+6.6,69,-1.8,.93],
    [s+9,76.5,.02,.74],[s+13.4,88,2.8,.55],[s+14.1,91,3.6,.86]], 7)
  bone([[s+7.9,65,-.68,1.12],[s+8,67,-.31,.79],[s+10.1,73,1.3,.71],
    [s+12.8,82,3.8,.76],[s+14.4,88.6,5.3,1.03],[s+14.5,90.9,5.7,1.24]], 7)
  bone([[s+14.5,91.7,4.9,1.25,1.58],[s+14.7,93,5.2,1.38,1.76],[s+15,94.2,5.6,1,1.72]])

  for (let i = 0; i < 4; i++) {
    const x = s + 15.9 - (i - 1.5) * 1.47
    const z = 6.4 + (i - 1.5) * .95
    bone([[s+15-(i-1.5)*.55,93.7,5.3+(z-6)*.5,.39],[x-.8,97,6.1+(z-6.4)*.62,.33],[x-.16,100,z,.45]], 5)
    bone([[x,100.4,z,.38],[x+.18,102,z,.29],[x+.2,103.8,z+.16,.33]], 5)
  }
  bone([[s+14,94,6,.6],[s+12.7,96,7,.48],[s+11.55,98.5,8,.35]], 5)

  // The femoral neck angles out from the hip. The shaft inclines back to the knee.
  const legs = positions.length / 3
  const thigh = female ? 12.7 : 11.5
  bone([[8*hip,85,-.2,1.42],[9*hip,86,-.19,2.26],[thigh-.35,88,-.62,1.83],
    [thigh,90,-.87,2.34],[thigh-.2,95,-.45,1.73],[thigh-.7,106,.28,1.43],
    [10.2,120,.49,1.54],[10.16,125,.3,2.02],[10.28,127.6,0,3.06,2.49],[10.31,129,.2,2.48,1.95]], 10)
  bone([[10.4,126.6,4,.8,.55],[10.4,128.2,4.22,1.67,.91],[10.4,131,4.34,.67,.43]])
  bone([[10.36,129.7,.22,2.86,2.31],[10.4,131,.5,3.05,2.5],[10.12,134,.85,2.02],
    [9.77,140,.35,1.4],[10,151,-1.21,1.21],[10.93,165,-2.84,1.15],
    [11,169,-3,1.63],[10.34,171,-3,1.32,1.68]], 8)
  bone([[13.21,132.5,-.4,.67],[13.62,134,-.59,.96],[13.25,141,-1.02,.6],
    [13.3,157,-2.62,.56],[13.68,170,-3.21,.87],[13.63,172,-3,.69]], 6)

  // Heel, instep, metatarsals and tapering toes.
  bone([[12,177,-6.4,1.37],[12,176.35,-4,2.4],[12,174,-1.6,2.3],
    [12.5,174.75,.7,2.31],[13,176.2,3.3,2.74,1.45]], 8)
  for (let i = 0; i < 5; i++) {
    const x = 11.69 + 1.78 * i
    const z = 14.04 - .54 * i
    bone([[13+(i-2),176.4,2.85,.56],[12+i*1.15,177,6.4,.37],[x-1.44,178,z-3.5,.46]], 5)
    bone([[x-1.16,178.31,z-3.12,.37],[x-.38,178.39,z-1.5,.32],[x,178.41,z,.24]], 5)
  }

  const offset = (positions.length - sideStart) / 3
  const end = positions.length
  for (let i = sideStart; i < end; i += 3) positions.push(-positions[i]!, positions[i + 1]!, positions[i + 2]!)
  const count = indices.length
  for (let i = sideIndex; i < count; i += 3) {
    indices.push(indices[i]! + offset, indices[i + 2]! + offset, indices[i + 1]! + offset)
  }
  const geometry = new BufferGeometry()
  geometry.userData.segments = { arms, legs, offset, end: end / 3 }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return geometry
}
