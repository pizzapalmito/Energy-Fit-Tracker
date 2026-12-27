import { useEffect, useId, useRef, useState } from 'react'
import { animate } from 'motion/react'
import { MorphIcon } from 'morphicons/react'
import { Plus, Minus, Check } from 'lucide'
import type { WorkoutSet } from '../../domain/models'
import { useI18n } from '../../i18n/I18nContext'
import type { WeightUnit } from './units'
import { kgToDisplayWeight, displayWeightToKg } from './units'
import type { SetFieldErrors, SetFieldInput } from './validation'
import styles from './SetRow.module.css'

interface NumberFieldProps {
  id: string
  draftKey: string
  increment?: number
  label: string
  value: number | undefined
  error?: string
  min?: number
  max?: number
  inputMode?: 'decimal' | 'numeric'
  onCommit: (value: number | undefined) => Promise<boolean>
}

const DRAFT_PREFIX = 'energy-fit-tracker:set-draft:'

function readDraft(key: string): string | undefined {
  try { return localStorage.getItem(`${DRAFT_PREFIX}${key}`) ?? undefined } catch { return undefined }
}

function writeDraft(key: string, value: string) {
  try { localStorage.setItem(`${DRAFT_PREFIX}${key}`, value) } catch { /* IndexedDB remains the primary persistence path. */ }
}

function clearDraft(key: string, expectedValue: string) {
  try {
    const storageKey = `${DRAFT_PREFIX}${key}`
    if (localStorage.getItem(storageKey) === expectedValue) localStorage.removeItem(storageKey)
  } catch { /* Ignore unavailable localStorage. */ }
}

