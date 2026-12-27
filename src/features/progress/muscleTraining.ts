import type { Workout, WorkoutExercise, WorkoutSet } from '../../domain/models'

interface MuscleSession {
  workout: Workout
  workingSets: number
  exerciseNames: Set<string>
}

/** Scan completed workouts newest first, keeping only the three latest sessions per muscle. */
export function summarizeWorkingSets(
  completed: Workout[],
  exercisesByWorkout: Map<string, WorkoutExercise[]>,
  setsByExercise: Map<string, WorkoutSet[]>,
) {
  let workingSets = 0
  const recentByMuscle = new Map<string, MuscleSession[]>()
  for (const workout of completed) {
    for (const exercise of exercisesByWorkout.get(workout.id) ?? []) {
      const count = setsByExercise.get(exercise.id)?.filter((set) => set.completed && set.type === 'working').length
      if (!count) continue
      workingSets += count

      // Both primary and secondary muscles were trained. Each set counts once per muscle.
      const muscles = new Set(exercise.snapshot.muscles.filter(({ weight }) => weight > 0).map(({ muscleId }) => muscleId))
      for (const muscleId of muscles) {
        const sessions = recentByMuscle.get(muscleId) ?? []
        let session = sessions[sessions.length - 1]
        if (session?.workout.id !== workout.id) {
          if (sessions.length === 3) continue
          session = { workout, workingSets: 0, exerciseNames: new Set() }
          sessions.push(session)
          recentByMuscle.set(muscleId, sessions)
        }
        session.workingSets += count
        session.exerciseNames.add(exercise.snapshot.name)
      }
    }
  }
  return { workingSets, recentByMuscle }
}
