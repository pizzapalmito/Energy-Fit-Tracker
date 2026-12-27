import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ScreenTitle } from '../../app/shell/ScreenTitle'
import { isBundledProgramSelectable } from '../../catalog/selectionPolicy'
import { useCatalogReadiness } from '../../catalog/useCatalogReadiness'
import { db as appDb } from '../../data/appDatabase'
import type { RepwiseDatabase } from '../../data/db'
import { ActiveWorkoutConflictError } from '../../data/repositories/workoutRepository'
import type { WorkoutTemplate } from '../../data/types'
import { useI18n } from '../../i18n/I18nContext'
import { formatProgramFocus, formatProgramTemplateName } from '../../i18n/builtInProgramPresentation'
import { GeneratorPanel } from '../generator/GeneratorPanel'
import { workoutDurationMinutes } from '../progress/progressMetrics'
import { startWorkout, startWorkoutTemplate } from '../workout/workoutActions'
import { BUILT_IN_PROGRAM } from './builtInProgram'
import { journalCopy } from './journalCopy'
import { useOnlineStatus } from './useOnlineStatus'
import { useTodayData, type TodayData } from './useTodayData'
import { CatalogImage } from '../../catalog/CatalogImage'
import { WeightPlates } from './WeightPlates'
import styles from './TodayPage.module.css'

function Arrow() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 12h15m-6-6 6 6-6 6" />
    </svg>
  )
}

function Activity({ data }: { data: TodayData }) {
  const { t, locale, formatDate, formatNumber } = useI18n()
  const [selectedDate, setSelectedDate] = useState<string>()
  const sessions = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (selectedDate) sessions.current?.scrollIntoView?.({ block: 'nearest' })
  }, [selectedDate])
  const selected = data.weekWorkouts.filter(workout => workout.date === selectedDate)
  const workouts = selected.length ? selected : data.lastCompletedWorkout ? [data.lastCompletedWorkout] : []
  const minutes = data.weekWorkouts.reduce((total, workout) => total + workoutDurationMinutes(workout), 0)
  return (
    <section className={styles.week} aria-labelledby="week-heading">
      <div className={styles.weekHeading}>
        <h2 id="week-heading">{t('today.thisWeek')}</h2>
        <Link to="/progress" aria-label={journalCopy[locale].progress} title={journalCopy[locale].progress}>
          <Arrow />
        </Link>
      </div>
      <dl className={styles.metrics}>
        <div>
          <dt>{t(data.weekWorkouts.length === 1 ? 'today.singleWorkout' : 'progress.workoutsMetric')}</dt>
          <dd>{formatNumber(data.weekWorkouts.length)}</dd>
        </div>
        <div>
          <dt>{t(data.weekCompletedWorkingSetCount === 1 ? 'today.singleWorkingSet' : 'progress.workingSetsMetric')}</dt>
          <dd>{formatNumber(data.weekCompletedWorkingSetCount)}</dd>
        </div>
        <div>
          <dt>{t('generator.minutesLabel')}</dt>
          <dd>{Number.isFinite(minutes) ? formatNumber(minutes) : '—'}</dd>
        </div>
      </dl>
      <ol className={styles.days}>
        {data.days.map(({ date, completed }) => {
          const label = formatDate(date, { weekday: 'long', month: 'short', day: 'numeric' })
          const day = (
            <time dateTime={date} aria-current={date === data.today ? 'date' : undefined} aria-label={completed ? undefined : label}>
              <span aria-hidden="true">{formatDate(date, { weekday: 'narrow' })}</span>
              <b aria-hidden="true">{formatDate(date, { day: 'numeric' })}</b>
            </time>
          )
          return (
            <li key={date} data-today={date === data.today}>
              {completed ? (
                <button
                  type="button"
                  aria-label={`${label}, ${journalCopy[locale].completed}`}
                  aria-pressed={date === selectedDate}
                  aria-controls="day-sessions"
                  onClick={() => setSelectedDate(date === selectedDate ? undefined : date)}
                >
                  {day}
                </button>
              ) : day}
            </li>
          )
        })}
      </ol>
      <div id="day-sessions" ref={sessions} aria-live="polite" className={styles.latest}>
        <span>{selected.length && selectedDate ? formatDate(selectedDate) : t('today.lastWorkout')}</span>
        {workouts.map(workout => (
          <Link key={workout.id} to={`/workout/summary/${workout.id}`}>
            <strong>{workout.name}</strong>
            <small>{selected.length ? formatDate(workout.startTime, { timeStyle: 'short' }) : formatDate(workout.date)}</small>
            <Arrow />
          </Link>
        ))}
        {!workouts.length && <p>{t('today.noCompletedWorkouts')}</p>}
      </div>
    </section>
  )
}

