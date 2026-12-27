import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createDatabase, type RepwiseDatabase } from '../../data/db'
import type { Workout, WorkoutExercise } from '../../domain/models'
import { ProgressPage } from './ProgressPage'

let db: RepwiseDatabase
let counter = 0

function completedWorkout(id: string, date: string): Workout {
  return { id, date, startTime: `${date}T10:00:00.000Z`, endTime: `${date}T11:00:00.000Z`, name: `Session ${id}`, notes: '', status: 'completed' }
}

beforeEach(async () => {
  counter += 1
  db = createDatabase(`progress-page-${counter}`)
  await db.open()
})

describe('ProgressPage volume trend', () => {
  it('shows the single recorded value and a sparse-data note instead of a one-bar chart', async () => {
    await db.workouts.put(completedWorkout('w-1', '2026-09-01'))
    render(<ProgressPage db={db} />)
    expect(await screen.findByText('One workout recorded. Complete another to see a trend.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Workout volume chart')).not.toBeInTheDocument()
  })

  it('renders the chart once more than one workout is recorded', async () => {
    await db.workouts.bulkPut([completedWorkout('w-1', '2026-09-01'), completedWorkout('w-2', '2026-09-03')])
    render(<ProgressPage db={db} />)
    expect(await screen.findByLabelText('Workout volume chart')).toBeInTheDocument()
    expect(screen.queryByText('One workout recorded. Complete another to see a trend.')).not.toBeInTheDocument()
  })
})

it('supports choosing a muscle without using the map and reflects saved feedback', async () => {
  const user = userEvent.setup()
  render(<ProgressPage db={db} />)
  const muscle = await screen.findByRole('combobox')
  await user.selectOptions(muscle, 'chest')
  const sore = await screen.findByRole('button', { name: 'Sore' })
  expect(sore).toHaveAttribute('aria-pressed', 'false')
  await user.click(sore)
  await waitFor(() => expect(sore).toHaveAttribute('aria-pressed', 'true'))
  const feedback = await db.recoveryFeedback.toArray()
  expect(feedback).toHaveLength(1)
  expect(feedback[0]).toMatchObject({ muscleId: 'chest', subjectiveState: 'sore' })
  await user.selectOptions(muscle, 'quadriceps')
  expect(screen.getByRole('button', { name: 'Sore' })).toHaveAttribute('aria-pressed', 'false')
})

it('shows the latest three completed sessions for a muscle using only relevant working sets and saved snapshots', async () => {
  const user = userEvent.setup()
  const workouts = [1, 2, 3, 4].map((day) => completedWorkout(`w-${day}`, `2026-09-0${day}`))
  workouts.push(
    { ...completedWorkout('active', '2026-09-05'), status: 'active' },
    { ...completedWorkout('discarded', '2026-09-06'), status: 'discarded' },
  )
  await db.workouts.bulkPut(workouts)
  const presses: WorkoutExercise[] = workouts.map(({ id }) => ({
    id: `press-${id}`, workoutId: id, exerciseId: 'retired-press', order: 0, restSeconds: 60, notes: '',
    snapshot: {
      name: 'Archived press', equipment: [], movementPattern: 'push', catalogVersion: 'v1',
      muscles: [{ muscleId: 'chest', weight: 1 }, { muscleId: 'triceps', weight: 0.5 }],
    },
  }))
  const latest = presses[3]!
  await db.workoutExercises.bulkPut([
    ...presses,
    { ...latest, id: 'fly', order: 1, exerciseId: 'fly', snapshot: { ...latest.snapshot, name: 'Fly', muscles: [{ muscleId: 'chest', weight: 1 }] } },
    { ...latest, id: 'curl', order: 2, exerciseId: 'curl', snapshot: { ...latest.snapshot, name: 'Curl', muscles: [{ muscleId: 'biceps', weight: 1 }, { muscleId: 'chest', weight: 0 }] } },
  ])
  await db.sets.bulkPut([
    ...presses.map(({ id }) => ({ id: `set-${id}`, workoutExerciseId: id, setNumber: 1, completed: true, type: 'working' as const })),
    { id: 'fly-1', workoutExerciseId: 'fly', setNumber: 1, completed: true, type: 'working' },
    { id: 'fly-2', workoutExerciseId: 'fly', setNumber: 2, completed: false, type: 'working' },
    { id: 'fly-3', workoutExerciseId: 'fly', setNumber: 3, completed: true, type: 'warmup' },
    { id: 'curl-1', workoutExerciseId: 'curl', setNumber: 1, completed: true, type: 'working' },
  ])
  render(<ProgressPage db={db} />)
  const muscle = await screen.findByRole('combobox')
  const recent = () => within(screen.getByRole('region', { name: 'Recent training' }))
  await user.selectOptions(muscle, 'chest')
  const sessions = recent().getAllByRole('listitem')
  expect(sessions.map((session) => session.querySelector('time')?.dateTime)).toEqual(['2026-09-04', '2026-09-03', '2026-09-02'])
  expect(sessions[0]).toHaveTextContent('Session w-4')
  expect(sessions[0]).toHaveTextContent('2 working sets')
  expect(sessions[0]).toHaveTextContent('Archived press')
  expect(sessions[0]).toHaveTextContent('Fly')
  expect(sessions[0]).not.toHaveTextContent('Curl')
  expect(screen.getByText('working sets').parentElement).toHaveTextContent('6working sets')
  await user.selectOptions(muscle, 'triceps')
  expect(recent().getAllByRole('listitem')[0]).toHaveTextContent('1 working set · Archived press')
  await user.selectOptions(muscle, 'quadriceps')
  expect(recent().getByText('No working sets for this muscle in completed workouts yet.')).toBeVisible()
})

