import { CatalogImage } from '../../catalog/CatalogImage'
import { ImageDevelopmentNotice } from '../../catalog/ImageDevelopmentNotice'
import { useId, useMemo, useRef, useState } from 'react'
import type { Exercise } from '../../domain/models'
import type { Muscle } from '../../data/types'
import { db as appDb } from '../../data/appDatabase'
import type { RepwiseDatabase } from '../../data/db'
import { useI18n } from '../../i18n/I18nContext'
import { ScreenTitle } from '../../app/shell/ScreenTitle'
import { equipmentLabel, difficultyLabel, movementPatternLabel, muscleLabel, type Translator } from '../../i18n/enumLabels'
import { useExerciseCatalog } from './useExerciseCatalog'
import { DEFAULT_FILTERS, collectFilterOptions, filterExercises, hasActiveFilters, type ExerciseFilters } from './filterExercises'
import { ExerciseDetail } from './ExerciseDetail'
import styles from './ExercisesPage.module.css'

export function ExercisesPage({ db = appDb }: { db?: RepwiseDatabase }) {
  const { t } = useI18n()
  const catalog = useExerciseCatalog(db)
  const [descending, setDescending] = useState(false)
  const [filters, setFilters] = useState<ExerciseFilters>(DEFAULT_FILTERS)
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | undefined>()

  const searchId = useId()
  const searchRef = useRef<HTMLInputElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const muscleId = useId()
  const equipmentId = useId()
  const difficultyId = useId()
  const movementId = useId()
  const moreFiltersId = useId()
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false)
  const activeFilters = (['muscleId', 'equipment', 'difficulty', 'movementPattern'] as const)
    .filter(key => filters[key] !== 'all')
    .map(key => ({
      key,
      label: key === 'muscleId' ? muscleLabel(t, filters[key])
        : key === 'equipment' ? equipmentLabel(t, filters[key])
          : key === 'difficulty' ? difficultyLabel(t, filters[key]) : movementPatternLabel(t, filters[key]),
    }))

  const exercises = catalog.status === 'ready' ? catalog.exercises : []
  const muscles: Muscle[] = catalog.status === 'ready' ? catalog.muscles : []
  const filterOptions = useMemo(() => collectFilterOptions(exercises), [exercises])
  const results = useMemo(() => { const matches = filterExercises(exercises, filters); return descending ? matches.reverse() : matches }, [exercises, filters, descending])
  const selectedExercise = useMemo(() => exercises.find((e) => e.id === selectedExerciseId), [exercises, selectedExerciseId])

  function update<K extends keyof ExerciseFilters>(key: K, value: ExerciseFilters[K]) {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <section className={styles.page}>
      <ScreenTitle>{t('exercises.title')}</ScreenTitle>

      {catalog.status === 'loading' && (
        <p role="status" aria-live="polite" className={styles.status}>
          {t('exercises.loading')}
        </p>
      )}

      {catalog.status === 'blocked-error' && (
        <p role="alert" className={styles.statusError}>
          {t('exercises.loadError', { message: catalog.message })}
        </p>
      )}

      {catalog.status === 'ready' && (
        <>
          {catalog.catalogNotice && (
            <p role="status" aria-live="polite" className={styles.notice}>
              {catalog.catalogNotice}
            </p>
          )}

          <div className={styles.controls}>
            <div className={`${styles.field} ${styles.searchField}`}>
              <label htmlFor={searchId}>{t('exercises.searchLabel')}</label>
              <div className={styles.searchBox}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></svg>
              <input
                ref={searchRef}
                id={searchId}
                type="search"
                placeholder={t('exercises.searchPlaceholder')}
                value={filters.query}
                onChange={(e) => update('query', e.target.value)}
              />
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor={muscleId}>{t('exercises.muscleLabel')}</label>
              <select id={muscleId} value={filters.muscleId} onChange={(e) => update('muscleId', e.target.value)}>
                <option value="all">{t('exercises.allMuscles')}</option>
                {muscles.map((m) => (
                  <option key={m.id} value={m.id}>
                    {muscleLabel(t, m.id)}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor={equipmentId}>{t('exercises.equipmentLabel')}</label>
              <select id={equipmentId} value={filters.equipment} onChange={(e) => update('equipment', e.target.value)}>
                <option value="all">{t('exercises.allEquipment')}</option>
                {filterOptions.equipment.map((e) => (
                  <option key={e} value={e}>
                    {equipmentLabel(t, e)}
                  </option>
                ))}
              </select>
            </div>

            <button type="button" ref={toggleRef} className={styles.moreToggle} aria-expanded={moreFiltersOpen} aria-controls={moreFiltersId} onClick={() => setMoreFiltersOpen((open) => !open)}>
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M3 7h4m6 0h8M3 17h9m6 0h3"/><circle cx="10" cy="7" r="3"/><circle cx="15" cy="17" r="3"/></svg>
              <span>{t('exercises.moreFilters')}</span>{' '}
              {activeFilters.length > 0 && <span className={styles.moreCount}>{activeFilters.length}</span>}
            </button>

            <div id={moreFiltersId} className={styles.moreFilters} data-open={moreFiltersOpen}>
              <div className={styles.field}>
                <label htmlFor={difficultyId}>{t('exercises.difficultyLabel')}</label>
                <select id={difficultyId} value={filters.difficulty} onChange={(e) => update('difficulty', e.target.value as ExerciseFilters['difficulty'])}>
                  <option value="all">{t('exercises.allDifficulties')}</option>
                  <option value="beginner">{t('difficulty.beginner')}</option>
                  <option value="intermediate">{t('difficulty.intermediate')}</option>
                  <option value="advanced">{t('difficulty.advanced')}</option>
                </select>
              </div>

              <div className={styles.field}>
                <label htmlFor={movementId}>{t('exercises.movementLabel')}</label>
                <select id={movementId} value={filters.movementPattern} onChange={(e) => update('movementPattern', e.target.value)}>
                  <option value="all">{t('exercises.allMovements')}</option>
                  {filterOptions.movementPatterns.map((m) => (
                    <option key={m} value={m}>
                      {movementPatternLabel(t, m)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

          </div>

          {!moreFiltersOpen && activeFilters.length > 0 && (
            <div className={styles.filters}>
              {activeFilters.map(({ key, label }) => (
                <button type="button" key={key} aria-label={t('exercises.removeFilter', { label })}
                  onClick={() => { update(key, 'all'); toggleRef.current?.focus({ preventScroll: true }) }}>
                  {label}<span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          )}
          <div className={styles.artNotice}><ImageDevelopmentNotice /></div>
          <div className={styles.resultsBar}>
            <p role="status" aria-live="polite" className={styles.resultCount}>
              {t('exercises.resultCount', { shown: results.length, total: exercises.length })}
            </p>
            {hasActiveFilters(filters) && (
              <button type="button" className={styles.clearButton} onClick={() => {
                setFilters(DEFAULT_FILTERS)
                searchRef.current?.focus()
              }}>
                {t('exercises.clearFilters')}
              </button>
            )}
            <button type="button" className={styles.sortButton} aria-pressed={descending} onClick={() => setDescending((value) => !value)}>
              {descending ? 'Z–A ↓' : 'A–Z ↑'}
            </button>
          </div>

          {results.length === 0 ? (
            <p className={styles.status}>{t('exercises.noResults')}</p>
          ) : (
            <ul className={styles.list}>
              {results.map((exercise) => (
                <li key={exercise.id}>
                  <button type="button" className={styles.card} onClick={() => setSelectedExerciseId(exercise.id)}>
                    <span aria-hidden="true" className={styles.media}><CatalogImage loading="lazy" relativePath={exercise.media[0]} alt="" fallbackClassName={styles.cardImageFallback} /></span>
                    <span className={styles.cardContent}>
                    <span className={styles.cardName}>{exercise.name}</span>
                    <span className={styles.cardMuscle}>{primaryMuscleNames(t, exercise)}</span>
                    <span className={styles.cardMeta}>
                      {equipmentLabel(t, exercise.equipment[0] ?? 'bodyweight')} · {difficultyLabel(t, exercise.difficulty)}
                    </span></span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {selectedExercise && <ExerciseDetail db={db} exercise={selectedExercise} onClose={() => setSelectedExerciseId(undefined)} />}
        </>
      )}
    </section>
  )
}

function primaryMuscleNames(t: Translator, exercise: Exercise): string {
  const primary = exercise.muscles.filter((m) => m.weight >= 1).map((m) => muscleLabel(t, m.muscleId))
  if (primary.length > 0) return primary.join(', ')
  const first = exercise.muscles[0]
  return first ? muscleLabel(t, first.muscleId) : t('exercises.unspecifiedMuscle')
}
