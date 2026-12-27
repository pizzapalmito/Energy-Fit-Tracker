import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from 'three'
import type { AnatomicalSide, AnatomyBody } from './muscleMapData'

// Cross sections measured downwards from the crown. Positive x is anatomical left,
// positive z faces the viewer. Each muscle follows its underlying volume, including
// at the sides and back, so the same triangles can be lit, colored and picked.
type Ring = [height: number, centerX: number, radiusX: number, depth: number, centerZ: number]
type Band = [height: number, startDegrees: number, endDegrees: number, relief: number]
type Profile = Ring[] | Band[]
interface Surface {
  limb?: 'arm' | 'leg'
  first: number
  end: number
  side: AnatomicalSide
  muscleId?: string
}

function interpolate(profile: Profile, y: number, column: number) {
  let i = 0
  while (i < profile.length - 2 && y > profile[i + 1]![0]) i++
  const a = profile[i]!
  const b = profile[i + 1]!
  const span = b[0] - a[0]
  const t = Math.max(0, Math.min(1, (y - a[0]) / span))
  const before = profile[i - 1] ?? a
  const after = profile[i + 2] ?? b
  const da = (b[column]! - before[column]!) * span / (b[0] - before[0])
  const db = (after[column]! - a[column]!) * span / (after[0] - a[0])
  return a[column]! + (b[column]! - a[column]!) * t * t * (3 - 2 * t)
    + t * (1 - t) * ((1 - t) * da - t * db)
}

// Model facial planes in the surface itself so the profile survives a turn.
function faceRelief(x: number, y: number) {
  const a = Math.abs(x)
  const plane = (cx: number, cy: number, w: number, h: number) =>
    Math.exp(-(((a - cx) / w) ** 2 + ((y - cy) / h) ** 2))
  const eyes = -.89 * plane(3.1,11.1,2.2,1.14) + .46 * plane(3.1,11.2,1.47,.57)
    - .28 * plane(3.1,11.45,1.2,.24) + .58 * plane(3.15,9.95,2.05,.55)
  const nose = 1.27 * plane(0,13,.88,2.65) + 1.23 * plane(0,14.65,.94,.84)
    + .68 * plane(1.04,14.95,.57,.62) - .46 * plane(.79,15.34,.43,.24)
  const mouth = .56 * plane(.65,16.95,1.52,.46) - .35 * plane(.35,17.38,2.05,.21)
    + .6 * plane(0,17.86,1.72,.42) + .64 * plane(0,19.95,2.15,1.13)
  return eyes + nose + mouth + .58 * plane(4.1,12.93,1.95,1.42)
    - .45 * plane(4.4,16.15,1.27,1.85) + .28 * plane(1.6,16,1.95,1.55)
}

// Transverse fiber coordinate, distance along the bundle and tendon weight.
// Broad muscles fan out across the body. Limb bundles run along the limb.
function fiberPath(id: string, u: number, v: number, outside: number, span: number) {
  const curve = Math.sin(v * Math.PI)
  const arc = Math.sin(outside * Math.PI)
  switch (id) {
    case 'chest': return [(v + .09 * arc + (v - .4) * outside * .72) * 17, outside, outside ** 4]
    case 'glutes': return [(v - .035 * arc - .49 * outside) * 17, outside, outside ** 5]
    case 'middle-back': return [(v - .12 * arc - .28 * outside) * 12, outside, outside ** 3]
    case 'lats': return [(v + .66 * outside + .12 * arc) * 16, outside, .22 * outside ** 3]
    case 'traps': return [(v + (v - .48) * .47 * outside + .068 * arc) * 22, outside, .3 * outside ** 3]
    case 'abdominals': return span > 18
      ? [(outside + .55 * v + .09 * curve) * 11, v, v ** 3]
      : [(outside + .06 * curve) * 6, v, .5 * (2 * v - 1) ** 4]
    case 'lower-back': return [(outside - .18 * curve) * 8, v, .35 * v]
    default: {
      const taper = id === 'forearms' || id === 'calves' ? 2 : 4
      const spread = id === 'quadriceps' || id === 'hamstrings' ? 11 : 7
      return [spread * (u + (u - .42) * curve * .24), v, v ** taper + .4 * (1 - v) ** 4]
    }
  }
}

