import { useId } from 'react'
import { useI18n } from '../../i18n/I18nContext'
import { muscleLabel, readinessLabel } from '../../i18n/enumLabels'
import { anatomy, femaleRegions, femaleSilhouette, maleSilhouette, neck, type MuscleRegion } from './muscleMapAnatomy'
import { readinessStatus, type MuscleMapRecovery } from './readinessPresentation'
import styles from './MuscleMap.module.css'

type AnatomicalSide = 'left' | 'right' | 'center'

const views = ['front', 'back'] as const
const reflect = 'translate(132 0) scale(-1 1)'
const bodies = ['male', 'female'] as const
const sideLabels = {
  center: 'muscleMap.centerSide',
  left: 'muscleMap.leftSide',
  right: 'muscleMap.rightSide',
} as const
const muscleIds = [...new Set([neck, ...anatomy.front.regions, ...anatomy.back.regions].map(({ muscleId }) => muscleId))]

const legend = [
  { status: 'fatigued', range: '0–25%' },
  { status: 'recovering', range: '26–75%' },
  { status: 'ready', range: '76–100%' },
] as const

function readinessForRegion(entries: MuscleMapRecovery[], side: AnatomicalSide): number {
  const bilateral = entries.find((entry) => !entry.side || entry.side === 'bilateral')
  const sided = side === 'center' ? undefined : entries.find((entry) => entry.side === side)
  return sided?.recommendationReadiness ?? bilateral?.recommendationReadiness ?? 100
}

interface MuscleMapProps {
  recovery: MuscleMapRecovery[]
  selected?: string
  onSelect: (muscleId: string | undefined) => void
}

export function MuscleMap({ recovery, selected, onSelect }: MuscleMapProps) {
  const { t } = useI18n()
  const id = useId()
  const paint = (name: string) => `url(#${id}-${name})`
  const byMuscle = new Map<string, MuscleMapRecovery[]>()
  for (const entry of recovery) byMuscle.set(entry.muscleId, [...(byMuscle.get(entry.muscleId) ?? []), entry])

  function renderRegion(region: MuscleRegion, side: AnatomicalSide, female = false) {
    const { muscleId } = region
    const variant = female ? femaleRegions[muscleId] : undefined
    const shape = variant?.shape ?? region.shape
    const contours = variant?.contours ?? region.contours
    const value = Math.max(0, Math.min(100, readinessForRegion(byMuscle.get(muscleId) ?? [], side)))
    const status = readinessStatus(value)
    const isSelected = selected === muscleId
    const sideLabel = t(sideLabels[side])
    return (
      <g
        key={`${muscleId}-${side}`}
        transform={variant?.transform}
        className={styles.region}
        data-body-side={side}
        data-muscle-id={muscleId}
        data-readiness={Math.round(value)}
        data-status={status}
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}
        aria-label={t('muscleMap.regionAriaLabel', { muscle: muscleLabel(t, muscleId), side: sideLabel, percent: Math.round(value), status: readinessLabel(t, status) })}
        onClick={() => onSelect(muscleId)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            onSelect(muscleId)
          }
        }}
      >
        <path d={shape} className={styles.muscleShape} fill={paint(status)} />
        {status !== 'ready' && <path d={shape} className={styles.texture} fill={paint(`${status}-texture`)} aria-hidden="true" />}
        <path d={contours} className={styles.contours} aria-hidden="true" />
      </g>
    )
  }

  return (
    <div className={styles.wrap}>
      <label className={styles.muscleSelect}>{t('exercises.muscleLabel')}
        <select value={selected ?? ''} onChange={(event) => onSelect(event.currentTarget.value || undefined)}>
          <option value="">{t('exercises.allMuscles')}</option>
          {muscleIds.map((muscleId) => <option key={muscleId} value={muscleId}>{muscleLabel(t, muscleId)}</option>)}
        </select>
      </label>
      <div className={styles.stage}>
        <div className={styles.viewLabels} aria-hidden="true">
          {views.map((view) => (
            <div key={view}>
              {t(view === 'front' ? 'muscleMap.frontLabel' : 'muscleMap.backLabel')}
              <div className={styles.bodyLabels}>
                <span>{t(view === 'front' ? 'muscleMap.maleHalf' : 'muscleMap.femaleHalf')}</span>
                <span>{t(view === 'front' ? 'muscleMap.femaleHalf' : 'muscleMap.maleHalf')}</span>
              </div>
            </div>
          ))}
        </div>
        <svg className={styles.figures} viewBox="0 0 292 320" role="group" aria-label={t('muscleMap.mapAriaLabel')} aria-describedby={`${id}-description`} data-filtered={Boolean(selected)}>
          <desc id={`${id}-description`}>{t('muscleMap.splitDescription')}</desc>
          <defs>
            <linearGradient id={`${id}-body`} x1="0" x2="1" y1=".15" y2=".85">
              <stop className={styles.bodyLight} />
              <stop offset=".48" className={styles.bodyMidtone} />
              <stop offset="1" className={styles.bodyShadow} />
            </linearGradient>
            {legend.map(({ status }) => (
              <radialGradient key={status} id={`${id}-${status}`} data-status={status} cx=".4" cy=".33" r=".74">
                <stop className={styles.muscleLight} />
                <stop offset=".42" className={styles.muscleMidtone} />
                <stop offset="1" className={styles.muscleShadow} />
              </radialGradient>
            ))}
            <pattern id={`${id}-fatigued-texture`} width="5.5" height="5.5" patternUnits="userSpaceOnUse" patternTransform="rotate(43)">
              <path d="M0 0V5.5" className={styles.readinessMark} strokeWidth="1.8" />
            </pattern>
            <pattern id={`${id}-recovering-texture`} width="5.5" height="5.5" patternUnits="userSpaceOnUse">
              <circle cx="2.75" cy="2.75" r=".9" className={styles.readinessMark} />
            </pattern>
          </defs>
          {views.map((view, index) => (
            <g key={view} transform={`translate(${7 + index * 146} 0)`} role="group" aria-label={t(view === 'front' ? 'muscleMap.frontBodyAriaLabel' : 'muscleMap.backBodyAriaLabel')}>
              <ellipse cx="66" cy="312" rx="34" ry="3" className={styles.ground} aria-hidden="true" />
              {bodies.map((body) => {
                const female = body === 'female'
                const mirrored = view === 'front' ? female : !female
                return (
                  <g key={body} transform={mirrored ? reflect : undefined} data-body={body}>
                    <path d={female ? femaleSilhouette : maleSilhouette} className={styles.silhouette} fill={paint('body')} aria-hidden="true" />
                    <path d={anatomy[view].landmarks} className={styles.landmarks} aria-hidden="true" />
                    <path d={anatomy[view].hand} transform={female ? 'translate(7 -1)' : undefined} className={styles.landmarks} aria-hidden="true" />
                    {anatomy[view].regions.map((region) => renderRegion(region, female ? 'left' : 'right', female))}
                  </g>
                )
              })}
              {view === 'front' && renderRegion(neck, 'center')}
              <path d="M66 7V176" className={styles.midline} aria-hidden="true" />
            </g>
          ))}
        </svg>
      </div>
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
