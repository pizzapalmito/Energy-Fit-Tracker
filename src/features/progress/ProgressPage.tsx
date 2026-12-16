import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { db as appDb } from '../../data/appDatabase'
import type { RepwiseDatabase } from '../../data/db'
import { useLiveQuery } from '../../data/useLiveQuery'
import { DexieExerciseRepository } from '../../data/repositories/exerciseRepository'
import { DexieRecoveryFeedbackRepository } from '../../data/repositories/recoveryFeedbackRepository'
import { DeterministicRecoveryEngine } from '../../engines/recovery/recoveryEngine'
import { useI18n } from '../../i18n/I18nContext'
import { muscleLabel, readinessLabel, subjectiveStateLabel } from '../../i18n/enumLabels'
import { ExerciseDetail } from '../exercises/ExerciseDetail'
import { MuscleMap } from './MuscleMap'
import { readinessStatus } from './readinessPresentation'
import { buildExerciseProgress, trainingConsistency, workoutDurationMinutes } from './progressMetrics'
import { ScreenTitle } from '../../app/shell/ScreenTitle'
import styles from './ProgressPage.module.css'

const CHART_INK = 'var(--accent)'
const CHART_MUTED = 'var(--muted)'
const CHART_RULE = 'var(--rule)'
const CHART_CURSOR = 'var(--surface-raised)'
const CHART_PAPER = 'var(--surface)'

async function readProgress(db: RepwiseDatabase) {
  const workouts = await db.workouts.toArray()
  const exercises = await db.workoutExercises.toArray()
  const sets = await db.sets.toArray()
  const feedback = await new DexieRecoveryFeedbackRepository(db).listAll()
  const completed = workouts.filter((workout) => workout.status === 'completed').sort((a, b) => b.startTime.localeCompare(a.startTime))
  const entries = completed.map((workout) => {
    const workoutExercises = exercises.filter((exercise) => exercise.workoutId === workout.id)
    const ids = new Set(workoutExercises.map((exercise) => exercise.id))
    const workoutSets = sets.filter((set) => ids.has(set.workoutExerciseId) && set.completed)
    const volumeKg = workoutSets.reduce((sum, set) => sum + (set.loadKg ?? 0) * (set.reps ?? 0), 0)
    return { workout, exercises: workoutExercises, sets: workoutSets, volumeKg }
  })
  const recovery = new DeterministicRecoveryEngine().calculate(new Date().toISOString(), workouts, exercises, sets, feedback)
  return { entries, recovery, exercises, sets, workouts, feedback }
}

