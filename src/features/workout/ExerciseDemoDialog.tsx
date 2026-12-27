import { useRef } from 'react'
import { CatalogImage } from '../../catalog/CatalogImage'
import { ImageDevelopmentNotice } from '../../catalog/ImageDevelopmentNotice'
import type { Exercise } from '../../domain/models'
import { useI18n } from '../../i18n/I18nContext'
import styles from './ExerciseDemoDialog.module.css'
import { useSessionDialog } from './useSessionDialog'
import { ExerciseDemo } from '../exercises/demo/ExerciseDemo'

export function ExerciseDemoDialog({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  const { t } = useI18n()
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  useSessionDialog(panelRef, closeRef, onClose)

  return <div className={styles.backdrop} role="presentation" onClick={onClose}>
    <section ref={panelRef} className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="workout-demo-title" onClick={(event) => event.stopPropagation()}>
      <header><h2 id="workout-demo-title">{exercise.name}</h2><button ref={closeRef} type="button" onClick={onClose} aria-label={t('exerciseDemoDialog.closeAriaLabel')}>×</button></header>
      <ExerciseDemo key={exercise.id} exercise={exercise}>
        <CatalogImage relativePath={exercise.media[0]} alt={exercise.name} fallbackClassName={styles.fallback} />
      </ExerciseDemo>
      <div className={styles.imageNotice}><ImageDevelopmentNotice /></div>
    </section>
  </div>
}
