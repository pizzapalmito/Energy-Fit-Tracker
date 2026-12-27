import { describe, expect, it } from 'vitest'
import { Mesh, Vector3, type BufferGeometry } from 'three'
import policy from '../../../catalog/selection-policy.json'
import { foundations } from './foundations'
import { arms } from './arms'
import { lower } from './lower'
import { upper } from './upper'
import { library } from './library'
import { createActor } from './actor'
import { rig, solve } from './rig'

describe('exercise demonstrations', () => {
  it('covers the selectable catalog exactly once, including the initial 20', () => {
    const approved = policy.selectable.map(e=>e.id).sort()
    expect(Object.keys(foundations)).toHaveLength(20)
    expect(approved).toHaveLength(374)
    expect([foundations,arms,lower,upper].flatMap(group=>Object.keys(group)).sort()).toEqual(approved)
    expect(Object.keys(library).sort()).toEqual(approved)
  })

  it('produces moving, closed loops with finite transforms and fixed limb lengths', () => {
    const body = rig(false)
    for (const [id,motion] of Object.entries(library)) {
      const first = solve(motion,0)
      body.move(first)
      const start = body.matrices.map(m=>m.clone())
      let moved = false, lengthError = 0, loopError = 0
      for (let step=1;step<=32;step++) {
        const sample = solve(motion,step/32)
        body.move(sample)
        for (const [index,m] of body.matrices.entries()) {
          if (!Number.isFinite(m.determinant()) || Math.abs(m.determinant()-1) > .0001) throw new Error(id+' has an invalid transform')
          const delta = Math.max(...m.elements.map((x,i)=>Math.abs(x-start[index]!.elements[i]!)))
          moved ||= delta>.01
          if (step===32) loopError = Math.max(delta,loopError)
        }
        for (const {root,joint,end} of sample.arms) {
          lengthError = Math.max(lengthError,Math.abs(root.distanceTo(joint)-31),Math.abs(joint.distanceTo(end)-34))
        }
        for (const {root,joint,end} of sample.legs) {
          lengthError = Math.max(lengthError,Math.abs(root.distanceTo(joint)-44),Math.abs(joint.distanceTo(end)-41))
        }
      }
      expect(moved,id).toBe(true)
      expect(lengthError,id).toBeLessThan(.001)
      expect(loopError,id).toBeLessThan(.01)
    }
  },20000)

  it('keeps feet planted on squats, takes the bar from the floor and controls the bench descent', () => {
    const squat = library['barbell-squat']!
    const deadlift = library['barbell-deadlift']!
    const press = library['barbell-bench-press-medium-grip']!
    const feet = solve(squat,0).legs
    for (let step=0;step<30;step++) {
      const {legs} = solve(squat,step/30)
      legs.forEach((leg,i)=>expect(leg.end.distanceTo(feet[i]!.end)).toBeLessThan(.05))
    }
    expect(solve(squat,.5).p.hip[1]).toBeLessThan(50)
    expect(solve(deadlift,0).arms[0].end.y).toBeLessThan(26)
    expect(solve(deadlift,.5).arms[0].end.y).toBeGreaterThan(76)
    expect(solve(press,0).arms[0].end.y-solve(press,.5).arms[0].end.y).toBeGreaterThan(35)
  })

  it('binds both muscle and skeleton vertices on each model and disposes the actor', () => {
    for (const body of ['male','female'] as const) {
      const actor = createActor(body,foundations['barbell-curl']!,[{muscleId:'biceps',weight:1},{muscleId:'forearms',weight:.4}])
      actor.xray(true)
      actor.update(.25)
      let layers = 0
      actor.group.traverse(object=>{
        if (!('geometry' in object) || !(object instanceof Mesh)) return
        const geometry = object.geometry as BufferGeometry
        const attribute = geometry.getAttribute('joints')
        if (!attribute) return
        layers++
        const values = new Vector3()
        expect(attribute.count).toBe(geometry.getAttribute('position').count)
        for (let i=0;i<attribute.count;i++) {
          values.fromBufferAttribute(attribute,i)
          if (!(values.x>=0 && values.y<15 && values.z>=0 && values.z<=1)) throw new Error('Invalid skin weights')
        }
      })
      expect(layers).toBe(2)
      actor.dispose()
      expect(actor.group.children).toHaveLength(0)
    }
  })
})
