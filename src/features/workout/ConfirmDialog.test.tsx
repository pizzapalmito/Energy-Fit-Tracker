import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ConfirmDialog } from './ConfirmDialog'

it('opens on Cancel, keeps Tab in the dialog and restores focus on Escape', async () => {
  const confirm = vi.fn()
  const user = userEvent.setup()
  function Harness() {
    const [open, setOpen] = useState(false)
    return <>
      <button onClick={() => setOpen(true)}>Discard session</button>
      {open && <ConfirmDialog title="Discard workout?" description="This ends the session." confirmLabel="Discard"
        destructive onCancel={() => setOpen(false)} onConfirm={confirm} />}
    </>
  }
  render(<Harness />)
  const opener = screen.getByRole('button', { name: 'Discard session' })
  await user.click(opener)
  const cancel = screen.getByRole('button', { name: 'Cancel' })
  const discard = screen.getByRole('button', { name: 'Discard' })
  expect(cancel).toHaveFocus()
  await user.tab({ shift: true })
  expect(discard).toHaveFocus()
  await user.tab()
  expect(cancel).toHaveFocus()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(opener).toHaveFocus()
  expect(confirm).not.toHaveBeenCalled()
})
