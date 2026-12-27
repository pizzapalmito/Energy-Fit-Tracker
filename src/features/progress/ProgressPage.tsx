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
import { kgToDisplayWeight, type WeightUnit } from '../workout/units'
import { useUnit } from '../workout/useUnit'
import { buildWorkoutSummary } from '../workout/workoutSummary'
import { HistoryEntry } from './HistoryEntry'
import { MuscleMap } from './MuscleMap'
import { muscleIds } from './muscleMapData'
import { summarizeWorkingSets } from './muscleTraining'
import { readinessStatus } from './readinessPresentation'
import { buildExerciseProgress, trainingConsistency, workoutDurationMinutes } from './progressMetrics'
import { ScreenTitle } from '../../app/shell/ScreenTitle'
import styles from './ProgressPage.module.css'

const CHART_INK = 'var(--accent)'
const CHART_MUTED = 'var(--muted)'
const CHART_RULE = 'var(--rule)'
const CHART_CURSOR = 'var(--surface-raised)'
const CHART_PAPER = 'var(--surface)'
const CHART_TICK = { fontSize: 11, fontFamily: 'var(--font-mono)' }

function groupById<T>(items: T[], key: (item: T) => string) {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const id = key(item)
    const group = groups.get(id)
    if (group) group.push(item)
    else groups.set(id, [item])
  }
  return groups
}

function volumeForDisplay(kg: number, unit: WeightUnit) {
  return Math.round(kgToDisplayWeight(kg, unit))
}

async function readProgress(db: RepwiseDatabase) {
  const workouts = await db.workouts.toArray()
  const exercises = await db.workoutExercises.toArray()
  const sets = await db.sets.toArray()
  const feedback = await new DexieRecoveryFeedbackRepository(db).listAll()
  const completed = workouts.filter((workout) => workout.status === 'completed').sort((a, b) => b.startTime.localeCompare(a.startTime))
  const exercisesByWorkout = groupById(exercises, (exercise) => exercise.workoutId)
  const setsByExercise = groupById(sets, (set) => set.workoutExerciseId)
  const entries = completed.map((workout) => buildWorkoutSummary(workout, exercisesByWorkout.get(workout.id) ?? [], setsByExercise))
  const { workingSets, recentByMuscle } = summarizeWorkingSets(completed, exercisesByWorkout, setsByExercise)
  const recovery = new DeterministicRecoveryEngine().calculate(new Date().toISOString(), workouts, exercises, sets, feedback)
  return { entries, recovery, exercises, sets, workouts, feedback, workingSets, recentByMuscle }
}

