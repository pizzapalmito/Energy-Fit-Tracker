import { ChevronDown } from 'lucide'
import { MorphIcon } from 'morphicons/react'
import { useI18n } from '../../i18n/I18nContext'
import { formatDuration } from '../workout/useElapsedSeconds'
import { kgToDisplayWeight, type WeightUnit } from '../workout/units'
import type { WorkoutSummary } from '../workout/workoutSummary'
import styles from './ProgressPage.module.css'

export function HistoryEntry({ entry, unit }: { entry: WorkoutSummary; unit: WeightUnit }) {
  const { t, formatNumber, formatDate } = useI18n()
  const { workout, exercises, completedSetCount, durationSeconds, volumeKg } = entry
  const summary = (
    <span className={styles.historySummary}>
      <span><strong>{workout.name}</strong><time dateTime={workout.date}>{formatDate(workout.date)}</time></span>
      <span>{t('progress.historySummary', {
        exerciseCount: formatNumber(exercises.length),
        setCount: formatNumber(completedSetCount),
        volume: formatNumber(Math.round(kgToDisplayWeight(volumeKg, unit))), unit,
      })}</span>
    </span>
  )

  if (!exercises.length && durationSeconds === undefined && !workout.notes) {
    return <article className={styles.historyRow}>{summary}</article>
  }
  return (
    <details className={styles.historyRow}>
      <summary>
        {summary}
        <MorphIcon icon={ChevronDown} size={18} aria-hidden="true" reducedMotion="user" />
      </summary>
      <div className={styles.historyDetails}>
        {durationSeconds !== undefined && <p>{t('workoutSummary.durationLabel')} <strong>{formatDuration(durationSeconds)}</strong></p>}
        {exercises.length > 0 && (
          <ol>
            {exercises.map((exercise) => (
              <li key={exercise.workoutExerciseId}>
                <strong>{exercise.name}</strong>
                <span>
                  {t('workoutSummary.setsOfTotal', { completed: exercise.completedSetCount, total: exercise.totalSetCount })}
                  {exercise.bestLoadKg !== undefined && ` · ${t('workoutSummary.bestLoad', { load: formatNumber(kgToDisplayWeight(exercise.bestLoadKg, unit)), unit })}`}
                </span>
              </li>
            ))}
          </ol>
        )}
        {workout.notes && <p>{workout.notes}</p>}
      </div>
    </details>
  )
}
