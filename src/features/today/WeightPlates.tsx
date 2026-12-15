import { useEffect, useRef } from 'react'

export function WeightPlates() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !window.WebGL2RenderingContext) return
    let disposed = false
    let cleanup: (() => void) | undefined
    void import('./plateScene')
      .then(({ mountPlate }) => {
        if (!disposed) cleanup = mountPlate(canvas)
      })
      .catch(() => {
        /* The local render underneath remains available without WebGL. */
      })
    return () => {
      disposed = true
      cleanup?.()
    }
  }, [])
  return <canvas ref={ref} width="870" height="870" aria-hidden="true" />
}