it('can clear the selected muscle directly from either side with the keyboard or pointer', async () => {
  const user = userEvent.setup()
  render(<ProgressPage db={db} />)
  const left = await screen.findByRole('button', { name: /^Chest, left side/ })
  const right = screen.getByRole('button', { name: /^Chest, right side/ })
  await user.click(left)
  expect(right).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('meter', { name: 'Muscle readiness · Chest' })).toHaveValue(100)
  right.focus()
  await user.keyboard('{Enter}')
  expect(screen.getByRole('combobox')).toHaveValue('')
  expect(right).toHaveFocus()
  await user.keyboard(' ')
  await user.click(left)
  expect(right).toHaveAttribute('aria-pressed', 'false')
})

it('displays saved workout details in the preferred unit and keeps incomplete sets out of totals', async () => {
  const user = userEvent.setup()
  await db.workouts.put({ ...completedWorkout('w-1', '2026-09-01'), notes: 'Pause at the bottom' })
  await db.workoutExercises.put({
    id: 'we-1', workoutId: 'w-1', exerciseId: 'bench', order: 0, restSeconds: 60, notes: '',
    snapshot: { name: 'Bench press', muscles: [], equipment: [], movementPattern: 'push', catalogVersion: 'v1' },
  })
  await db.sets.bulkPut([
    { id: 's-1', workoutExerciseId: 'we-1', setNumber: 1, completed: true, type: 'working', loadKg: 50, reps: 5 },
    { id: 's-2', workoutExerciseId: 'we-1', setNumber: 2, completed: false, type: 'working', loadKg: 90, reps: 8 },
  ])
  render(<ProgressPage db={db} />)
  expect(await screen.findByText('Best 50 kg · estimated 1RM 58.3 kg · 250 kg volume')).toBeVisible()
  expect(screen.getByText('working sets').parentElement).toHaveTextContent('1working sets')
  expect(screen.getByText('Pause at the bottom')).not.toBeVisible()
  await user.click(screen.getByText('Session w-1'))
  expect(screen.getByText('1 of 2 sets · best 50kg')).toBeVisible()
  expect(screen.getByText('Pause at the bottom')).toBeVisible()
  expect(screen.getByText('1:00:00')).toBeVisible()

  await db.settings.put({ id: 'default', unit: 'lb' })
  expect(await screen.findByText('Best 110.23 lb · estimated 1RM 128.53 lb · 551 lb volume')).toBeVisible()
  expect(screen.getByText('lb volume').parentElement).toHaveTextContent('551lb volume')
  expect(screen.getByText(/Volume \(lb\)/)).toBeVisible()
  expect(screen.getByText('Exercises 1 · Sets completed 1 · 551 lb')).toBeVisible()
  expect(screen.getByText('1 of 2 sets · best 110.23lb')).toBeVisible()
  await user.click(screen.getByText('Session w-1'))
  expect(screen.getByText('Pause at the bottom')).not.toBeVisible()
  expect(await db.sets.get('s-1')).toMatchObject({ loadKg: 50 })
})
