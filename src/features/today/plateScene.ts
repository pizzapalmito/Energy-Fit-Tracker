import * as T from 'three'

// Build only when the plate is on screen. No animation loop runs while idle.
export function mountPlate(c: HTMLCanvasElement) {
  const gl = c.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) return
  const r = new T.WebGLRenderer({ canvas: c, context: gl, alpha: true, antialias: true })
  r.setSize(870, 870, false)
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-2.51, 2.51, 2.51, -2.51, 0.1, 100)
  cam.position.z = 12
  const tilt = new T.Group(),
    wheel = new T.Group()
  scene.add(tilt)
  tilt.add(wheel)
  tilt.rotation.order = 'ZXY'
  tilt.rotation.set(0.13, -0.76, 0.48)
  wheel.rotation.z = -0.42
  const lit = (col: number, x: number, y: number, z: number, p: number) => {
    const l = new T.DirectionalLight(col, p)
    l.position.set(x, y, z)
    scene.add(l)
  }
  lit(0xfffcf0, -4, 6, 3, 3.7)
  lit(0xf6e2a0, 2, 4, -4, 4)
  lit(0x9fbfd9, 4, -1, 2, 1.6)
  lit(0xfffcf0, -1, -2, 3, 0.65)
  scene.add(new T.AmbientLight(0xffffff, 0.45))
  const mat = (color: number, metalness: number, roughness: number) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide })
  const black = mat(0x333535, 0.43, 0.46),
    edge = mat(0x202020, 0.38, 0.42),
    chrome = mat(0xc3c3b8, 0.72, 0.25),
    brass = mat(0xedb736, 0.37, 0.4),
    dark = mat(0x141414, 0.5, 0.48)
  const resources = new Set<T.BufferGeometry | T.Material>()
  function mesh(g: T.BufferGeometry, m: T.Material, z: number) {
    resources.add(g)
    resources.add(m)
    const o = new T.Mesh(g, m)
    wheel.add(o)
    o.position.z = z
    return o
  }
  function spin(points: [number, number][], m: T.Material, z: number) {
    const o = mesh(
      new T.LatheGeometry(
        points.map((p) => new T.Vector2(...p)),
        160,
      ),
      m,
      z,
    )
    o.rotation.x = Math.PI / 2
    return o
  }
  function ring(radius: number, tube: number, m: T.Material, z: number) {
    mesh(new T.TorusGeometry(radius, tube, 12, 160), m, z)
  }
  const profile: [number, number][] = [
    [0.27, -0.27],
    [1.95, -0.27],
    [2.02, -0.24],
    [2.06, -0.18],
    [2.06, 0.18],
    [2.04, 0.23],
    [2, 0.27],
    [1.95, 0.285],
    [1.78, 0.285],
    [1.73, 0.25],
    [1.7, 0.18],
    [1.65, 0.15],
    [0.76, 0.15],
    [0.7, 0.17],
    [0.66, 0.235],
    [0.58, 0.26],
    [0.27, 0.26],
    [0.27, -0.27],
  ]
  for (const z of [-0.85, -0.23, 0.39]) {
    spin(profile, black, z)
    ring(2.044, 0.018, edge, z + 0.198)
    ring(2.054, 0.014, edge, z - 0.19)
    ring(2.053, 0.014, brass, z - 0.03)
    ring(1.94, 0.013, black, z + 0.286)
    ring(1.73, 0.016, dark, z + 0.225)
  }
  ring(1.58, 0.02, edge, 0.55)
  ring(0.8, 0.015, edge, 0.55)
  ring(0.56, 0.039, chrome, 0.66)
  spin(
    [
      [0.3, 0.5],
      [0.48, 0.5],
      [0.48, 0.65],
      [0.43, 0.72],
      [0.3, 0.72],
    ],
    chrome,
    0,
  )
  spin(
    [
      [0.001, -1.5],
      [0.31, -1.5],
      [0.31, 1.21],
      [0.29, 1.25],
      [0.001, 1.25],
    ],
    chrome,
    0,
  )
  for (let i = 0; i < 14; i++) ring(0.31, 0.005, chrome, 0.77 + i * 0.03)
  ring(0.24, 0.015, dark, 1.25)
  mesh(new T.CircleGeometry(0.229, 48), edge, 1.261)
  const tex = document.createElement('canvas')
  tex.width = tex.height = 1536
  const ctx = tex.getContext('2d')!
  ctx.translate(768, 768)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#e6e4d9'
  function curve(str: string, angle: number) {
    ctx.save()
    ctx.rotate(angle)
    ctx.font = '900 90px Arial'
    for (let i = 0; i < str.length; i++) {
      ctx.save()
      ctx.rotate((i - (str.length - 1) / 2) * 0.168)
      ctx.fillText(str[i]!, 0, -410)
      ctx.restore()
    }
    ctx.restore()
  }
  curve('ENERGY FIT', 0)
  curve('ENERGY FIT', Math.PI)
  for (const a of [1.57, -1.57]) {
    ctx.save()
    ctx.rotate(a)
    ctx.font = '900 134px Arial'
    ctx.fillStyle = '#eccb60'
    ctx.fillText('20', 0, -427)
    ctx.font = 'bold 54px Arial'
    ctx.fillText('K G', 0, -359)
    ctx.restore()
  }
  const map = new T.CanvasTexture(tex)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  mesh(new T.PlaneGeometry(4, 4), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), 0.548)
  // A short, frame-rate independent coast for entry and flicks. Never keep
  // the GPU awake when the plate is stationary or the page is in the background.
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)')
  let frame = 0
  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
  }
  function draw() {
    r.render(scene, cam)
  }
  function coast(distance: number) {
    if (!motion.matches || document.hidden || Math.abs(distance) < .01) return
    const angle = wheel.rotation.z
    const start = performance.now()
    const duration = 260 + Math.min(Math.abs(distance), 1) * 430
    function tick(now: number) {
      const t = T.MathUtils.clamp((now - start) / duration, 0, 1)
      wheel.rotation.z = angle + distance * (1 - (1 - t) ** 3)
      draw()
      frame = t < 1 ? requestAnimationFrame(tick) : 0
    }
    frame = requestAnimationFrame(tick)
  }
  if (motion.matches && !document.hidden) wheel.rotation.z -= .68
  draw()
  coast(.68)
  c.style.background = 'none'
  const showFallback = () => {
    stop()
    c.style.background = ''
  }
  c.addEventListener('webglcontextlost', showFallback)
  document.addEventListener('visibilitychange', stop)
  motion.addEventListener('change', stop)
  let drag: { pointer: number; x: number; time: number; speed: number } | undefined
  function begin(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    stop()
    drag = { pointer: e.pointerId, x: e.clientX, time: e.timeStamp, speed: 0 }
    c.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent) {
    if (drag?.pointer !== e.pointerId) return
    const delta = (e.clientX - drag.x) * .011
    drag.speed = delta / Math.max(8, e.timeStamp - drag.time)
    drag.x = e.clientX
    drag.time = e.timeStamp
    wheel.rotation.z += delta
    draw()
  }
  function end(e: PointerEvent) {
    if (drag?.pointer !== e.pointerId) return
    if (e.type === 'pointerup' && e.timeStamp - drag.time < 80) {
      coast(T.MathUtils.clamp(drag.speed * 160, -1.25, 1.25))
    }
    drag = undefined
  }
  c.onpointerdown = begin
  c.onpointermove = move
  c.onpointerup = c.onlostpointercapture = end
  return () => {
    stop()
    c.onpointerdown = c.onpointermove = c.onpointerup = c.onlostpointercapture = null
    c.removeEventListener('webglcontextlost', showFallback)
    document.removeEventListener('visibilitychange', stop)
    motion.removeEventListener('change', stop)
    c.style.background = ''
    resources.forEach((item) => item.dispose())
    map.dispose()
    r.dispose()
  }
}
