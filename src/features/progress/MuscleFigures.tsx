import { useId } from 'react'
import { useI18n } from '../../i18n/I18nContext'
import { muscleLabel, readinessLabel } from '../../i18n/enumLabels'
import { anatomy, fascicles, femaleSilhouette, maleSilhouette, neck, type MuscleRegion } from './muscleMapAnatomy'
import { readinessStatus, type MuscleMapRecovery } from './readinessPresentation'
import { legend, readinessForRegion, type AnatomicalSide, type AnatomyBody, type MuscleMapProps, type ViewDirection } from './muscleMapData'
import { SkeletalLayer, SurfaceDetails, VertebralColumn } from './MuscleLayers'
import detail from './MuscleFigures.module.css'
import styles from './MuscleMap.module.css'

const views = ['front', 'back'] as const
const reflect = 'translate(132 0) scale(-1 1)'
const sides = ['right', 'left'] as const
const sideLabels = {
  center: 'muscleMap.centerSide',
  left: 'muscleMap.leftSide',
  right: 'muscleMap.rightSide',
} as const

export function MuscleFigures({ body, recovery, selected, onSelect, xray = true }: MuscleMapProps & { body: AnatomyBody; xray?: boolean }) {
  const { t } = useI18n()
  const id = useId()
  const female = body === 'female'
  const paint = (name: string) => `url(#${id}-${name})`
  const byMuscle = new Map<string, MuscleMapRecovery[]>()
  for (const entry of recovery) byMuscle.set(entry.muscleId, [...(byMuscle.get(entry.muscleId) ?? []), entry])

  const shapesFor = (region: MuscleRegion) => female && region.femaleShapes ? region.femaleShapes : region.shapes

  function renderRegion(region: MuscleRegion, side: AnatomicalSide, view: ViewDirection) {
    const { muscleId } = region
    const fibers = fascicles[view][muscleId]
    const value = Math.max(0, Math.min(100, readinessForRegion(byMuscle.get(muscleId) ?? [], side)))
    const status = readinessStatus(value)
    const isSelected = selected === muscleId
    const toggle = () => onSelect(isSelected ? undefined : muscleId)
    const sideLabel = t(sideLabels[side])
    return (
      <g
        key={`${muscleId}-${side}`}
        transform={female ? region.femaleTransform : undefined}
        className={styles.region}
        data-body-side={side}
        data-muscle-id={muscleId}
        data-readiness={Math.round(value)}
        data-status={status}
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}
        aria-label={t('muscleMap.regionAriaLabel', { muscle: muscleLabel(t, muscleId), side: sideLabel, percent: Math.round(value), status: readinessLabel(t, status) })}
        onClick={toggle}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            if (!event.repeat) toggle()
          }
        }}
      >
        {shapesFor(region).map((shape) => <path key={shape} d={shape} className={styles.muscleShape} fill={paint(status)} />)}
        <g aria-hidden="true" clipPath={paint(`${view}-${muscleId}`)} className={detail.fibers}>
          <path className={detail.fiberShadow} transform="translate(.42 .45)" d={fibers} />
          <path d={fibers} />
        </g>
      </g>
    )
  }

  return (
    <div className={styles.stage} data-view="2d">
      <div className={styles.viewLabels} aria-hidden="true">
        {views.map((view) => (
          <span key={view}>{t(view === 'front' ? 'muscleMap.frontLabel' : 'muscleMap.backLabel')}</span>
        ))}
      </div>
      <svg className={`${styles.figures} ${detail.map}`} data-xray={xray} viewBox="0 0 292 320" role="group" aria-label={t('muscleMap.mapAriaLabel')} aria-describedby={`${id}-description`} data-filtered={Boolean(selected)}>
        <desc id={`${id}-description`}>{t('muscleMap.fullDescription', { body: t(female ? 'muscleMap.femaleHalf' : 'muscleMap.maleHalf') })}</desc>
        <defs>
          {views.map((view) => [...anatomy[view].regions, ...(view === 'front' ? [neck] : [])].map((region) => (
            <clipPath key={`${view}-${region.muscleId}`} id={`${id}-${view}-${region.muscleId}`}>
              <path d={shapesFor(region).join(' ')} />
            </clipPath>
          )))}
          <linearGradient id={`${id}-body`} x1="0" x2="1" y1=".15" y2=".85">
            <stop className={detail.bodyLight} />
            <stop offset=".48" className={detail.bodyMid} />
            <stop offset="1" className={detail.bodyDark} />
          </linearGradient>
          {legend.map(({ status }) => (
            <radialGradient key={status} id={`${id}-${status}`} data-status={status} cx=".4" cy=".33" r=".74">
              <stop className={detail.light} />
              <stop offset=".42" className={detail.mid} />
              <stop offset="1" className={detail.edge} />
            </radialGradient>
          ))}
        </defs>
        {views.map((view, index) => (
          <g key={view} data-body={body} transform={`translate(${7 + index * 146} 0)`} role="group" aria-label={t(view === 'front' ? 'muscleMap.frontBodyAriaLabel' : 'muscleMap.backBodyAriaLabel')}>
            <ellipse cx="66" cy="312" rx="34" ry="3" className={styles.ground} aria-hidden="true" />
            {sides.map((side) => {
              // Anatomical left appears on the viewer's right only in the front view.
              const mirrored = view === 'front' ? side === 'left' : side === 'right'
              return (
                <g key={side} transform={mirrored ? reflect : undefined}>
                  <path d={female ? femaleSilhouette : maleSilhouette} className={styles.silhouette} fill={paint('body')} aria-hidden="true" />
                  {anatomy[view].regions.map((region) => renderRegion(region, side, view))}
                  <SurfaceDetails front={view === 'front'} female={female} />
                  {xray && <SkeletalLayer front={view === 'front'} female={female} />}
                </g>
              )
            })}
            {view === 'front' && renderRegion(neck, 'center', view)}
            {xray && <VertebralColumn front={view === 'front'} />}
          </g>
        ))}
      </svg>
    </div>
  )
}
