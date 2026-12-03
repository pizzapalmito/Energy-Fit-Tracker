import { useNavigate, useParams } from 'react-router-dom'
import { db as appDb } from '../../data/appDatabase'
import type { RepwiseDatabase } from '../../data/db'
import { useI18n } from '../../i18n/I18nContext'
import { ScreenTitle } from '../../app/shell/ScreenTitle'
import { formatDuration } from './useElapsedSeconds'
import { kgToDisplayWeight } from './units'
import { useUnit } from './useUnit'
import { useWorkoutSummary } from './useWorkoutSummary'
import type { ExerciseSummaryStatus } from './workoutSummary'
import styles from './WorkoutSummaryPage.module.css'

function statusLabelKey(status: ExerciseSummaryStatus): 'workoutSummary.statusComplete' | 'workoutSummary.statusPartial' | 'workoutSummary.statusSkipped' {
  if (status === 'complete') return 'workoutSummary.statusComplete'
  if (status === 'partial') return 'workoutSummary.statusPartial'
  return 'workoutSummary.statusSkipped'
}

export function WorkoutSummaryPage({ db = appDb }: { db?: RepwiseDatabase }) {
  const { workoutId } = useParams<{ workoutId: string }>()
  const navigate = useNavigate()
  const { t, formatNumber, formatDate } = useI18n()
  const unit = useUnit(db)
  const summary = useWorkoutSummary(db, workoutId ?? '')

  return (
    <section className={styles.page}>
      <ScreenTitle index={2}>{t('workoutSummary.title')}</ScreenTitle>

      {summary.status === 'loading' && (
        <p role="status" aria-live="polite" className={styles.status}>{t('workoutSummary.loading')}</p>
      )}

      {summary.status === 'error' && (
        <p role="alert" className={styles.statusError}>{t('workoutSummary.loadError', { message: summary.message })}</p>
      )}

      {summary.status === 'ready' && !summary.value && (
        <p role="alert" className={styles.statusError}>{t('workoutSummary.missing')}</p>
      )}

      {summary.status === 'ready' && summary.value && (
        <div className={styles.report}>
          <div className={styles.completeCard}>
            <div className={styles.recordHeading}>
              <span className={styles.seal} aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="m5 12 4.5 4.5L19 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
              <p className={styles.completeEyebrow}>{t('workoutSummary.sessionComplete')}</p>
              <h2>{summary.value.workout.name}</h2>
              <p className={styles.completeDate}>{formatDate(summary.value.workout.date)}</p>
            </div>
            <dl className={styles.stats}>
              <div><dt>{t('workoutSummary.durationLabel')}</dt><dd>{summary.value.durationSeconds === undefined ? '—' : formatDuration(summary.value.durationSeconds)}</dd></div>
              <div><dt>{t('workoutSummary.setsLabel')}</dt><dd>{formatNumber(summary.value.completedSetCount)}</dd></div>
              <div><dt>{t('workoutSummary.volumeLabel', { unit })}</dt><dd>{formatNumber(kgToDisplayWeight(summary.value.volumeKg, unit))}</dd></div>
            </dl>
          </div>

          <section className={styles.logged} aria-labelledby="logged-exercises">
            <h2 id="logged-exercises" className={styles.loggedTitle}>{t('workoutSummary.loggedTitle')} <small>{formatNumber(summary.value.exercises.length)}</small></h2>
            <ul className={styles.loggedList}>
              {summary.value.exercises.map((exercise, index) => (
                <li key={exercise.workoutExerciseId}>
                  <span className={styles.index} aria-hidden="true">{formatNumber(index + 1, { minimumIntegerDigits: 2 })}</span>
                  <div>
                    <strong>{exercise.name}</strong>
                    <span>
                      {t('workoutSummary.setsOfTotal', { completed: exercise.completedSetCount, total: exercise.totalSetCount })}
                      {exercise.bestLoadKg !== undefined && ` · ${t('workoutSummary.bestLoad', { load: formatNumber(kgToDisplayWeight(exercise.bestLoadKg, unit)), unit })}`}
                    </span>
                  </div>
                  <span className={styles[`tag${exercise.status[0]!.toUpperCase()}${exercise.status.slice(1)}`]}>{t(statusLabelKey(exercise.status))}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
      <button type="button" className={styles.doneButton} onClick={() => void navigate('/today')}>{t('workoutSummary.done')} <span aria-hidden="true">→</span></button>
    </section>
  )
}
