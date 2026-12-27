import { Color, Float32BufferAttribute, Group, MathUtils, Mesh, type BufferGeometry } from 'three'
import type { Exercise } from '../../../domain/models'
import { PRIMARY_WEIGHT_THRESHOLD } from '../../../engines/shared/muscleContribution'
import { createAnatomy } from '../../progress/anatomyGeometry'
import { anatomyMaterial, skeletonMaterial } from '../../progress/anatomyMaterial'
import { createSkeleton } from '../../progress/anatomySkeleton'
import type { AnatomyBody } from '../../progress/muscleMapData'
import { createEquipment } from './equipment'
import { rig, solve } from './rig'
import { cycle, type Motion } from './motion'

const skin = `
  attribute vec3 joints;
  uniform mat4 bones[15];
  uniform float effort;
  void deform(inout vec3 p, inout vec3 n) {
    mat4 a = bones[int(joints.x)];
    mat4 b = bones[int(joints.y)];
    mat4 m = a * (1. - joints.z) + b * joints.z;
    p = (m * vec4(p,1.)).xyz;
    n = normalize(mat3(m) * n);
  }
`

// Bind once, including the raised fibers. Only the 15 joint transforms
// and a single highlight uniform need to cross to the GPU on each frame.
function weights(geometry: BufferGeometry, surfaces: {first:number, end:number, limb?:'arm'|'leg'}[], female: boolean) {
  const positions = geometry.getAttribute('position')
  const joints = new Float32BufferAttribute(new Float32Array(positions.count*3),3)
  for (const {first,end,limb} of surfaces) {
    for (let i=first;i<end;i++) {
      const h = 90 - positions.getY(i), x = positions.getX(i)
      const side = x > 0 ? 3 : 9
      const blend = (a:number,b:number,lo:number,hi:number) => joints.setXYZ(i,a,b,MathUtils.smoothstep(h,lo,hi))
      if (limb === 'arm') {
        if (h < 49) blend(2,side,28,42)
        else if (h < 80) blend(side,side+1,58,71)
        else blend(side+1,side+2,87,94)
        // Close the fingers around the handle in the hand frame.
        if (h > 93) {
          const s = Math.sign(x)
          const a = Math.min(3.85,Math.max(0,(h-99)*.4))
          const spread = Math.abs(x) - (female?31.5:34.1)
          const depth = positions.getZ(i)-6
          positions.setXYZ(i,s*((female?31.5:34.1)+.84*spread-.56*depth),
            90-Math.min(99,h)-2.8*Math.sin(a),6+.56*spread+.84*depth+2.6*(1-Math.cos(a)))
        }
      } else if (limb === 'leg') {
        if (h < 112) blend(0,side+3,77,98)
        else if (h < 150) blend(side+3,side+4,120,137)
        else blend(side+4,side+5,164,174)
      } else if (h < 27) blend(1,0,19,27)
      else joints.setXYZ(i,0,2,MathUtils.smoothstep(Math.abs(x),3,15)*(1-MathUtils.smoothstep(h,38,55)))
    }
  }
  geometry.setAttribute('joints',joints)
  geometry.computeVertexNormals()
}

export function createActor(body: AnatomyBody, motion: Motion, muscles: Exercise['muscles']) {
  const female = body === 'female'
  const group = new Group()
  const joints = rig(female)
  const { geometry, surfaces, colors, shade } = createAnatomy(body)
  weights(geometry,surfaces,female)
  for (const {first,end,muscleId} of surfaces) {
    const match = muscles.find(m => muscleId === m.muscleId)
    const color = new Color(match ? match.weight >= PRIMARY_WEIGHT_THRESHOLD ? '#ff363e' : '#ffa535' : muscleId ? '#a4b4c3' : '#8699ab')
    for (let i=first;i<end;i++) {
      const k = shade[i]!
      colors.setXYZ(i,color.r*k,color.g*k,color.b*k)
    }
  }
  const mesh = new Mesh(geometry,anatomyMaterial(skin))
  mesh.frustumCulled = false
  mesh.material.uniforms.bones = {value:joints.matrices}
  const effort = {value:0}
  mesh.material.uniforms.effort = effort
  const gear = createEquipment(motion)
  group.add(mesh,gear.group)
  let skeleton: Mesh<BufferGeometry,ReturnType<typeof skeletonMaterial>> | undefined
  function xray(visible:boolean) {
    if (visible && !skeleton) {
      const bones = createSkeleton(body)
      const {arms,legs,offset,end} = bones.userData.segments as Record<'arms'|'legs'|'offset'|'end',number>
      const ranges = [0,offset].flatMap(d => [
        {first:arms+d,end:legs+d,limb:'arm' as const},
        {first:legs+d,end:end+d,limb:'leg' as const},
      ])
      weights(bones,[{first:0,end:bones.getAttribute('position').count},...ranges],female)
      skeleton = new Mesh(bones,skeletonMaterial(skin))
      skeleton.material.uniforms.bones = mesh.material.uniforms.bones!
      skeleton.material.uniforms.opacity!.value = .72
      skeleton.frustumCulled = false
      group.add(skeleton)
    }
    if (skeleton) skeleton.visible = visible
    mesh.material.uniforms.xray!.value = visible ? 1 : 0
  }
  xray(false)
  function update(phase:number) {
    const pose = solve(motion,phase)
    joints.move(pose)
    gear.update(pose.p)
    effort.value = cycle(phase)*.55
  }
  return {
    group,update,xray,
    dispose() {
      group.clear()
      mesh.geometry.dispose()
      mesh.material.dispose()
      skeleton?.geometry.dispose()
      skeleton?.material.dispose()
      gear.dispose()
    },
  }
}