function localDate() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function ProgressPage({ db = appDb }: { db?: RepwiseDatabase }) {
  const { t, tn, formatNumber, formatDate } = useI18n()
  const unit = useUnit(db)
  const data = useLiveQuery(() => readProgress(db), [db])
  const [selectedMuscle, setSelectedMuscle] = useState<string>()
  const [selectedRecordExerciseId, setSelectedRecordExerciseId] = useState<string>()
  const selectedRecordExercise = useLiveQuery(
    () => selectedRecordExerciseId ? new DexieExerciseRepository(db).get(selectedRecordExerciseId) : Promise.resolve(undefined),
    [db, selectedRecordExerciseId],
  )
  const selectedRecovery = data.status === 'ready' ? data.value.recovery.find((entry) => entry.muscleId === selectedMuscle) : undefined
  const muscleSessions = data.status === 'ready' && selectedMuscle ? data.value.recentByMuscle.get(selectedMuscle) : undefined
  const readiness = selectedRecovery?.recommendationReadiness ?? 100
  const status = readinessStatus(readiness)
  const todayFeedback = data.status === 'ready' ? data.value.feedback.find((entry) => entry.date === localDate() && entry.muscleId === selectedMuscle) : undefined
  const chartData = useMemo(() => {
    if (data.status !== 'ready') return []
    return data.value.entries.slice(0, 10).reverse().map((entry) => ({ date: entry.workout.date, volume: volumeForDisplay(entry.volumeKg, unit) }))
  }, [data, unit])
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
              <select aria-label={t('exercises.muscleLabel')} value={selectedMuscle ?? ''}
                onChange={(event) => setSelectedMuscle(event.currentTarget.value || undefined)}>
                <option value="">{t('exercises.allMuscles')}</option>
                {muscleIds.map((id) => <option key={id} value={id}>{muscleLabel(t, id)}</option>)}
              </select>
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
                  <h3 key={selectedMuscle}>{muscleLabel(t, selectedMuscle)}</h3>
                  <meter min={0} max={100} value={Math.round(readiness)} data-status={status} aria-label={t('progress.muscleReadiness') + ' · ' + muscleLabel(t, selectedMuscle)} />
                  <p className={styles.readinessSummary} role="status">
                    <strong key={Math.round(readiness)}>{Math.round(readiness)}%</strong> {t('progress.readinessDetail', { status: readinessLabel(t, status) })}
                  </p>
                  <div role="group" aria-label={muscleLabel(t, selectedMuscle)}>
                    {(['very_sore', 'sore', 'normal', 'fresh'] as const).map((state) => (
                      <button key={state} type="button" aria-pressed={todayFeedback?.subjectiveState === state} onClick={() => void saveFeedback(state)}>
                        {subjectiveStateLabel(t, state)}
                      </button>
                    ))}
                  </div>
                  {selectedRecovery && readiness !== selectedRecovery.calculatedRecovery && <p>{t('progress.recoveryBeforeFeedback', { percent: Math.round(selectedRecovery.calculatedRecovery) })}</p>}
                  <section key={`history-${selectedMuscle}`} className={styles.muscleHistory} aria-labelledby="muscle-history-title">
                    <h4 id="muscle-history-title">{t('progress.recentTraining')}</h4>
                    {muscleSessions ? (
                      <ol>
                        {muscleSessions.map(({ workout, workingSets, exerciseNames }) => (
                          <li key={workout.id}>
                            <strong>{workout.name}</strong>
                            <time dateTime={workout.date}>{formatDate(workout.date)}</time>
                            <span>{tn('progress.muscleWorkingSets', workingSets)} · {[...exerciseNames].join(', ')}</span>
                          </li>
                        ))}
                      </ol>
                    ) : <p>{t('progress.noMuscleHistory')}</p>}
                  </section>
                </div>
              )}
            </section>
          <div className={styles.overview}>
          <div className={styles.metrics}>
            <article className={styles.metricLead}><strong>{formatNumber(data.value.entries.length)}</strong><span>{t('progress.workoutsMetric')}</span></article>
            <article className={styles.metricLead}><strong>{formatNumber(volumeForDisplay(data.value.entries.reduce((sum, entry) => sum + entry.volumeKg, 0), unit))}</strong><span>{t('progress.volumeMetric', { unit })}</span></article>
            <article><strong>{formatNumber(data.value.workingSets)}</strong><span>{t('progress.workingSetsMetric')}</span></article>
            <article><strong>{trainingConsistency(data.value.entries.map((entry) => entry.workout))}%</strong><span>{t('progress.consistencyMetric')}</span></article>
            <article><strong>{data.value.entries.length === 0 ? 0 : Math.round(data.value.entries.reduce((sum, entry) => sum + workoutDurationMinutes(entry.workout), 0) / data.value.entries.length)}</strong><span>{t('progress.avgMinutesMetric')}</span></article>
            <article><strong>{formatNumber(exerciseProgress.length)}</strong><span>{t('progress.trackedExercisesMetric')}</span></article>
          </div>
          <section className={styles.trend}>
            <h2>{t('progress.volumeTrend')}</h2>
            {chartData.length === 0 ? <div className={styles.emptyChart}><span aria-hidden="true"><svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 4v23h23M11 22v-7m6 7V7m6 15V11"/></svg></span><p>{t('progress.noCompletedWorkouts')}</p></div> : chartData.length === 1 ? (
              <div className={styles.singlePoint}>
                <p className={styles.singleValue}><strong>{formatNumber(chartData[0]!.volume)}</strong><span>{t('progress.volumeSeriesLabel', { unit })} · {chartDateLabel(chartData[0]!.date)}</span></p>
                <p className={styles.sparseNote}>{t('progress.sparseTrend')}</p>
              </div>
            ) : (
              <div className={styles.chart} role="group" aria-label={t('progress.volumeChartAriaLabel')}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 4, bottom: 0, left: -8 }}>
                    <CartesianGrid stroke={CHART_RULE} vertical={false} />
                    <XAxis dataKey="date" stroke={CHART_MUTED} tick={CHART_TICK} tickLine={false} tickFormatter={chartDateLabel} />
                    <YAxis stroke={CHART_MUTED} tick={CHART_TICK} tickLine={false} axisLine={false} tickFormatter={(value: number) => formatNumber(value, { notation: 'compact' })} />
                    <Tooltip
                      cursor={{ fill: CHART_CURSOR }}
                      animationDuration={120}
                      contentStyle={{ border: `1px solid ${CHART_RULE}`, borderRadius: 'var(--radius-media)', background: CHART_PAPER }}
                      labelFormatter={(label) => typeof label === 'string' || typeof label === 'number' ? chartDateLabel(String(label)) : ''}
                      formatter={(value) => typeof value === 'number' ? formatNumber(value) : value}
                    />
                    <Bar isAnimationActive="auto" animationDuration={420} animationEasing="ease-out" dataKey="volume" name={t('progress.volumeSeriesLabel', { unit })} fill={CHART_INK} radius={[3, 3, 0, 0]} maxBarSize={28} />
                  </BarChart>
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
                <p>{t('progress.recordSummary', {
                  best: formatNumber(kgToDisplayWeight(metric.bestLoadKg, unit)),
                  oneRepMax: formatNumber(kgToDisplayWeight(metric.estimatedOneRepMaxKg, unit)),
                  volume: formatNumber(volumeForDisplay(metric.totalVolumeKg, unit)), unit,
                })}</p>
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
                <HistoryEntry key={entry.workout.id} entry={entry} unit={unit} />
              ))}
            </section>
          </div>
        </>
      )}
    </section>
  )
}
