import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { createDatabase, type RepwiseDatabase } from '../../data/db'
import { GeneratorPanel } from './GeneratorPanel'

let db: RepwiseDatabase
let counter = 0

beforeEach(async () => {
  counter += 1
  db = createDatabase(`generator-panel-${counter}`)
  await db.open()
})

describe('GeneratorPanel duration input', () => {
  it('focuses a generated plan and clears the old result when its inputs change', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><GeneratorPanel db={db} /></MemoryRouter>)
    const generate = await screen.findByRole('button', { name: 'Generate' })
    const minutes = screen.getByLabelText('Minutes')
    await user.clear(minutes)
    await user.type(minutes, '35')
    await user.click(generate)
    expect(await screen.findByRole('heading', { level: 3 })).toHaveFocus()
    await user.selectOptions(screen.getByLabelText('Goal'), 'strength')
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument()
  })

  it('can be cleared while editing and disables generation until a valid duration is entered', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><GeneratorPanel db={db} /></MemoryRouter>)

    const minutes = await screen.findByLabelText('Minutes')
    const generate = screen.getByRole('button', { name: 'Generate' })
    await user.clear(minutes)
    expect(minutes).toHaveValue(null)
    expect(generate).toBeDisabled()

    await user.type(minutes, '30')
    expect(minutes).toHaveValue(30)
    expect(generate).toBeEnabled()
  })
})