function NumberField({ increment, id, draftKey, label, value, error, min, max, inputMode = 'decimal', onCommit }: NumberFieldProps) {
  const { t } = useI18n()
  const [text, setText] = useState(() => readDraft(draftKey) ?? (value === undefined ? '' : String(value)))
  const focused = useRef(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!focused.current && readDraft(draftKey) === undefined) setText(value === undefined ? '' : String(value))
  }, [draftKey, value])

  useEffect(() => {
    const pendingDraft = readDraft(draftKey)
    if (pendingDraft !== undefined) commit(pendingDraft)
    // A persisted draft belongs to this stable set/field key. Prop changes do not
    // re-run recovery while the same NumberField remains mounted.
  }, [draftKey])

  /** Commits empty and parseable values immediately; an unparseable in-progress keystroke (e.g. a lone "-") is left uncommitted rather than surfacing a premature error. */
  function commit(rawValue: string) {
    const trimmed = rawValue.trim()
    let write: Promise<boolean> | undefined
    if (trimmed === '') {
      write = onCommit(undefined)
    } else {
      const parsed = Number(trimmed)
      if (!Number.isNaN(parsed)) write = onCommit(parsed)
    }
    if (write) void write.then((saved) => { if (saved) clearDraft(draftKey, rawValue) })
  }

  function change(next: string) {
    writeDraft(draftKey, next)
    setText(next)
    commit(next)
  }

  function stepBy(delta: number) {
    const next = Math.max(min ?? 0, Number(text || 0) + delta)
    change(String(Math.round(next * 100) / 100))
    if (input.current && window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) {
      animate(input.current, { transform: ['translateY(' + (delta > 0 ? 4 : -4) + 'px)', 'translateY(0)'] }, { duration: 0.14, ease: 'easeOut' })
    }
  }

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <input
        ref={input}
        id={id}
        type="number"
        inputMode={inputMode}
        min={min}
        max={max}
        step="any"
        value={text}
        onChange={(e) => change(e.target.value)}
        onFocus={() => { focused.current = true }}
        onBlur={(event) => {
          focused.current = false
          commit(event.currentTarget.value)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {increment && <div className={styles.adjust}>
        <button type="button" aria-label={t('setRow.decrease') + ' ' + label} onClick={() => stepBy(-increment)}>
          <MorphIcon icon={Minus} size={21} reducedMotion="user" />
        </button>
        <button type="button" aria-label={t('setRow.increase') + ' ' + label} onClick={() => stepBy(increment)}>
          <MorphIcon icon={Plus} size={21} reducedMotion="user" />
        </button>
      </div>}
      {error && (
        <p id={`${id}-error`} className={styles.fieldError} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export interface SetRowProps {
  focusedSet?: boolean
  total?: number
  set: WorkoutSet
  index: number
  unit: WeightUnit
  previous: string
  onCommitField: (field: keyof SetFieldInput, value: number | undefined) => Promise<SetFieldErrors>
  onToggleComplete: () => Promise<void>
  onDelete: () => Promise<void>
}

/** One-handed gym logging row. Extended set facts remain preserved in the model but out of the primary UI. */
export function SetRow({ focusedSet, total, set, index, unit, previous, onCommitField, onToggleComplete, onDelete }: SetRowProps) {
  const { t } = useI18n()
  const baseId = useId()
  const [errors, setErrors] = useState<SetFieldErrors>({})
  const [actionError, setActionError] = useState<string>()
  const [deleteRevealed, setDeleteRevealed] = useState(false)
  const deleteRef = useRef<HTMLButtonElement>(null)
  const optionsRef = useRef<HTMLButtonElement>(null)
  const [deleting, setDeleting] = useState(false)
  const [toggling, setToggling] = useState(false)
  const fieldWrites = useRef<Partial<Record<keyof SetFieldInput, { value: number | undefined; promise: Promise<boolean>; settled: boolean }>>>({})
  const pointerStart = useRef<{ x: number; y: number } | undefined>(undefined)

  /**
   * Skips re-requesting a value that's already in flight for the same field (e.g. an immediate on-change
   * commit followed by a blur with the same text), and otherwise chains onto any still-pending write for
   * that field so an older write can never start after — and overwrite — a newer one.
   */
  function commitAndTrack(field: keyof SetFieldInput, value: number | undefined): Promise<boolean> {
    const existing = fieldWrites.current[field]
    if (existing && !existing.settled && existing.value === value) return existing.promise
    setActionError(undefined)
    const runWrite = (): Promise<boolean> => onCommitField(field, value).then((fieldErrors) => {
      setErrors((prev) => ({ ...prev, [field]: fieldErrors[field] }))
      return !fieldErrors[field]
    }).catch(() => {
      // A successful edit in the other field must not clear a failed draft.
      setErrors((prev) => ({ ...prev, [field]: t('setRow.saveError') }))
      return false
    })
    const write = existing && !existing.settled ? existing.promise.then(runWrite) : runWrite()
    const state = { value, promise: write, settled: false }
    fieldWrites.current[field] = state
    void write.finally(() => { state.settled = true })
    return write
  }

  async function toggleComplete() {
    if (toggling || deleting) return
    setToggling(true)
    setActionError(undefined)
    try {
      // Each field's last write waits for its predecessors, including an immediate blur commit.
      const writesSucceeded = await Promise.all(Object.values(fieldWrites.current).map((write) => write.promise))
      if (writesSucceeded.includes(false)) return
      await onToggleComplete()
    } catch {
      setActionError(t('setRow.updateError'))
    } finally {
      setToggling(false)
    }
  }

  async function deleteSet() {
    setDeleting(true)
    setActionError(undefined)
    try {
      await onDelete()
    } catch {
      setDeleting(false)
      setActionError(t('setRow.deleteError'))
    }
  }

  return (
    <li
      className={styles.swipeContainer}
      data-revealed={deleteRevealed}
      data-focus={focusedSet}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && deleteRevealed) {
          setDeleteRevealed(false)
          optionsRef.current?.focus()
        }
      }}
      onPointerDown={(event) => {
        if (event.pointerType === 'touch') pointerStart.current = { x: event.clientX, y: event.clientY }
      }}
      onPointerUp={(event) => {
        const start = pointerStart.current
        pointerStart.current = undefined
        if (!start || event.pointerType !== 'touch') return
        const deltaX = event.clientX - start.x
        const deltaY = event.clientY - start.y
        if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY)) return
        setDeleteRevealed(deltaX < 0)
      }}
    >
      <button
        type="button"
        ref={deleteRef}
        id={`${baseId}-delete`}
        className={styles.deleteButton}
        aria-label={t('setRow.deleteAriaLabel', { index: index + 1 })}
        disabled={deleting || toggling}
        onFocus={() => setDeleteRevealed(true)}
        onClick={() => void deleteSet()}
      >
        {deleting ? '…' : t('setRow.delete')}
      </button>
      <div className={styles.row} data-completed={set.completed}>
        <span className={styles.setNumber} aria-label={t('setRow.setAriaLabel', { index: index + 1 })}>{focusedSet ? <>{t('setRow.setAriaLabel', { index: index + 1 })} <small>/ {total}</small></> : index + 1}</span>
        <span className={styles.previous}>{focusedSet && t('workoutExerciseCard.previousColumn') + ' '}{previous}</span>
        <div className={styles.weightField}>
          <NumberField
            increment={focusedSet ? (unit === 'lb' ? 5 : 2.5) : undefined}
            id={`${baseId}-load`}
            draftKey={`${set.id}:load:${unit}`}
            label={t('setRow.loadLabel', { unit })}
            value={set.loadKg === undefined ? undefined : kgToDisplayWeight(set.loadKg, unit)}
            error={errors.loadKg}
            min={0}
            onCommit={(value) => commitAndTrack('loadKg', value === undefined ? undefined : displayWeightToKg(value, unit))}
          />
        </div>
        <div className={styles.repsField}>
          <NumberField increment={focusedSet ? 1 : undefined} id={`${baseId}-reps`} draftKey={`${set.id}:reps`} label={t('setRow.repsLabel')} value={set.reps} error={errors.reps} min={0} inputMode="numeric" onCommit={(value) => commitAndTrack('reps', value)} />
        </div>
        <button
          type="button"
          className={styles.completeButton}
          aria-label={set.completed ? t('setRow.completed') : t('setRow.markComplete')}
          aria-description={t('setRow.setAriaLabel', { index: index + 1 })}
          aria-pressed={set.completed}
          aria-busy={toggling}
          aria-disabled={toggling || deleting}
          onClick={() => void toggleComplete()}
        >
          {focusedSet && t('setRow.logSet', { index: index + 1 })}
          <MorphIcon icon={focusedSet || set.completed ? Check : Plus} size={19} reducedMotion="user" />
        </button>
        <button type="button" ref={optionsRef} className={styles.rowOptions}
          aria-label={`${t('setRow.setAriaLabel', { index: index + 1 })} · ${t('setRow.delete')}`}
          aria-expanded={deleteRevealed} aria-controls={`${baseId}-delete`}
          onClick={() => {
            setDeleteRevealed(!deleteRevealed)
            if (!deleteRevealed) deleteRef.current?.focus()
          }}>···</button>
        {actionError && <p className={styles.fieldError} role="alert">{actionError}</p>}
      </div>
    </li>
  )
}
