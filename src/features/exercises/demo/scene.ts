import { Mesh, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer } from 'three'
import type { Exercise } from '../../../domain/models'
import type { AnatomyBody } from '../../progress/muscleMapData'
import { createActor } from './actor'
import { framing } from './camera'
import { library } from './library'

export interface Playback {
  body: AnatomyBody
  xray: boolean
  playing: boolean
  slow: boolean
}

export function mountDemo(canvas:HTMLCanvasElement, timeline:HTMLInputElement, exercise:Exercise,
  initial:Playback, unavailable:()=>void) {
  const motion = library[exercise.id]
  if (!motion || !Object.hasOwn(library,exercise.id)) throw new Error('No demonstration')
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if (!gl) throw new Error('WebGL 2 unavailable')
  const renderer = new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  renderer.debug.onShaderError = unavailable
  const scene = new Scene()
  const {camera,frame} = framing(motion)
  let actor = createActor(initial.body,motion,exercise.muscles)
  let state = initial
  actor.xray(state.xray)
  const shadow = new Mesh(new PlaneGeometry(180,145),new ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 xy;
      void main() {
        xy = uv - .5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 xy;
      void main() {
        gl_FragColor = vec4(.002,.005,.01,.58*(1. - smoothstep(0.,.5,length(xy))));
      }`,
  }))
  shadow.rotation.x = -Math.PI/2
  scene.add(actor.group,shadow)
  const duration = (motion.seconds ?? 3.8)*1000
  let phase = 0, angle = motion.yaw ?? 35, aspect = 1
  let raf = 0, previous = 0, lastTick = 0
  let visible = true, disposed = false, dirty = true
  let pointer: { id:number, x:number, angle:number } | undefined

  function schedule() {
    if (!raf && visible && !disposed && !document.hidden) raf = requestAnimationFrame(draw)
  }
  function invalidate() {
    dirty = true
    schedule()
  }
  function draw(now:number) {
    raf = 0
    if (disposed || !visible || document.hidden) return
    // Keep the display clock independent of the screen's refresh rate.
    if (dirty || now-lastTick >= 1000/30-.6) {
      if (state.playing && previous) phase = (phase + Math.min(100,now-previous)/(duration*(state.slow?2:1)))%1
      previous = now
      lastTick = now
      dirty = false
      actor.update(phase)
      renderer.render(scene,camera)
      timeline.value = String(Math.round(phase*1000))
    }
    if (state.playing) schedule()
  }
  function rotate(yaw:number) {
    angle = (yaw+360)%360
    canvas.dataset.angle = String(Math.round(angle))
    frame(angle,aspect)
    invalidate()
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    aspect = w/h
    renderer.setDrawingBufferSize(w,h,Math.min(devicePixelRatio || 1,2,Math.sqrt(480000/(w*h))))
    rotate(angle)
  }
  function visibility() {
    previous = 0
    if (document.hidden || !visible) {
      cancelAnimationFrame(raf)
      raf = 0
    } else invalidate()
  }
  function down(event:PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return
    pointer = {id:event.pointerId,x:event.clientX,angle}
    canvas.setPointerCapture(event.pointerId)
  }
  function move(event:PointerEvent) {
    if (pointer?.id === event.pointerId) rotate(pointer.angle-(event.clientX-pointer.x)*270/canvas.clientWidth)
  }
  function end() { pointer = undefined }
  function key(event:KeyboardEvent) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    rotate(angle + (event.key === 'ArrowLeft'?15:-15))
  }
  const size = new ResizeObserver(resize)
  size.observe(canvas)
  const observer = new IntersectionObserver(entries => {
    visible = Boolean(entries[0]?.isIntersecting)
    visibility()
  })
  observer.observe(canvas)
  canvas.addEventListener('webglcontextlost',unavailable)
  canvas.addEventListener('pointerdown',down)
  canvas.addEventListener('pointermove',move)
  canvas.addEventListener('lostpointercapture',end)
  canvas.addEventListener('keydown',key)
  document.addEventListener('visibilitychange',visibility)
  resize()
  return {
    set(next: Playback) {
      if (state.body !== next.body) {
        scene.remove(actor.group)
        actor.dispose()
        actor = createActor(next.body,motion,exercise.muscles)
        scene.add(actor.group)
      }
      previous = 0
      state = next
      actor.xray(next.xray)
      invalidate()
    },
    seek(next:number) {
      phase = next
      previous = 0
      invalidate()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      size.disconnect()
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost',unavailable)
      canvas.removeEventListener('pointerdown',down)
      canvas.removeEventListener('pointermove',move)
      canvas.removeEventListener('lostpointercapture',end)
      canvas.removeEventListener('keydown',key)
      document.removeEventListener('visibilitychange',visibility)
      actor.dispose()
      shadow.geometry.dispose()
      shadow.material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