export function createAnatomy(body: AnatomyBody) {
  const female = body === 'female'
  const vertices: number[] = []
  const indices: number[] = []
  const fibers: number[] = []
  const shade: number[] = []
  const surfaces: Surface[] = []
  const radians = Math.PI / 180
  const strength = female ? .68 : .92

  // Merge the closed loops and raised muscle patches into a single indexed draw.
  function volume(rings: Ring[], mirror = 1, segments = 28, rows = 32, limb?: Surface['limb']) {
    function surface(bands: Band[] | undefined, muscleId: string | undefined, count: number, steps: number, direction = mirror) {
      const first = shade.length
      const path = bands ?? rings
      const y0 = path[0]![0]
      const span = path[path.length - 1]![0] - y0
      const stride = bands ? count + 1 : count
      for (let j = 0; j <= steps; j++) {
        const v = j / steps
        const y = y0 + span * v
        const from = bands ? interpolate(bands, y, 1) : 0
        const to = bands ? interpolate(bands, y, 2) : 360
        const rise = bands ? interpolate(bands, y, 3) : 0
        for (let i = 0; i < stride; i++) {
          const u = i / count
          const angle = radians * (from + (to - from) * u)
          const crest = Math.sin(Math.PI * u)
          // Sloping attachments follow the rib cage and pelvis, instead of
          // ending at a horizontal cross section.
          const lateral = direction > 0 || !bands || rings !== torso ? u : 1 - u
          let height = y
          if (muscleId === 'chest') height += (female ? 2.5 : 2.04) * crest * v - (female ? 3.7 : 4.8) * lateral ** 2 * v
            + (1 - lateral) ** 2 * (1.9 - 3.2 * v)
          if (muscleId === 'abdominals') {
            height += span > 18 ? -2.8 * lateral : (lateral - .5) * (1.3 * Math.cos(y * .38) - .25) - .55 * crest
            height += direction * .28 * Math.sin(y * .49)
          }
          if (muscleId === 'glutes') height += (2.13 * lateral + 1.42 * crest) * v
          if (muscleId === 'neck') height += (.45 * crest - 1.4 * lateral * lateral) * v
          if (muscleId === 'traps') height -= 1.45 * crest * Math.sin(v * Math.PI)
          if (muscleId === 'lats') height -= 3 * crest * v
          if (muscleId === 'quadriceps') height += 1.25 * crest * v
          if (muscleId === 'hamstrings') height -= 2 * crest * (1 - v)
          // The gluteal surface spans the two thigh roots past the pelvis.
          const support = muscleId === 'glutes' ? pelvis : rings
          const cx = interpolate(support, height, 1)
          const rx = interpolate(support, height, 2)
          const rz = interpolate(support, height, 3)
          const cz = interpolate(support, height, 4)
          const h = bands ? .045 + rise * Math.pow(crest, .84) : 0
          const outward = muscleId === 'glutes' ? .23 * h : h
          let x = mirror * (cx + (rx + outward) * Math.sin(angle))
          let z = cz + (rz + h) * Math.cos(angle)
          if (height > 25 && height < 35 && z > 2 && rings === torso) {
            const clavicle = 31.65 - .68 * Math.sin(.24 * Math.abs(x))
            z += .66 * Math.exp(-(((height - clavicle) / .78) ** 2)) * Math.min(1, x * x / 6)
          }
          if (rings === head && z > 3) z += faceRelief(x, y) * (female ? .83 : 1)
          if (y > 122 && y < 139 && z > 2) {
            z += Math.exp(-1 * ((x * mirror - 10.4) / 2.9) ** 2 - ((y - 129.6) / 3.6) ** 2)
          }
          if (y > 173 && rings[0]![0] < 173) x += mirror * (z - cz) * .18 * Math.min(1, (y - 173) / 4)
          vertices.push(x, 90 - height, z)
          if (muscleId) {
            const back = rings === torso && Math.abs(from + to) > 180
            fibers.push(...fiberPath(muscleId, u, v, back ? 1 - lateral : lateral, span))
          } else fibers.push(0, 0, -1)
          const edge = Math.min(1, crest * 4.4, Math.sin(Math.PI * v) * 4)
          shade.push(bands ? .28 + edge * .56 + crest * .16 : 1)
          if (i < count && j < steps) {
            const a = first + j * stride + i
            const b = i === stride - 1 ? a - i : a + 1
            if (mirror > 0) indices.push(a, a + stride, b, b, a + stride, b + stride)
            else indices.push(a, b, a + stride, b, b + stride, a + stride)
          }
        }
      }
      const side = muscleId === 'neck' ? 'center' : direction > 0 ? 'left' : 'right'
      surfaces.push({ first, end: shade.length, muscleId, side, limb })
    }
    surface(undefined, undefined, segments, rows)
    return (id: string, bands: Band[], steps = 12, width = 10, direction = mirror) => surface(bands, id, width, steps, direction)
  }

  const head: Ring[] = [
    [0,0,0,0,-1.5],[.5,0,3.18,4.22,-1.56],[1.4,0,4.95,6.13,-1.46],
    [3.6,0,6.61,8.21,-1.12],[6.5,0,7.53,9.42,-.85],[9,0,7.49,9.64,-.6],
    [10.8,0,7.08,9.38,-.64],[12.55,0,7.19,9.12,-.37],[14.8,0,6.61,8.14,.6],
    [16.65,0,female ? 5.81 : 6.15,6.37,2.42],[18.3,0,female ? 5 : 5.75,4.96,3.72],
    [20,0,female ? 3.67 : 4.35,3.12,5.32],[21.28,0,2.2,1.69,6.37],[21.72,0,.1,.25,6.9],
  ]
  volume(head, 1, 74, 60)

  const n = female ? 4.3 : 5.3
  const torso: Ring[] = [
    [13,0,n-1,4,-1], [18,0,n,5.75,-.8], [22,0,n-.25,5.65,-.7], [25.3,0,n+.5,6.15,-.6],
    ...(female ? [
      [28.4,0,11.6,7.2,-.7], [31,0,16.1,8.5,-.2], [38,0,15.6,10.3,.2],
      [46,0,14.2,10.6,.4], [54,0,13.4,9.5,.3], [63,0,11,8.4,.2],
      [68,0,11.6,8.65,0], [75,0,15.25,9.75,-.4], [83,0,17.25,10.25,-1.1],
      [88,0,14.3,8.5,-1.3], [92,0,10,6.35,-1.4], [94.5,0,0,0,-2],
    ] as Ring[] : [
      [28.6,0,14,8,-.9], [31,0,19.5,9.4,-.4], [38,0,19.6,11,0],
      [45,0,18,11.5,0], [53,0,16.7,10.8,.1], [62,0,13,9.3,.4],
      [69,0,12.95,9.4,.3], [77,0,14.75,10.1,0], [84,0,15.3,9.7,-1],
      [88,0,13,8.2,-1.1], [92,0,8,6.35,-1], [94.5,0,0,0,-1],
    ] as Ring[]),
  ]
  // The torso needs only one base. Mirror each half of the muscle layer.
  const breadth = female ? 17.55 : 16
  const pelvis: Ring[] = [
    [72,0,breadth-3.5,8.9,-.32],[78,0,breadth-1,9.91,-.95],
    [83.3,0,breadth,10.27,-1],[88.55,0,breadth+.23,10.2,-.91],[95,0,breadth,7.7,-.72],
  ]
  const trunk = volume(torso, 1, 44, 72)
  for (const sign of [1, -1]) {
    const core: typeof trunk = (id, bands, steps, width) => trunk(id, sign === 1 ? bands :
      bands.map(([y, a, b, d]) => [y, -b, -a, d]), steps, width, sign)
    volume([[9.7,7.23,.1,.2,-.4],[10.7,7.41,.73,1.53,-.42],[12.75,7.32,.74,1.67,.01],
      [14.35,7.02,.58,1.08,.25],[15.52,6.79,.25,.44,.55]], sign, 12, 10)
    core('neck', [[16,65,90,0],[20,43,81,.52],[24,24,58,.61],[27,14,36,.44],[30.8,3,11,.02]], 16, 8)
    core('neck', [[18,79,85,0],[22,59,99,.55],[25,45,93,.69],
      [27,36,90,.62],[28.6,24,81,.38],[30,14,63,.04]], 16, 7)
    core('neck', [[19,34,37,.01],[23,12,34,.39],[26,4,20,.38],[29,4,6,.01]], 10, 5)
    core('traps', [[16,130,175,.1],[22,102,178,.3],[25,86,179,.45],[27.5,81,179,.63],[30.6,69,179,.93],
      [34,115,178,1.45],[42,145,178,1.34],[54,174,178,.1]], 19)
    core('middle-back', [[32.5,94,97,.09],[35,96,117,1.15],[38,97,129,1.6],[42,119,143,1.65],[45,143,149,.04]])
    core('middle-back', [[37.5,95,98,.06],[42,93,114,1.1],[46,105,147,1.36],[49,126,158,.92],[52,154,165,.1]])
    core('lats', [[40,78,91,.15],[46,71,102,1.5],[51,73,132,1.65],[56,80,160,1.68],
      [64,85,136,1.39],[72,106,116,.1]], 16)
    core('lower-back', [[50,164,176,.12],[57,161,177,.95],[66,138,178,1.4],[73,116,177,1.41],[79,156,173,.15]])
    core('chest', female ? [[29.85,23,42,.1],[31.75,7,53,.64],[33.4,3,59,.92],[39,1.55,67,2.4],[45,2,69,4.75],
      [49,5,65,4.3],[51,10,57,2.9],[52.45,22,41,.1]] : [[29.45,22,45,.12],[31.2,6,54,.79],[33,2,59,1.52],[39,1.25,65,2.45],
      [44,1.3,65,3.3],[47,2,55,2.41],[49.5,12,37,.15]], 22, 17)
    for (const [top, bottom, start, end] of (female ?
      [[52,58.9,18,24],[59,65.4,24,23],[65.4,71,23,21],[71.1,86.7,21,4]] :
      [[49.15,56.7,18,23],[56.9,62.9,23,25],[62.9,69.8,25,24],[70,86.7,24,4]]) as Band[]) {
      core('abdominals', [[top,3,start-6,.08],[top+1.26,.88,start,.98*strength],
        [(top+bottom)/2,.74,(start+end)/2+2,1.28*strength],[bottom-1.2,1.4,end,.91*strength],[bottom,3.2,end-3,.08]], 9, 8)
    }
    for (let i = 0; i < 4; i++) {
      const y = 43.5 + 3.8 * i
      core('abdominals', [[y,63,71,.08],[y+2.1,44,73,.83],[y+5,27,56,1.1],[y+8.2,24,31,.2]], 9, 7)
    }
    core('abdominals', [[58,73,78,.08],[62,51,81,.85],[65,28,85,.9],[70,26,85,1.1],
      [75,18,55,1.18],[84,8,15,.08]], 16)
    core('abdominals', [[70,64,70,.04],[74,39,68,.6],[78,24,42,.65],[82,18,21,.03]], 8, 5)
    core('abductors', [[69,79,98,.1],[75,54,109,.85],[80,32,105,.88],[84,39,92,.59],[87,55,78,.13]])
    core('adductors', [[77,45,49,.03],[81,17,45,.9],[84,9,36,1.12],[88,6,24,1.19],[92,8,10,.02]], 11, 7)
    core('glutes', [[73,116,122,.04],[77,108,154,1.28],[81,105,175,2.91],
      [85,99,178,4.1],[89,102,178,3.68],[91,114,176,2.12],[92.65,135,166,.28]], 18, 14)

    const s = female ? 16 : 18.6
    const armScale = female ? .83 : .98
    const armRings: Ring[] = [
      [28.95,s-2,.2,.4,0], [31,s-.6,4.34,5.05,0], [36,s+.83,5.55,6.8,0], [43,s+1.85,4.67,6,.06],
      [48,s+2.55,4.41,5.51,0], [54,s+3.97,4.3,5.22,-.48], [61,s+5.59,3.4,4.27,-1.3],
      [65,s+6.6,3.4,3.9,-1.6], [70,s+8.3,4.1,4.6,-.6], [77,s+10.4,3.7,4.1,1],
      [85,s+12.7,2.6,2.9,3.2], [91,s+14.4,2.25,2.7,4.8], [93,s+14.7,2,2.4,5.2],
      [95,s+15.11,2.98,2.94,5.84], [98.4,s+15.68,3.37,2.72,6.4], [101,s+15.8,2.65,1.95,6.45],[102,s+16.1,.2,.2,6.4],
    ]
    const arm = volume(armRings.map(([y,x,r,d,z]) => [y,x,r*armScale,d*armScale,z]), sign, 24, 44, 'arm')
    arm('shoulders', [[29.42,-61,37,.1],[33,-72,32,1.46],[38,-75,39,1.86],[43,-53,50,1.42],[47,25,58,.1]])
    arm('shoulders', [[29.34,46,138,.1],[36,37,135,1.75],[42,54,129,1.5],[49,76,93,.08]])
    arm('shoulders', [[30.23,143,184,.1],[37,136,226,1.55],[42,136,242,1.25],[47,134,183,.1]])
    arm('biceps', [[42,-85,-59,.15],[47,-84,18,1.1],[53,-77,40,1.85*strength],[58,-64,39,1.56],[65,-35,-9,.08]])
    arm('biceps', [[46,20,29,.1],[51,41,80,1],[57,39,89,1.05],[62,13,59,.25],[64,4,13,.04]])
    arm('triceps', [[44,107,116,.1],[49,97,168,1.4],[53,96,172,1.6],[60,94,140,.7],[63,114,130,.1]])
    arm('triceps', [[44,234,254,.1],[49,182,259,1],[55,176,249,1.55],[60,154,225,.85],[64,182,194,.1]])
    arm('forearms', [[60,71,89,.05],[65,6,94,.8],[70,-14,73,1.33],[78,-36,44,.98],[89,-45,-17,.33],[92,-34,-29,.02]], 16)
    arm('forearms', [[65,-112,-49,.1],[69,-128,-25,1.13],[75,-137,-36,1.1],[81,-128,-51,.55],[90,-92,-80,.05]])
    arm('forearms', [[64,98,126,.1],[70,85,180,.98],[77,62,164,1.1],[84,28,135,.6],[90,22,67,.19],[92,19,26,.02]])
    arm('forearms', [[66,191,211,.1],[71,188,229,.9],[79,166,222,.85],[87,127,214,.29],[91,121,149,.01]])

    arm('forearms', [[63,2,8,.1],[67,-17,4,1.06],[73,-42,-21,1.24],[80,-58,-40,.71],[88,-72,-61,.04]], 13, 5)

    // Relaxed hands with the thumbs towards the anterior plane.
    for (let i = 0; i < 4; i++) {
      const x = s + 15.9 - (i - 1.5) * 1.47
      const z = 6.4 + (i - 1.5) * .95
      const length = [6.8,8.35,9.18,8.05][i]! * (female ? .94 : 1)
      volume([[98.75,x-.22,1,1,z],[101,x,.89,.91,z],[103,x+.34,.8,.81,z+.1],
        [100+length-.88,x+.03,.71,.75,z+.43],[100+length,x-.41,.2,.25,z+.74]], sign, 9, 11, 'arm')
    }
    volume([[93,s+14,.8,.9,6.2],[96,s+12.94,1.46,1.58,7],
      [99,s+11.19,1.05,1.16,8.03],[101,s+10.66,.82,.89,8.54],[101.75,s+10.5,.1,.1,8.8]], sign, 10, 10, 'arm')

    const hip = female ? 9 : 8.1
    const leg = volume([
      [77,hip,1,1,-1], [81,hip,6.19,6.42,-1], [86.4,hip,hip-.41,8.72,-.72],
      [92,hip+.08,hip-.44,9.55,-.7], [101.75,hip+.66,female ? 7.88 : 7.65,8.93,0],
      [112,hip+1.3,6.5,7.5,.6], [123,10,4.8,5.5,.9], [129,10.4,4.4,5,1.1],
      [132,10.5,4.2,4.7,1], [139,10.9,4.9,5.4,-.8], [145,11.3,5.1,5.9,-2.1],
      [153,11.6,4.1,4.8,-2.8], [164,12,2.7,3.4,-3.5], [170,12,3.1,3.7,-3.2],
      [173,12,3.3,4.7,-2.6], [175,12.5,3.85,7.85,.2],
      [177,13.37,4.84,10.63,2.85], [179,13.51,4.93,10.65,2.97], [180,13.51,3.62,9.67,2.88],
    ], sign, 32, 96, 'leg')
    for (let i = 0; i < 5; i++) {
      const toe = 11.69 + 1.78 * i
      const r = 1.24 - i * .116
      const z = 13.08 - i * .54
      volume([[176.92,toe,0,0,z-1.65],[177.9,toe,r,3.9,z-1.04],[179,toe,r,4.22,z-1.22],[180,toe,.48,2.5,z-.66]], sign, 8, 6, 'leg')
    }
    leg('abductors', [[80,25,84,.1],[86,28,106,.68],[91,44,110,.75],[95,77,104,.6],[102,88,96,.06]])
    leg('adductors', [[82,-35,-8,.1],[91,-89,-18,1.44],[99,-118,-26,1.39],[106,-105,-45,1.18],[116,-78,-69,.08]], 16)
    leg('quadriceps', [[81,-8,10,.1],[90,-7,34,1.2],[96,-11,38,1.63],[102,-19,32,2.07*strength],
      [112,-15,25,1.74*strength],[122,-9,15,.87],[127,1,7,.05]], 20)
    leg('quadriceps', [[91,39,48,.1],[98,36,86,1.34],[105,32,108,1.8*strength],
      [114,25,107,1.9*strength],[122,16,85,1.38],[127,23,46,.06]], 19)
    leg('quadriceps', [[99,-26,-23,.08],[109,-51,-22,1.1],[119,-77,-14,1.55*strength],
      [124,-64,-9,1.42],[128,-33,-18,.08]], 14)
    leg('quadriceps', [[86,7,13,.04],[93,-20,-9,1.6],[102,-37,-21,1.73],
      [111,-68,-54,1.38],[123,-89,-74,.14]], 18, 5)
    leg('hamstrings', [[89,106,130,.1],[94,103,174,1.5],[106,112,182,1.5],
      [116,110,178,1.15],[127,112,140,.5],[131,110,119,.1]], 20)
    leg('hamstrings', [[90,195,231,.1],[95,183,237,1.34],[102,186,237,1.15],[111,189,250,1.65],
      [119,184,259,1.3],[126,216,253,.65],[131,241,252,.05]], 18)
    leg('calves', [[132,124,153,.08],[139,92,176,1.2],[145,87,170,1.6*strength],
      [151,118,168,1.25],[160,160,172,.05]], 16)
    leg('calves', [[131,212,232,.1],[138,182,255,1.1],[144,179,264,2*strength],
      [150,177,250,1.6*strength],[159,181,196,.1]], 16)
    leg('calves', [[133,-62,-52,.1],[139,-85,-28,.54],[146,-84,-24,.9],[154,-72,-18,.76],[166,-46,-36,.06]])
    leg('calves', [[132,20,48,.1],[137,6,81,.85],[145,2,81,1],[155,3,56,.7],[168,4,17,.05]], 15)
  }

  const geometry = new BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('bundle', new Float32BufferAttribute(fibers, 3))
  const colors = new BufferAttribute(new Float32Array(vertices.length), 3)
  geometry.setAttribute('color', colors)
  geometry.computeVertexNormals()
  return { geometry, colors, shade, surfaces }
}