function localDate() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function ProgressPage({ db = appDb }: { db?: RepwiseDatabase }) {
  const { t, tn, formatNumber, formatDate } = useI18n()
  const data = useLiveQuery(() => readProgress(db), [db])
  const [selectedMuscle, setSelectedMuscle] = useState<string>()
  const [selectedRecordExerciseId, setSelectedRecordExerciseId] = useState<string>()
  const selectedRecordExercise = useLiveQuery(
    () => selectedRecordExerciseId ? new DexieExerciseRepository(db).get(selectedRecordExerciseId) : Promise.resolve(undefined),
    [db, selectedRecordExerciseId],
  )
  const selectedRecovery = data.status === 'ready' ? data.value.recovery.find((entry) => entry.muscleId === selectedMuscle) : undefined
  const todayFeedback = data.status === 'ready' ? data.value.feedback.find((entry) => entry.date === localDate() && entry.muscleId === selectedMuscle) : undefined
  const chartData = useMemo(() => {
    if (data.status !== 'ready') return []
    return data.value.entries.slice(0, 10).reverse().map((entry) => ({ date: entry.workout.date, volume: Math.round(entry.volumeKg) }))
  }, [data])
  const chartDateLabel = (value: string) => formatDate(value, { month: 'short', day: 'numeric' })
  const exerciseProgress = useMemo(() => data.status === 'ready' ? buildExerciseProgress(data.value.exercises, data.value.sets, data.value.workouts) : [], [data])

  async function saveFeedback(subjectiveState: 'very_sore' | 'sore' | 'normal' | 'fresh') {
    if (!selectedMuscle) return
    const date = localDate()
    await new DexieRecoveryFeedbackRepository(db).save({ id: `${selectedMuscle}-${date}`, muscleId: selectedMuscle, date, subjectiveState })
  }

  return (
    <section className={styles.page}>
      <ScreenTitle>{t('progress.title')}</ScreenTitle>
      {data.status === 'loading' && <p role="status">{t('progress.loading')}</p>}
      {data.status === 'error' && <p role="alert">{t('progress.loadError', { message: data.message })}</p>}
      {data.status === 'ready' && (
        <>
          <div className={styles.columns}>
            <section className={styles.readiness}>
              <h2>{t('progress.muscleReadiness')}</h2>
              <MuscleMap recovery={data.value.recovery} selected={selectedMuscle} onSelect={setSelectedMuscle} />
              {!selectedMuscle && data.value.recovery.length > 0 && (
                <div className={styles.ranges}>
                  {[...data.value.recovery].sort((a, b) => a.recommendationReadiness - b.recommendationReadiness).slice(0, 4).map(({ muscleId, recommendationReadiness }) => (
                    <button key={muscleId} type="button" onClick={() => setSelectedMuscle(muscleId)}>
                      <span>{muscleLabel(t, muscleId)}</span>
                      <meter min={0} max={100} value={Math.round(recommendationReadiness)} data-status={readinessStatus(recommendationReadiness)} aria-hidden="true" />
                      <strong>{Math.round(recommendationReadiness)}%</strong>
                    </button>
                  ))}
                </div>
              )}
              {selectedMuscle && (
                <div className={styles.feedback}>
                  <h3>{muscleLabel(t, selectedMuscle)}</h3>
                  <meter key={selectedMuscle} min={0} max={100} value={Math.round(selectedRecovery?.recommendationReadiness ?? 100)} data-status={readinessStatus(selectedRecovery?.recommendationReadiness ?? 100)} aria-label={t('progress.muscleReadiness') + ' · ' + muscleLabel(t, selectedMuscle)} />
                  <p className={styles.readinessSummary}><strong>{Math.round(selectedRecovery?.recommendationReadiness ?? 100)}%</strong> {t('progress.readinessDetail', { status: readinessLabel(t, readinessStatus(selectedRecovery?.recommendationReadiness ?? 100)) })}</p>
                  {selectedRecovery && selectedRecovery.recommendationReadiness !== selectedRecovery.calculatedRecovery && <p>{t('progress.recoveryBeforeFeedback', { percent: Math.round(selectedRecovery.calculatedRecovery) })}</p>}
                  <div>{(['very_sore', 'sore', 'normal', 'fresh'] as const).map((state) => <button key={state} type="button" aria-pressed={todayFeedback?.subjectiveState === state} onClick={() => void saveFeedback(state)}>{subjectiveStateLabel(t, state)}</button>)}</div>
                </div>
              )}
            </section>
          <div className={styles.overview}>
          <div className={styles.metrics}>
            <article className={styles.metricLead}><strong>{formatNumber(data.value.entries.length)}</strong><span>{t('progress.workoutsMetric')}</span></article>
            <article className={styles.metricLead}><strong>{formatNumber(Math.round(data.value.entries.reduce((sum, entry) => sum + entry.volumeKg, 0)))}</strong><span>{t('progress.volumeMetric')}</span></article>
            <article><strong>{formatNumber(data.value.entries.reduce((count, entry) => count + entry.sets.filter((set) => set.type === 'working').length, 0))}</strong><span>{t('progress.workingSetsMetric')}</span></article>
            <article><strong>{trainingConsistency(data.value.entries.map((entry) => entry.workout))}%</strong><span>{t('progress.consistencyMetric')}</span></article>
            <article><strong>{data.value.entries.length === 0 ? 0 : Math.round(data.value.entries.reduce((sum, entry) => sum + workoutDurationMinutes(entry.workout), 0) / data.value.entries.length)}</strong><span>{t('progress.avgMinutesMetric')}</span></article>
            <article><strong>{formatNumber(exerciseProgress.length)}</strong><span>{t('progress.trackedExercisesMetric')}</span></article>
          </div>
          <section className={styles.trend}>
            <h2>{t('progress.volumeTrend')}</h2>
            {chartData.length === 0 ? <div className={styles.emptyChart}><span aria-hidden="true"><svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 4v23h23M11 22v-7m6 7V7m6 15V11"/></svg></span><p>{t('progress.noCompletedWorkouts')}</p></div> : chartData.length === 1 ? (
              <div className={styles.singlePoint}>
                <p className={styles.singleValue}><strong>{formatNumber(chartData[0]!.volume)}</strong><span>{t('progress.volumeSeriesLabel')} · {chartDateLabel(chartData[0]!.date)}</span></p>
                <p className={styles.sparseNote}>{t('progress.sparseTrend')}</p>
              </div>
            ) : (
              <div className={styles.chart} aria-label={t('progress.volumeChartAriaLabel')}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}><CartesianGrid stroke={CHART_RULE} vertical={false} /><XAxis dataKey="date" stroke={CHART_MUTED} tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' }} tickLine={false} tickFormatter={chartDateLabel} /><YAxis stroke={CHART_MUTED} tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' }} tickLine={false} axisLine={false} /><Tooltip cursor={{ fill: CHART_CURSOR }} contentStyle={{ border: `1px solid ${CHART_INK}`, borderRadius: 0, background: CHART_PAPER }} labelFormatter={(label) => typeof label === 'string' || typeof label === 'number' ? chartDateLabel(String(label)) : ''} /><Bar isAnimationActive={false} dataKey="volume" name={t('progress.volumeSeriesLabel')} fill={CHART_INK} maxBarSize={28} /></BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
          </div>
          <section className={styles.recordsPanel}>
            <h2>{t('progress.exerciseRecords')}</h2>
            {exerciseProgress.length === 0 ? <p>{t('progress.noRecords')}</p> : <div className={styles.records}>{exerciseProgress.slice(0, 8).map((metric) => (
              <button type="button" key={metric.exerciseId} className={styles.recordButton} onClick={() => setSelectedRecordExerciseId(metric.exerciseId)}>
                <div><strong>{metric.name}</strong><span>{tn('progress.sessionsCount', metric.sessions)}</span></div>
                <p>{t('progress.recordSummary', { best: formatNumber(metric.bestLoadKg), oneRepMax: formatNumber(metric.estimatedOneRepMaxKg), volume: formatNumber(Math.round(metric.totalVolumeKg)) })}</p>
              </button>
            ))}</div>}
            {selectedRecordExerciseId && selectedRecordExercise.status === 'loading' && (
              <p role="status" className={styles.recordDetailStatus}>{t('progress.recordDetailLoading')}</p>
            )}
            {selectedRecordExerciseId && (selectedRecordExercise.status === 'error' || (selectedRecordExercise.status === 'ready' && !selectedRecordExercise.value)) && (
              <div className={styles.recordDetailStatus} role="alert">
                <p>{selectedRecordExercise.status === 'error' ? t('progress.recordDetailError', { message: selectedRecordExercise.message }) : t('progress.recordDetailMissing')}</p>
                <button type="button" onClick={() => setSelectedRecordExerciseId(undefined)}>{t('progress.recordDetailClose')}</button>
              </div>
            )}
            {selectedRecordExerciseId && selectedRecordExercise.status === 'ready' && selectedRecordExercise.value && (
              <ExerciseDetail db={db} exercise={selectedRecordExercise.value} onClose={() => setSelectedRecordExerciseId(undefined)} />
            )}
          </section>
            <section className={styles.history}>
              <h2>{t('progress.history')}</h2>
              {data.value.entries.length === 0 ? <p>{t('progress.noHistory')}</p> : data.value.entries.map((entry) => (
                <article key={entry.workout.id}><div><strong>{entry.workout.name}</strong><span>{formatDate(entry.workout.date)}</span></div><p>{t('progress.historySummary', { exerciseCount: entry.exercises.length, setCount: entry.sets.length, volume: formatNumber(Math.round(entry.volumeKg)) })}</p></article>
              ))}
            </section>
          </div>
        </>
      )}
    </section>
  )
}
