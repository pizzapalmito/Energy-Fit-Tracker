import { Check, Hourglass, Pause } from 'lucide'
import { MorphIcon } from 'morphicons/react'
import { useI18n } from '../../i18n/I18nContext'
import type { RestTimerControls } from './useRestTimer'
import styles from './RestTimerBar.module.css'

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function RestTimerBar({ timer }: { timer: RestTimerControls }) {
  const { t } = useI18n()
  const id = timer.workoutExerciseId
  if (!id) return null
  const expired = timer.remainingSeconds === 0
  const state = expired ? 'complete' : timer.running ? 'running' : 'paused'

  return (
    <div className={styles.bar} data-state={state} role="group" aria-label={t('restTimer.groupAriaLabel')}>
      <div className={styles.readout}>
        <span className={styles.symbol} aria-hidden="true">
          <MorphIcon icon={expired ? Check : timer.running ? Hourglass : Pause} size={19} reducedMotion="user" />
        </span>
        <div>
          <div className={styles.label} role="status">{expired ? t('restTimer.restComplete') : timer.running ? t('restTimer.resting') : t('restTimer.restPaused')}</div>
          {!expired && <div className={styles.time} role="timer" aria-live="off">
            {formatClock(timer.remainingSeconds)}
          </div>}
        </div>
      </div>
      <div className={styles.controls}>
        {!expired && <button type="button" onClick={() => timer.adjust(-15)} aria-label={t('restTimer.subtract15')}>
          {t('restTimer.subtract15Label')}
        </button>}
        <button type="button" onClick={() => timer.adjust(15)} aria-label={t('restTimer.add15')}>
          {t('restTimer.add15Label')}
        </button>
        {expired ? (
          <button type="button" onClick={() => timer.start(id, timer.totalSeconds)}>{t('restTimer.restart')}</button>
        ) : timer.running ? (
          <button type="button" onClick={timer.pause}>
            {t('restTimer.pause')}
          </button>
        ) : (
          <button type="button" onClick={timer.resume}>
            {t('restTimer.resume')}
          </button>
        )}
        <button type="button" onClick={timer.skip}>
          {expired ? t('restTimer.dismiss') : t('restTimer.skip')}
        </button>
      </div>
      <span className={styles.track} aria-hidden="true">
        <span className={styles.fill} style={{ transform: `scaleX(${timer.remainingFraction})` }} />
      </span>
    </div>
  )
}
