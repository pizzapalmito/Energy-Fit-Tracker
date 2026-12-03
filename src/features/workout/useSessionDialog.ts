import { useEffect, type RefObject } from 'react'

const focusable = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]'

export function useSessionDialog(
  dialog: RefObject<HTMLElement | null>,
  initial: RefObject<HTMLElement | null>,
  close: () => void,
) {
  useEffect(() => {
    const opener = document.activeElement
    const panel = dialog.current
    const bodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const start = initial.current ?? panel?.querySelector<HTMLElement>(focusable) ?? panel
    start?.focus()
    return () => {
      document.body.style.overflow = bodyOverflow
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [dialog, initial])

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') { event.preventDefault(); close(); return }
      if (event.key !== 'Tab') return
      const elements = dialog.current?.querySelectorAll<HTMLElement>(focusable)
      if (!elements?.length) return
      const first = elements[0]!
      const last = elements[elements.length - 1]!
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [dialog, close])
}
