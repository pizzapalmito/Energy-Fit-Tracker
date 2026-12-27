import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MuscleFigures } from './MuscleFigures'
import { femaleSilhouette, maleSilhouette } from './muscleMapAnatomy'
import type { MuscleMapRecovery } from './readinessPresentation'

const leftShoulder: MuscleMapRecovery = {
  muscleId: 'shoulders',
  side: 'left',
  calculatedRecovery: 20,
  recommendationReadiness: 20,
  explanation: [],
  algorithmVersion: 'recovery-v1',
}

describe('MuscleFigures', () => {
  it.each([
    { body: 'male', outline: maleSilhouette },
    { body: 'female', outline: femaleSilhouette },
  ] as const)('draws both sides of each $body view with independent shoulder readiness', ({ body, outline }) => {
    render(<MuscleFigures body={body} recovery={[leftShoulder]} onSelect={vi.fn()} />)

    for (const name of ['Front body', 'Back body']) {
      const view = screen.getByRole('group', { name })
      const silhouettes = [...view.querySelectorAll('path')].filter((path) => path.getAttribute('d') === outline)
      expect(silhouettes).toHaveLength(2)
      expect(within(view).getByRole('button', { name: /^Shoulders, left side, 20 percent/ })).toHaveAttribute('data-status', 'fatigued')
      expect(within(view).getByRole('button', { name: /^Shoulders, right side, 100 percent/ })).toHaveAttribute('data-status', 'ready')
    }
    expect(screen.getAllByRole('button', { name: /^Neck, center,/ })).toHaveLength(1)
  })

  it('keeps the same keyboard control focused and allows deselecting after changing anatomy', () => {
    const onSelect = vi.fn()
    const { rerender } = render(<MuscleFigures body="male" recovery={[]} onSelect={onSelect} />)
    const button = screen.getByRole('button', { name: /^Chest, left side,/ })
    button.focus()
    fireEvent.keyDown(button, { key: 'Enter' })
    expect(onSelect).toHaveBeenLastCalledWith('chest')

    rerender(<MuscleFigures body="female" recovery={[]} selected="chest" onSelect={onSelect} />)
    expect(button).toHaveFocus()
    expect(button).toHaveAttribute('aria-pressed', 'true')
    fireEvent.keyDown(button, { key: ' ' })
    expect(onSelect).toHaveBeenLastCalledWith(undefined)
  })
})
