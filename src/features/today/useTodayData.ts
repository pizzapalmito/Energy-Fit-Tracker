import type { Workout } from '../../domain/models'
import type { RepwiseDatabase } from '../../data/db'
import { useLiveQuery, type LiveQueryState } from '../../data/useLiveQuery'
import { DexieSetRepository } from '../../data/repositories/setRepository'
import { DexieWorkoutExerciseRepository } from '../../data/repositories/workoutExerciseRepository'
import { DexieWorkoutRepository } from '../../data/repositories/workoutRepository'
import { todayIsoDate } from '../workout/workoutActions'
import { currentWeekRange, isWithinWeek, weekActivity } from './weekSummary'

export interface TodayData {
  activeWorkout: Workout | undefined
  session: { id: string; name: string; image?: string; sets: number; completed: number }[]
  lastCompletedWorkout: Workout | undefined
  weekWorkouts: Workout[]
  weekCompletedWorkingSetCount: number
  today: string
  days: ReturnType<typeof weekActivity>
}

async function queryTodayData(db: RepwiseDatabase, now: () => Date): Promise<TodayData> {
  const workoutRepo = new DexieWorkoutRepository(db)
  const workoutExerciseRepo = new DexieWorkoutExerciseRepository(db)
  const setRepo = new DexieSetRepository(db)

  const activeWorkout = await workoutRepo.getActive()
  const session = activeWorkout ? await Promise.all(
    (await workoutExerciseRepo.listByWorkout(activeWorkout.id)).map(async entry => {
      const [sets, exercise] = await Promise.all([
        setRepo.listByWorkoutExercise(entry.id), db.exercises.get(entry.exerciseId),
      ])
      return { id: entry.id, name: entry.snapshot.name, image: exercise?.media[0],
        sets: sets.length, completed: sets.filter(set => set.completed).length }
    })
  ) : []
  const completed = await workoutRepo.listHistory()
  // History is ordered by date. Resolve ties so the latest session today comes first.
  completed.sort((a, b) => b.date.localeCompare(a.date) || (b.endTime ?? b.startTime).localeCompare(a.endTime ?? a.startTime))
  const lastCompletedWorkout = completed[0]
  // Anchor calendar arithmetic to the same local date key used when logging.
  const today = todayIsoDate(now())
  const weekRange = currentWeekRange(new Date(`${today}T00:00:00Z`))
  const weekWorkouts = completed.filter((w) => isWithinWeek(w.date, weekRange))

  let weekCompletedWorkingSetCount = 0
  for (const workout of weekWorkouts) {
    const workoutExercises = await workoutExerciseRepo.listByWorkout(workout.id)
    for (const workoutExercise of workoutExercises) {
      const sets = await setRepo.listByWorkoutExercise(workoutExercise.id)
      weekCompletedWorkingSetCount += sets.filter((s) => s.completed && s.type === 'working').length
    }
  }

  return {
    activeWorkout, session, lastCompletedWorkout, weekWorkouts, weekCompletedWorkingSetCount, today,
    days: weekActivity(weekRange, weekWorkouts.map(workout => workout.date)),
  }
}

/** Live Today summary: active workout, last completed workout, and current-week completed-workout/working-set totals. */
export function useTodayData(db: RepwiseDatabase, now: () => Date = () => new Date()): LiveQueryState<TodayData> {
  return useLiveQuery(() => queryTodayData(db, now), [db])
}
