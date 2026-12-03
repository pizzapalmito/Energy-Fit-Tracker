export interface WeekRange {
  start: string
  end: string
}

/** Monday-start ISO calendar week (UTC) containing `now`. */
export function currentWeekRange(now: Date): WeekRange {
  const day = now.getUTCDay()
  const diffToMonday = (day + 6) % 7
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diffToMonday))
  const sunday = new Date(monday)
  sunday.setUTCDate(monday.getUTCDate() + 6)
  return { start: monday.toISOString().slice(0, 10), end: sunday.toISOString().slice(0, 10) }
}

export function isWithinWeek(date: string, range: WeekRange): boolean {
  return date >= range.start && date <= range.end
}

export function weekActivity(range: WeekRange, dates: readonly string[]) {
  const day = new Date(`${range.start}T00:00:00Z`)
  const datesWithWorkouts = new Set(dates)
  return Array.from({ length: 7 }, () => {
    const date = day.toISOString().slice(0, 10)
    day.setUTCDate(day.getUTCDate() + 1)
    return { date, completed: datesWithWorkouts.has(date) }
  })
}
