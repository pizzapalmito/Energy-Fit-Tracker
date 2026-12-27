import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { createDatabase, type RepwiseDatabase } from '../../data/db'
import { DexieWorkoutRepository } from '../../data/repositories/workoutRepository'
import { addExerciseToWorkout, addSet, completeSet, finishWorkout, startWorkout } from '../workout/workoutActions'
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

it('totals the week and toggles a completed day between its sessions and the latest finish', async ({ onTestFinished }) => {
  // Sunday evening in local time, even where the UTC calendar has reached Monday.
  vi.setSystemTime(new Date(2026, 9, 11, 23, 30))
  onTestFinished(() => { vi.useRealTimers() })
  const user = userEvent.setup()
  const history = new DexieWorkoutRepository(db)
  const at = (hour: number, minute: number) => new Date(2026, 9, 11, hour, minute).toISOString()
  const session = { date: '2026-10-11', status: 'completed' as const, notes: '' }
  await history.saveWorkout({ ...session, id: 'a', name: 'Row', startTime: at(9, 10), endTime: at(9, 25) })
  await history.saveWorkout({ ...session, id: 'b', name: 'Press', startTime: at(9, 0), endTime: at(9, 40) })
  renderJournal()

  const week = within(await screen.findByRole('region', { name: 'This week' }))
  const day = week.getByRole('button', { name: /, Completed$/, pressed: false })
  expect(week.getByText('Minutes').nextElementSibling).toHaveTextContent('55')
  expect(week.getByRole('link', { name: /Press/ })).toHaveAttribute('href', '/workout/summary/b')
  expect(week.queryByRole('link', { name: /Row/ })).not.toBeInTheDocument()

  await user.click(day)
  expect(day).toHaveAttribute('aria-pressed', 'true')
  expect(week.getByRole('link', { name: /Press/ })).toHaveAttribute('href', '/workout/summary/b')
  expect(week.getByRole('link', { name: /Row/ })).toHaveAttribute('href', '/workout/summary/a')

  await user.click(day)
  expect(day).toHaveAttribute('aria-pressed', 'false')
  expect(week.getByText('Last workout')).toBeVisible()
  expect(week.getByRole('link', { name: /Press/ })).toBeVisible()
  expect(week.queryByRole('link', { name: /Row/ })).not.toBeInTheDocument()
})

it('updates active session totals and only marks exercises with all their sets logged as done', async () => {
  const workout = await startWorkout(db, 'Upper body')
  const add = (name: string) => addExerciseToWorkout(db, workout.id, {
    id: name, name, aliases: [], category: 'strength', movementPattern: 'push', difficulty: 'intermediate',
    mechanic: 'compound', equipment: ['barbell'], instructions: [], muscles: [], defaultRestSeconds: 90,
    media: [], source: 'custom', excluded: false,
  })
  const press = await add('Press')
  await add('Dips')
  await completeSet(db, await addSet(db, press.id, 'working', []))
  const next = await addSet(db, press.id, 'working', [])
  renderJournal()

  const cover = await screen.findByRole('region', { name: 'Upper body' })
  expect(cover).toHaveTextContent('1 / 2 Sets completed')
  expect(screen.getByRole('link', { name: /Press.*1 \/ 2/ })).toHaveAttribute('data-done', 'false')
  await completeSet(db, next)
  expect(await screen.findByRole('link', { name: /Press.*2 \/ 2/ })).toHaveAttribute('data-done', 'true')
  expect(cover).toHaveTextContent('2 / 2 Sets completed')
  expect(screen.getByRole('link', { name: /Dips.*0 \/ 0/ })).toHaveAttribute('data-done', 'false')
})
