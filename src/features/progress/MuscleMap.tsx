import { useCallback, useState } from 'react'
import { useI18n } from '../../i18n/I18nContext'
import { readinessLabel } from '../../i18n/enumLabels'
import { MuscleFigures } from './MuscleFigures'
import { MuscleModel } from './MuscleModel'
import { legend, type AnatomyBody, type MuscleMapProps } from './muscleMapData'
import styles from './MuscleMap.module.css'

function preference(key: 'body' | 'view' | 'xray', value?: string) {
  try {
    if (value) sessionStorage.setItem('velocity.map.' + key, value)
    return sessionStorage.getItem('velocity.map.' + key)
  } catch { return null }
}

export function MuscleMap({ recovery, selected, onSelect }: MuscleMapProps) {
  const { t } = useI18n()
  const [body, setBody] = useState<AnatomyBody>(() => preference('body') === 'female' ? 'female' : 'male')
  const [xray, setXray] = useState(() => preference('xray') !== 'off')
  const [mode, setMode] = useState<'2d' | '3d' | 'fallback'>(() =>
    preference('view') === '2d' || typeof WebGL2RenderingContext === 'undefined' ? '2d' : '3d')
  const fallback = useCallback(() => setMode('fallback'), [])
  const model = { body, recovery, selected, onSelect, xray }

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <div className={styles.segment} role="group" aria-label={t('muscleMap.bodyLabel')}>
          {(['male', 'female'] as const).map((value) => (
            <button key={value} type="button" aria-pressed={body === value}
              onClick={() => { setBody(value); preference('body', value) }}>
              {t(value === 'male' ? 'muscleMap.maleHalf' : 'muscleMap.femaleHalf')}
            </button>
          ))}
        </div>
        <button className={styles.xray} type="button" aria-pressed={xray}
          onClick={() => { setXray(!xray); preference('xray', xray ? 'off' : 'on') }}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 7V3h4m10 0h4v4m0 10v4h-4M7 21H3v-4M12 5v13m-5-9 5-2 5 2M6 12l6-2 6 2M7 15l5-2 5 2" />
          </svg>
          {t('muscleMap.xray')}
        </button>
        <div className={styles.segment} role="group" aria-label={t('muscleMap.viewLabel')}>
          {(['2d', '3d'] as const).map((value) => (
            <button key={value} type="button" aria-pressed={(mode === 'fallback' ? '2d' : mode) === value}
              onClick={() => { setMode(value); preference('view', value) }}>
              {value.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      {mode === 'fallback' && <p role="status" className={styles.hint}>{t('muscleMap.fallback')}</p>}
      {mode === '3d' ? <MuscleModel {...model} onUnavailable={fallback} /> : <MuscleFigures {...model} />}
      <div className={styles.legend} role="group" aria-label={t('muscleMap.legendAriaLabel')}>
        {legend.map(({ status, range }) => (
          <div key={status} className={styles.legendItem}>
            <span className={styles.swatch} data-status={status} aria-hidden="true" />
            <span><strong>{readinessLabel(t, status)}</strong><small>{range}</small></span>
          </div>
        ))}
      </div>
      <p className={styles.hint}>{t('muscleMap.hint')}</p>
    </div>
  )
}
