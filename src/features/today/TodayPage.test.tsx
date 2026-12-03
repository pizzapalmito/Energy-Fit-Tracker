import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it } from 'vitest'
import { createDatabase, type RepwiseDatabase } from '../../data/db'
import { finishWorkout, startWorkout } from '../workout/workoutActions'
import { TodayPage } from './TodayPage'

let db: RepwiseDatabase
let counter = 0
beforeEach(async () => {
  db = createDatabase(`today-journal-${++counter}`)
  await db.open()
})

function renderJournal() {
  return render(<MemoryRouter initialEntries={['/today']}><Routes>
    <Route path="/today" element={<TodayPage db={db} />} />
    <Route path="/workout" element={<h1>Workout editor</h1>} />
  </Routes></MemoryRouter>)
}

it('starts directly from the cover with the optional name disclosure closed', async () => {
  const user = userEvent.setup()
  renderJournal()
  const button = await screen.findByRole('button', { name: 'Start workout' })
  expect(screen.getByText('Name your workout').closest('details')).not.toHaveAttribute('open')
  await user.click(button)
  expect(await screen.findByRole('heading', { name: 'Workout editor' })).toBeVisible()
  expect((await db.workouts.toArray()).map(({ name, status }) => [name, status])).toEqual([['Workout', 'active']])
})

it('shows the saved session, this week’s recorded days, and a link to the previous summary', async () => {
  const user = userEvent.setup()
  const previous = await startWorkout(db, 'Evening row')
  await finishWorkout(db, previous)
  await startWorkout(db, 'Morning press')
  renderJournal()
  expect(await screen.findByRole('heading', { name: 'Morning press' })).toBeVisible()
  expect(screen.getByRole('link', { name: /Evening row/ })).toHaveAttribute('href', `/workout/summary/${previous.id}`)
  expect(within(screen.getByRole('region', { name: 'This week' })).getAllByRole('listitem')).toHaveLength(7)
  expect(screen.getAllByLabelText(/, Completed$/)).toHaveLength(1)
  expect(screen.queryByRole('button', { name: 'Start workout' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Resume workout' }))
  expect(await screen.findByRole('heading', { name: 'Workout editor' })).toBeVisible()
})
