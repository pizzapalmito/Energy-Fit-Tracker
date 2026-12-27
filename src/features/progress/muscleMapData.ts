import { anatomy, neck } from './muscleMapAnatomy'
import type { MuscleMapRecovery } from './readinessPresentation'

export type AnatomicalSide = 'left' | 'right' | 'center'
export type AnatomyBody = 'male' | 'female'
export type ViewDirection = 'front' | 'back'

export interface MuscleMapProps {
  recovery: MuscleMapRecovery[]
  selected?: string
  onSelect: (muscleId: string | undefined) => void
}

export const muscleIds = [...new Set([neck, ...anatomy.front.regions, ...anatomy.back.regions].map(({ muscleId }) => muscleId))]

export const legend = [
  { status: 'fatigued', range: '0–25%' },
  { status: 'recovering', range: '26–75%' },
  { status: 'ready', range: '76–100%' },
] as const

export function readinessForRegion(entries: MuscleMapRecovery[], side: AnatomicalSide): number {
  const bilateral = entries.find((entry) => !entry.side || entry.side === 'bilateral')
  const sided = side === 'center' ? undefined : entries.find((entry) => entry.side === side)
  return sided?.recommendationReadiness ?? bilateral?.recommendationReadiness ?? 100
}

export function muscleDirection(id?: string): ViewDirection {
  return id && anatomy.back.regions.some((region) => region.muscleId === id)
    && !anatomy.front.regions.some((region) => region.muscleId === id) ? 'back' : 'front'
}
