import { Mesh, Raycaster, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { createAnatomy } from './anatomyGeometry'
import { muscleIds } from './muscleMapData'

const models = { male: createAnatomy('male'), female: createAnatomy('female') }

it('gives the two models distinct shoulder-to-hip proportions', () => {
  function width({ geometry, surfaces }: typeof models.male, muscle: string) {
    const positions = geometry.getAttribute('position')
    let span = 0
    for (const { first, end, muscleId } of surfaces) {
      if (muscleId !== muscle) continue
      for (let i = first; i < end; i++) span = Math.max(span, Math.abs(positions.getX(i)))
    }
    return 2 * span
  }
  expect(width(models.male, 'shoulders')).toBeGreaterThan(width(models.female, 'shoulders'))
  expect(width(models.male, 'glutes')).toBeLessThan(width(models.female, 'glutes'))
})

describe.each(['male', 'female'] as const)('%s anatomy', (body) => {
  const { geometry, surfaces, shade } = models[body]

  it('has finite vertex data and stays within the mobile geometry budget', () => {
    const count = geometry.getAttribute('position').count
    expect(count).toBeLessThan(65_535)
    for (const attribute of Object.values(geometry.attributes)) {
      expect(attribute.count).toBe(count)
      expect(attribute.array.every(Number.isFinite)).toBe(true)
    }
    expect(shade).toHaveLength(count)
    expect(shade.every(Number.isFinite)).toBe(true)
    const indices = geometry.getIndex()!.array
    expect(indices.length % 3).toBe(0)
    expect(indices.length / 3).toBeLessThan(60_000)
    expect(indices.every((i) => Number.isInteger(i) && i >= 0 && i < count)).toBe(true)
  })

  it('maps each selectable muscle to both anatomical sides except the central neck', () => {
    for (const muscleId of muscleIds) {
      const sides = surfaces.filter((part) => part.muscleId === muscleId).map((part) => part.side)
      expect(new Set(sides), muscleId).toEqual(new Set(muscleId === 'neck' ? ['center'] : ['left', 'right']))
    }
  })

  it('picks the visible muscle on each side from the front and back', () => {
    const mesh = new Mesh(geometry)
    function pick(x: number, y: number, z: number) {
      const ray = new Raycaster(new Vector3(x, y, z), new Vector3(0, 0, -Math.sign(z)))
      const vertex = ray.intersectObject(mesh)[0]!.face!.a
      return surfaces.find(({ first, end }) => first <= vertex && vertex < end)
    }
    for (const [sign, side] of [[1, 'left'], [-1, 'right']] as const) {
      expect(pick(sign * 8, 48, 100)).toMatchObject({ muscleId: 'chest', side })
      expect(pick(sign * 13, -18, -100)).toMatchObject({ muscleId: 'hamstrings', side })
    }
    expect(pick(3, 65, 100)).toMatchObject({ muscleId: 'neck', side: 'center' })
  })
})
