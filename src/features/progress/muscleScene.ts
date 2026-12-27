import {
  Color, Mesh, OrthographicCamera,
  Raycaster, Scene, Vector2, WebGLRenderer,
} from 'three'
import { anatomyMaterial, skeletonMaterial } from './anatomyMaterial'
import { createSkeleton } from './anatomySkeleton'
import { createAnatomy } from './anatomyGeometry'
import { muscleDirection, readinessForRegion, type AnatomyBody, type MuscleMapProps, type ViewDirection } from './muscleMapData'
import { readinessStatus } from './readinessPresentation'

type ModelState = MuscleMapProps & { body: AnatomyBody, xray: boolean }
const degrees = (angle: number) => ((angle % 360) + 360) % 360

export function mountMuscleScene(canvas: HTMLCanvasElement, initial: ModelState,
  onFacing: (view?: ViewDirection) => void, onUnavailable: () => void, onZoom: (zoomed: boolean) => void) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) throw new Error('WebGL 2 unavailable')
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const camera = new OrthographicCamera(-94, 94, 94, -94, .1, 500)
  camera.position.z = 260
  const scene = new Scene()
  let state = initial
  let anatomy = createAnatomy(state.body)
  const mesh = new Mesh(anatomy.geometry, anatomyMaterial())
  const bones = new Mesh(createSkeleton(state.body), skeletonMaterial())
  mesh.add(bones)
  scene.add(mesh)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let angle = muscleDirection(state.selected) === 'back' ? 180 : 0
  let turn: { start: number, from: number, delta: number } | undefined
  let pointer: { id: number, x: number, y: number, angle: number, moved: boolean } | undefined
  let picked: string | undefined
  let zoomed = false
  let focus: { start: number, scale: number, y: number, toScale: number, toY: number } | undefined
  let visible = true
  let disposed = false
  let frame = 0

  // Invalidate only on changes. No idle render loop or continuous auto-rotation.
  function schedule() {
    if (!disposed && visible && !document.hidden && !frame) frame = requestAnimationFrame(draw)
  }

  function draw(time: number) {
    frame = 0
    if (disposed || !visible || document.hidden) return
    if (turn) {
      const t = reduced.matches ? 1 : Math.min(1, Math.max(0, time - turn.start) / 420)
      angle = turn.from + turn.delta * (t * t * (3 - 2 * t))
      if (t < 1) schedule()
      else turn = undefined
    }
    if (focus) {
      const t = reduced.matches ? 1 : Math.min(1, Math.max(0, time - focus.start) / 340)
      const eased = t * t * (3 - 2 * t)
      camera.zoom = focus.scale + eased * (focus.toScale - focus.scale)
      camera.position.y = focus.y + eased * (focus.toY - focus.y)
      camera.updateProjectionMatrix()
      if (t < 1) schedule()
      else focus = undefined
    }
    canvas.dataset.zoom = String(camera.zoom)
    angle = degrees(angle)
    mesh.rotation.y = angle * Math.PI / 180
    canvas.dataset.angle = String(Math.round(angle) % 360)
    if (!turn) onFacing(angle === 0 ? 'front' : angle === 180 ? 'back' : undefined)
    renderer.render(scene, camera)
  }

  function rotate(to: number) {
    const delta = degrees(to - angle)
    turn = { start: performance.now(), from: angle, delta: delta > 180 ? delta - 360 : delta }
    schedule()
  }

  // Frame the actual selected surfaces. The radial bound keeps both sides
  // in view even when rotating a close-up or changing body proportions.
  function zoom(enable: boolean) {
    zoomed = enable && Boolean(state.selected)
    let toScale = 1
    let toY = 0
    if (zoomed) {
      const positions = anatomy.geometry.getAttribute('position')
      let top = -Infinity
      let bottom = Infinity
      let radius = 0
      for (const part of anatomy.surfaces) {
        if (part.muscleId !== state.selected) continue
        for (let i = part.first; i < part.end; i++) {
          top = Math.max(top, positions.getY(i))
          bottom = Math.min(bottom, positions.getY(i))
          radius = Math.max(radius, Math.hypot(positions.getX(i), positions.getZ(i)))
        }
      }
      if (top >= bottom) {
        toScale = Math.min(3.4, camera.right / (radius + 4), camera.top / ((top - bottom) * .68 + 8))
        toY = (top + bottom) / 2
      }
    }
    onZoom(zoomed)
    focus = { start: performance.now(), scale: camera.zoom, y: camera.position.y, toScale, toY }
    schedule()
  }

  function resize() {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height) return
    const aspect = width / height
    camera.top = Math.max(94, 42 / aspect)
    camera.bottom = -camera.top
    camera.right = camera.top * aspect
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    if (zoomed) zoom(true)
    // Limit both Retina density and total pixels in a wide tablet layout.
    const density = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(960_000 / (width * height)))
    renderer.setDrawingBufferSize(width, height, density)
    schedule()
  }

  function paint() {
    mesh.material.uniforms.xray!.value = state.xray ? 1 : 0
    bones.visible = state.xray
    bones.material.uniforms.opacity!.value = state.selected ? .65 : .96
    const style = getComputedStyle(canvas)
    const color = (property: string) => new Color(style.getPropertyValue(property).trim())
    const palette = {
      fatigued: color('--map-fatigued'),
      recovering: color('--map-recovering'),
      ready: color('--map-ready'),
    }
    const base = color('--map-body')
    const { surfaces, colors, shade } = anatomy
    for (const { first, end, muscleId, side } of surfaces) {
      const tint = base.clone()
      if (muscleId) {
        const entries = state.recovery.filter((entry) => entry.muscleId === muscleId)
        tint.copy(palette[readinessStatus(readinessForRegion(entries, side))])
      }
      if (state.selected && state.selected !== muscleId) tint.lerp(base, .9).multiplyScalar(.8)
      for (let i = first; i < end; i++) {
        const light = shade[i]!
        colors.setXYZ(i, tint.r * light, tint.g * light, tint.b * light)
      }
    }
    colors.needsUpdate = true
    schedule()
  }

  function start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return
    turn = undefined
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, angle, moved: false }
    canvas.setPointerCapture(event.pointerId)
  }

  function move(event: PointerEvent) {
    if (pointer?.id !== event.pointerId) return
    const dx = event.clientX - pointer.x
    if (!pointer.moved && Math.hypot(dx, event.clientY - pointer.y) < 6) return
    pointer.moved = true
    angle = pointer.angle + dx * 270 / canvas.clientWidth
    schedule()
  }

  function cancel(event: PointerEvent) {
    if (pointer?.id === event.pointerId) pointer = undefined
  }

  function finish(event: PointerEvent) {
    if (pointer?.id !== event.pointerId) return
    move(event)
    const tap = !pointer.moved
    pointer = undefined
    if (!tap) return
    const rect = canvas.getBoundingClientRect()
    const ray = new Raycaster()
    ray.setFromCamera(new Vector2(
      (event.clientX - rect.left) * 2 / rect.width - 1,
      1 - (event.clientY - rect.top) * 2 / rect.height,
    ), camera)
    const vertex = ray.intersectObject(mesh, false)[0]?.face?.a
    if (vertex === undefined) return
    const area = anatomy.surfaces.find(({ first, end }) => vertex >= first && vertex < end)
    if (!area?.muscleId) return
    picked = area.muscleId === state.selected ? undefined : area.muscleId
    state.onSelect(picked)
  }

  function keydown(event: KeyboardEvent) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    rotate(angle + (event.key === 'ArrowLeft' ? -30 : 30))
  }

  const size = new ResizeObserver(resize)
  size.observe(canvas)
  const viewport = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting)
    schedule()
  })
  viewport.observe(canvas)
  const theme = new MutationObserver(paint)
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  canvas.addEventListener('pointerdown', start)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', finish)
  canvas.addEventListener('pointercancel', cancel)
  canvas.addEventListener('lostpointercapture', cancel)
  canvas.addEventListener('keydown', keydown)
  canvas.addEventListener('webglcontextlost', onUnavailable)
  document.addEventListener('visibilitychange', schedule)
  resize()
  paint()

  return {
    zoom,
    face(view: ViewDirection) {
      rotate(view === 'back' ? 180 : 0)
    },
    update(next: ModelState) {
      if (state.body === next.body && state.selected === next.selected && state.recovery === next.recovery && state.xray === next.xray) {
        state = next
        return
      }
      const bodyChanged = state.body !== next.body
      const selectionChanged = state.selected !== next.selected
      if (bodyChanged) {
        anatomy.geometry.dispose()
        bones.geometry.dispose()
        bones.geometry = createSkeleton(next.body)
        anatomy = createAnatomy(next.body)
        mesh.geometry = anatomy.geometry
      }
      // Only an external selection needs a turn. A tap preserves the user's angle.
      if (next.selected && next.selected !== state.selected && next.selected !== picked) {
        rotate(muscleDirection(next.selected) === 'back' ? 180 : 0)
      }
      picked = undefined
      state = next
      if (zoomed && (bodyChanged || selectionChanged)) zoom(!selectionChanged)
      paint()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      size.disconnect()
      viewport.disconnect()
      theme.disconnect()
      document.removeEventListener('visibilitychange', schedule)
      canvas.removeEventListener('pointerdown', start)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', finish)
      canvas.removeEventListener('pointercancel', cancel)
      canvas.removeEventListener('lostpointercapture', cancel)
      canvas.removeEventListener('keydown', keydown)
      canvas.removeEventListener('webglcontextlost', onUnavailable)
      anatomy.geometry.dispose()
      mesh.material.dispose()
      bones.geometry.dispose()
      bones.material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
