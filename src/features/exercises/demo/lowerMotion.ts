import { add, mirror, pair, pose, rad, shoulder, type Pose, type Side, type Vec } from './motion'

// Time each part independently so a step can land before the descent, or a
// bell can stay overhead while the lifter recovers from a split.
export function ease(t: number, start: number, end: number) {
  const x = Math.max(0, Math.min(1, (t - start) / (end - start)))
  return x * x * (3 - 2 * x)
}

export function pulse(t: number, start: number, peak: number, release: number, end: number) {
  return ease(t, start, peak) - ease(t, release, end)
}

export function stance(width: number, turnout = 10) {
  // Allow a little knee flexion even when standing. Width is measured from
  // the midline, and the hip joints are 8.5 cm to either side of it.
  const rise = Math.sqrt(84.5 ** 2 - (width - 8.5) ** 2)
  return pose({
    hip: [0, 9 + rise, 0], ankles: mirror(width, 9, 0),
    knees: mirror(Math.tan(turnout * rad), 0, 1), toes: [turnout, -turnout],
  })
}

export function hangingGrip(p: Pose, s: Side, spread = 12): Vec {
  return add(shoulder(p, s), [s * spread, -Math.sqrt(64.5 ** 2 - spread ** 2), 0])
}

export function dumbbells(p: Pose, spread = 12) {
  p.hands = pair(s => hangingGrip(p, s, spread))
  p.grip = [90, 90]
  return p
}

// The front foot is fixed for a reverse lunge, and the rear foot for a
// forward lunge. A walking lunge uses the same stance in a tracking view.
export function stride(t: number, lead: Side, style: 'forward' | 'reverse' | 'walking', stepHeight = 0) {
  const reach = ease(t, 0, .5), depth = ease(t, .32, 1)
  const lift = 13 * Math.sin(Math.PI * reach)
  const forward = style === 'forward'
  const shift = (forward ? 37 : style === 'reverse' ? -39 : 0) * reach
  return pose({
    hip: [lead * 3 * depth, 93 + stepHeight - 13 * reach - (31 + stepHeight * .65) * depth, shift],
    tilt: 4 * reach + 5 * depth,
    ankles: pair(s => s === lead
      ? [s * 12, 9 + stepHeight + (forward ? lift : 0), shift + 39 * reach]
      : [s * 12, 9 + stepHeight * (1 - reach) + 8 * reach + (style === 'reverse' ? lift : 0), shift - 37 * reach]),
    feet: pair(s => s === lead ? 0 : 53 * reach),
  })
}
