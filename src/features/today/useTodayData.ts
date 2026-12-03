import type { Workout } from '../../domain/models'
import type { RepwiseDatabase } from '../../data/db'
import { useLiveQuery, type LiveQueryState } from '../../data/useLiveQuery'
import { DexieSetRepository } from '../../data/repositories/setRepository'
import { DexieWorkoutExerciseRepository } from '../../data/repositories/workoutExerciseRepository'
import { DexieWorkoutRepository } from '../../data/repositories/workoutRepository'
import { currentWeekRange, isWithinWeek, weekActivity } from './weekSummary'

export interface TodayData {
  activeWorkout: Workout | undefined
  lastCompletedWorkout: Workout | undefined
  weekCompletedWorkoutCount: number
  weekCompletedWorkingSetCount: number
  today: string
  days: ReturnType<typeof weekActivity>
}

async function queryTodayData(db: RepwiseDatabase, now: () => Date): Promise<TodayData> {
  const workoutRepo = new DexieWorkoutRepository(db)
  const workoutExerciseRepo = new DexieWorkoutExerciseRepository(db)
  const setRepo = new DexieSetRepository(db)

  const activeWorkout = await workoutRepo.getActive()
  const completed = await workoutRepo.listHistory()
  const lastCompletedWorkout = completed[0]

  const asOf = now()
  const weekRange = currentWeekRange(asOf)
  const weekWorkouts = completed.filter((w) => isWithinWeek(w.date, weekRange))

  let weekCompletedWorkingSetCount = 0
  for (const workout of weekWorkouts) {
    const workoutExercises = await workoutExerciseRepo.listByWorkout(workout.id)
    for (const workoutExercise of workoutExercises) {
      const sets = await setRepo.listByWorkoutExercise(workoutExercise.id)
      weekCompletedWorkingSetCount += sets.filter((s) => s.completed && s.type === 'working').length
    }
  }

  return { activeWorkout, lastCompletedWorkout, weekCompletedWorkoutCount: weekWorkouts.length, weekCompletedWorkingSetCount, today: asOf.toISOString().slice(0, 10), days: weekActivity(weekRange, weekWorkouts.map(workout => workout.date)) }
}

/** Live Today summary: active workout, last completed workout, and current-week completed-workout/working-set totals. */
export function useTodayData(db: RepwiseDatabase, now: () => Date = () => new Date()): LiveQueryState<TodayData> {
  return useLiveQuery(() => queryTodayData(db, now), [db])
}
