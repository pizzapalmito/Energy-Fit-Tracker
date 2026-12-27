// World units are centimeters. Y is up, Z is forward, X is anatomical left.
// A pair is [left, right]. Hands are grip centers, not fingertips.
export type Vec = [number, number, number]
export type Pair<T = Vec> = [T, T]
export type Side = 1 | -1
export type Tool = 'barbell' | 'ez' | 'dumbbell' | 'kettlebell' | 'plate' | 'cable' | 'machine' | 'landmine' | 'trap' | 'band' | 'ropes' | 'sled' | 'board' | 'none'
export interface Pose {
  hip: Vec
  tilt: number // degrees forward from vertical. Supine = -90, prone = 90
  twist: number // around spine, positive rotates chest toward anatomical left
  lean: number // lateral flexion toward anatomical left
  hands: Pair
  elbows: Pair // pole DIRECTIONS from shoulder to guide the bend
  ankles: Pair // grounded ankle Y=9
  knees: Pair // pole directions from hip
  feet: Pair<number> // pitch in world space, 0 = flat, positive = toes down
  grip: Pair<number> // horizontal handle angle in degrees from X toward Z, 90 = neutral
  shrug: number
  protraction?: number
  toes?: Pair<number>
  roll?: Pair<number>
  pelvis?: number
  weight?: Vec
  bellTilt?: number
  plateX?: number
}

export interface Motion {
  tool: Tool
  ball?: Vec
  vertical?: boolean
  hold?: 'left' | 'right' | 'shared' // default: two grips
  bench?: { seat: Vec, incline: number, pad?: 'preacher' | 'seat' | 'prone', crosswise?: boolean, short?: boolean }
  block?: { center: Vec, size: Vec }
  anchors?: Pair // fixed cable origins
  machine?: 'legExtension' | 'legCurl' | 'legPress' | 'calf' | 'thigh' | 'press' | 'row' | 'fly' | 'curl' | 'hack' | 'dip' | 'crunch' | 'smith' | 'lever'
  attachment?: 'bar' | 'rope' | 'ankle' | 'handles'
  yaw?: number // initial camera angle in degrees. 0 = front, 90 = side, 180 = back
  seconds?: number // duration of a full cycle
  sample: (rep: number, phase: number) => Pose
}

export type Library = Record<string, Motion>
export const rad = Math.PI / 180
export const pair = <T = Vec>(fn: (side: Side, index: 0 | 1) => T): Pair<T> => [fn(1, 0), fn(-1, 1)]
export const mirror = (x: number, y: number, z: number): Pair => [[x,y,z],[-x,y,z]]
export const add = (a: Vec, b: Vec): Vec => [a[0]+b[0], a[1]+b[1], a[2]+b[2]]
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const lerp = (a: Vec, b: Vec, t: number): Vec => [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
export const cycle = (phase: number) => .5 - .5 * Math.cos(phase * 2 * Math.PI)

export function pose(overrides: Partial<Pose> = {}): Pose {
  return {
    hip: [0,94,0], tilt: 0, twist: 0, lean: 0,
    hands: mirror(28,80,5), elbows: mirror(.2,0,-1),
    ankles: mirror(12,9,0), knees: mirror(.08,0,1), feet: [0,0],
    grip: [0,0], shrug: 0, ...overrides,
  }
}

// Rotate in local space, then place relative to the hip.
export function local(p: Pose, x: number, y: number, z: number): Vec {
  const t = rad * p.tilt, w = rad * p.twist, l = rad * p.lean
  const dx = x * Math.cos(w) + z * Math.sin(w)
  const dz = z * Math.cos(w) - x * Math.sin(w)
  const dy = y * Math.cos(l) - dx * Math.sin(l)
  return add(p.hip, [dx * Math.cos(l) + y * Math.sin(l), dy * Math.cos(t) - dz * Math.sin(t), dy * Math.sin(t) + dz * Math.cos(t)])
}

export const shoulder = (p: Pose, side: Side): Vec => local(p, side * 18.6, 51 + p.shrug, p.protraction ?? 0)
