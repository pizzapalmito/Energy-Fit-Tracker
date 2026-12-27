import { assert, describe, expect, it } from 'vitest'
import { createSkeleton } from './anatomySkeleton'

describe.each(['male', 'female'] as const)('%s X-ray skeleton', (body) => {
  const geometry = createSkeleton(body)
  const positions = geometry.getAttribute('position')

  it('has a finite 3D position and normal for every vertex', () => {
    const normals = geometry.getAttribute('normal')
    expect(positions.count).toBeGreaterThan(0)
    expect(positions.itemSize).toBe(3)
    expect(normals.itemSize).toBe(3)
    expect(normals.count).toBe(positions.count)
    expect(positions.array.every(Number.isFinite)).toBe(true)
    expect(normals.array.every(Number.isFinite)).toBe(true)
  })

  it('uses valid indexed triangles within the mobile rendering budget', () => {
    const index = geometry.getIndex()
    assert.isNotNull(index, 'The skeleton must use indexed geometry')
    expect(index.count).toBeGreaterThan(0)
    expect(index.count % 3).toBe(0)
    expect(index.count / 3).toBeLessThan(25_000)
    expect(index.array.every((i) => Number.isInteger(i) && i >= 0 && i < positions.count)).toBe(true)
  })
})
