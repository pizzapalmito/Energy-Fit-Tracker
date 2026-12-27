import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n/I18nContext'
import { muscleLabel, readinessLabel } from '../../i18n/enumLabels'
import { readinessStatus } from './readinessPresentation'
import { muscleDirection, type AnatomyBody, type MuscleMapProps, type ViewDirection } from './muscleMapData'
import type { mountMuscleScene } from './muscleScene'
import styles from './MuscleMap.module.css'

type ModelProps = MuscleMapProps & { body: AnatomyBody, xray: boolean, onUnavailable: () => void }

export function MuscleModel(props: ModelProps) {
  const { t } = useI18n()
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof mountMuscleScene> | null>(null)
  const latest = useRef(props)
  const [zoomed, setZoomed] = useState(false)
  const [ready, setReady] = useState(false)
  const [facing, setFacing] = useState<ViewDirection | undefined>(() => muscleDirection(props.selected))
  const { body, onUnavailable, recovery, selected } = props
  const percent = recovery.find((entry) => entry.muscleId === selected)?.recommendationReadiness ?? 100
  const status = readinessStatus(percent)

  useEffect(() => {
    latest.current = props
    scene.current?.update(props)
  }, [props])

  useEffect(() => {
    let cancelled = false
    void import('./muscleScene').then(({ mountMuscleScene }) => {
      if (cancelled || !canvas.current) return
      scene.current = mountMuscleScene(canvas.current, latest.current, setFacing, onUnavailable, setZoomed)
      setReady(true)
    }).catch(() => {
      if (!cancelled) onUnavailable()
    })
    return () => {
      cancelled = true
      scene.current?.dispose()
      scene.current = null
    }
  }, [onUnavailable])

  return (
    <div className={styles.model} data-view="3d" data-body={body} data-xray={props.xray} data-zoomed={zoomed}>
      <div className={styles.orbit}>
        <canvas ref={canvas} tabIndex={0}
          aria-label={t('muscleMap.modelLabel', { body: t(body === 'male' ? 'muscleMap.maleHalf' : 'muscleMap.femaleHalf') })} />
        {!ready && <span role="status" className={styles.loading}>{t('muscleMap.loading')}</span>}
        {selected && ready && (
          <button type="button" className={styles.zoom}
            aria-label={t(zoomed ? 'muscleMap.fullBody' : 'muscleMap.zoomIn')}
            onClick={() => scene.current?.zoom(!zoomed)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="7" />
              <path d="M16 16l5 5M7.5 10.5h6" />
              {!zoomed && <path d="M10.5 7.5v6" />}
            </svg>
          </button>
        )}
        {(['front', 'back'] as const).map((direction) => (
          <button key={direction} type="button" disabled={!ready} aria-pressed={facing === direction}
            onClick={() => scene.current?.face(direction)}>
            {t(direction === 'front' ? 'muscleMap.frontLabel' : 'muscleMap.backLabel')}
          </button>
        ))}
      </div>
      {selected ? (
        <div key={selected} className={styles.rotateHint} aria-hidden="true">
          <span className={styles.swatch} data-status={status} />
          <strong>{muscleLabel(t, selected)}</strong>
          <span>{Math.round(percent)}% · {readinessLabel(t, status)}</span>
        </div>
      ) : (
        <div className={styles.rotateHint}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 16c-4-.5-7-2.2-7-4.5C2 9 6.5 7 12 7s10 2 10 4.5c0 2.2-3.4 4.1-8 4.5m3-3-3 3 3 3" />
          </svg>
          {t('muscleMap.rotateHint')}
        </div>
      )}
    </div>
  )
}
