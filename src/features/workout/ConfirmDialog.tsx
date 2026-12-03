import { useRef } from 'react'
import { useI18n } from '../../i18n/I18nContext'
import { useSessionDialog } from './useSessionDialog'
import styles from './ConfirmDialog.module.css'

export interface ConfirmDialogProps {
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Accessible confirm/cancel modal for destructive or non-obvious actions (remove exercise, discard workout, finish with no completed sets, duplicate exercise). */
export function ConfirmDialog({ title, description, confirmLabel, cancelLabel, destructive = false, onConfirm, onCancel }: ConfirmDialogProps) {
  const { t } = useI18n()
  const resolvedCancelLabel = cancelLabel ?? t('confirmDialog.cancel')
  const panelRef = useRef<HTMLDivElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  useSessionDialog(panelRef, cancelRef, onCancel)

  return (
    <div className={styles.backdrop} role="presentation" onClick={onCancel}>
      <div ref={panelRef} className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby="confirm-dialog-title" aria-describedby="confirm-dialog-description" onClick={(e) => e.stopPropagation()}>
        <h2 id="confirm-dialog-title">{title}</h2>
        <p id="confirm-dialog-description">{description}</p>
        <div className={styles.actions}>
          <button type="button" ref={cancelRef} className={styles.cancelButton} onClick={onCancel}>
            {resolvedCancelLabel}
          </button>
          <button type="button" className={destructive ? styles.confirmButton : styles.confirmButtonNeutral} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