const DAYS_PER_WEEK = 4

function Program({ starting, onStart }: { starting?: string; onStart: (template: WorkoutTemplate) => void }) {
  const { t } = useI18n()
  const [week, setWeek] = useState(1)
  const [day, setDay] = useState(0)
  const templates = BUILT_IN_PROGRAM.slice((week - 1) * DAYS_PER_WEEK, week * DAYS_PER_WEEK)
  const selected = templates[day]
  if (!selected) return null
  const selectable = (template: WorkoutTemplate) =>
    isBundledProgramSelectable(template.exercises.map((entry) => entry.exerciseId))
  return (
    <section className={styles.program} aria-labelledby="program-title">
      <header className={styles.programHeader}>
        <div>
          <p className={styles.kicker}>{t('today.rotationEyebrow')}</p>
          <h2 id="program-title">{t('today.myProgram')}</h2>
        </div>
        <label>
          {t('today.weekLabel')}
          <select
            aria-label={t('today.programWeekAriaLabel')}
            value={week}
            onChange={(event) => setWeek(Number(event.target.value))}
          >
            {[1, 2, 3].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      </header>
      <div className={styles.programGrid}>
        <div className={styles.programList}>
          {templates.map((template, index) => (
            <article key={template.id} data-selected={index === day}>
              <button
                className={styles.programSelect}
                type="button"
                onClick={() => setDay(index)}
                aria-pressed={index === day}
              >
                <strong>{t('today.dayLabel', { letter: String.fromCharCode(65 + index) })}</strong>
                <span>{formatProgramFocus(t, template.name.replace(/^Week \d+ Day [A-D] — /, ''))}</span>
              </button>
              <button
                className={styles.smallButton}
                type="button"
                onClick={() => onStart(template)}
                disabled={Boolean(starting) || !selectable(template)}
              >
                {starting === template.id ? t('common.starting') : t('today.startAction')}
              </button>
            </article>
          ))}
        </div>
        <div className={styles.programDetail} key={selected.id}>
          <p className={styles.kicker}>
            {t('today.contextSelected')} · {t('today.dayLabel', { letter: String.fromCharCode(65 + day) })}
          </p>
          <h3>{formatProgramFocus(t, selected.name.replace(/^Week \d+ Day [A-D] — /, ''))}</h3>
          <p>
            {selected.exercises.length} {t('today.exerciseCountLabel')} ·{' '}
            {selected.exercises.reduce((sum, exercise) => sum + exercise.sets, 0)} {t('today.plannedSetsLabel')}
          </p>
          {!selectable(selected) && <p role="status">{t('today.retiredProgram')}</p>}
          <button
            className={styles.smallButton}
            type="button"
            onClick={() => onStart(selected)}
            disabled={Boolean(starting) || !selectable(selected)}
          >
            {starting === selected.id ? t('common.starting') : t('today.startProgram')}
          </button>
        </div>
      </div>
    </section>
  )
}

export function TodayPage({ db = appDb }: { db?: RepwiseDatabase }) {
  const navigate = useNavigate()
  const { t, locale, formatDate } = useI18n()
  const data = useTodayData(db)
  const catalog = useCatalogReadiness()
  const online = useOnlineStatus()
  const [workoutName, setWorkoutName] = useState<string>()
  const [starting, setStarting] = useState<string>()
  const [startError, setStartError] = useState<string>()
  const copy = journalCopy[locale]

  async function handleStart(template?: WorkoutTemplate) {
    setStarting(template?.id ?? 'manual')
    setStartError(undefined)
    try {
      if (template) await startWorkoutTemplate(db, { ...template, name: formatProgramTemplateName(t, template.name) })
      else await startWorkout(db, workoutName ?? t('common.defaultWorkoutName'))
      void navigate('/workout')
    } catch (error) {
      setStartError(
        error instanceof Error && !(error instanceof ActiveWorkoutConflictError)
          ? error.message
          : t(template ? 'today.startErrorTemplate' : 'today.startErrorManual'),
      )
    } finally {
      setStarting(undefined)
    }
  }

  const active = data.status === 'ready' ? data.value.activeWorkout : undefined
  const session = data.status === 'ready' ? data.value.session : []
  const totalSets = session.reduce((n, entry) => n + entry.sets, 0)
  const completedSets = session.reduce((n, entry) => n + entry.completed, 0)
  const title = active?.name ?? copy.manualTitle
  const longest = Math.max(...title.split(/\s+/).map((word) => word.length))
  const titleSize = longest > 8 || title.length > 18 ? 'small' : longest > 6 ? 'medium' : 'large'
  return (
    <section className={styles.page}>
      <div className={styles.heading}>
        <ScreenTitle>{t('today.title')}</ScreenTitle>
        {data.status === 'ready' && (
          <time dateTime={data.value.today}>
            {formatDate(data.value.today, { weekday: 'short', month: 'short', day: 'numeric' })}
          </time>
        )}
      </div>
      {data.status === 'loading' && <p role="status">{t('today.loadingSummary')}</p>}
      {data.status === 'error' && (
        <p role="alert" className={styles.error}>
          {t('today.loadError', { message: data.message })}
        </p>
      )}
      {data.status === 'ready' && (
        <>
          <div className={styles.overview}>
            <section className={styles.cover} aria-labelledby="session-title">
              <div className={styles.coverContent}>
                <div className={styles.feature}>
                  <div className={styles.art}>
                    <WeightPlates />
                  </div>
                  <p className={styles.coverKicker}>{active ? t('today.workoutInProgress') : copy.session}</p>
                  <h2 id="session-title" data-size={titleSize}>
                    {title}
                  </h2>
                </div>
                {active && session.length ? (
                  <div className={styles.sessionStats}>
                    <span>
                      <b>{session.length}</b> {t(session.length === 1 ? 'today.singleExercise' : 'today.exerciseCountLabel')}
                    </span>
                    <span>
                      <b>{totalSets ? `${completedSets} / ${totalSets}` : 0}</b> {t('workoutSummary.setsLabel')}
                    </span>
                    {totalSets > 0 && (
                      <div className={styles.track} aria-hidden="true">
                        <div style={{ transform: `scaleX(${completedSets / totalSets})` }} />
                      </div>
                    )}
                  </div>
                ) : (
                  <p className={styles.coverDescription}>{active ? copy.resumeDescription : copy.manualDescription}</p>
                )}
                <div className={styles.coverActions}>
                  <button
                    type="button"
                    className={styles.launch}
                    disabled={Boolean(starting)}
                    onClick={() => (active ? void navigate('/workout') : void handleStart())}
                  >
                    {active
                      ? t('today.resumeWorkout')
                      : starting === 'manual'
                        ? t('common.starting')
                        : t('today.startWorkout')}
                    <Arrow />
                  </button>
                  {!active && (
                    <details className={styles.nameDetails}>
                      <summary>{copy.rename}</summary>
                      <label htmlFor="workout-name">{t('today.workoutNameLabel')}</label>
                      <input
                        id="workout-name"
                        value={workoutName ?? t('common.defaultWorkoutName')}
                        onChange={(e) => setWorkoutName(e.target.value)}
                      />
                    </details>
                  )}
                </div>
              </div>
            </section>
            {active && session.length > 0 && (
              <section className={styles.queue}>
                <h2>{t('today.exerciseCountLabel')}</h2>
                {session.map((item) => (
                  <Link key={item.id} to="/workout" state={{ exerciseId: item.id }} data-done={item.sets > 0 && item.completed === item.sets}>
                    <CatalogImage relativePath={item.image} alt="" />
                    <strong>{item.name}</strong>
                    <span>
                      {item.completed} / {item.sets}
                    </span>
                    <Arrow />
                  </Link>
                ))}
              </section>
            )}
            <Activity data={data.value} />
          </div>
          {startError && (
            <p role="alert" className={styles.error}>
              {startError}
            </p>
          )}
          {!active && (
            <>
              <GeneratorPanel db={db} />
              <Program starting={starting} onStart={(template) => void handleStart(template)} />
            </>
          )}
          <div className={styles.system} role="status">
            <span>
              {t('today.catalogLabel')}{' '}
              {catalog.status === 'ready'
                ? t('today.catalogUpToDate', { version: catalog.version })
                : catalog.status === 'loading'
                  ? t('today.catalogLoading')
                  : t('today.catalogError', { message: catalog.message })}
            </span>
            <span>
              {t('today.networkLabel')} {online ? t('today.online') : t('today.offline')}
            </span>
          </div>
        </>
      )}
    </section>
  )
}
