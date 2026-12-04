import { expect, test } from '@playwright/test'

test.use({ hasTouch: true })

test('selects muscles on either figure and returns to the full map', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./#/progress')

  const card = page.getByRole('heading', { name: 'Muscle readiness' }).locator('..')
  const map = card.getByRole('group', { name: 'Front and back muscle readiness map' })
  const front = map.getByRole('group', { name: 'Front body', exact: true })
  const back = map.getByRole('group', { name: 'Back body', exact: true })
  const selector = card.getByRole('combobox', { name: 'Muscle', exact: true })

  await expect(selector).toHaveValue('')
  await expect(front.getByRole('button', { name: /^Chest,/ })).toHaveCount(2)
  await expect(back.getByRole('button', { name: /^Hamstrings,/ })).toHaveCount(2)
  const chest = front.getByRole('button', { name: /^Chest, right side,/ })
  const hamstrings = back.getByRole('button', { name: /^Hamstrings, left side,/ })
  await expect(front.locator('[data-body="male"]').getByRole('button', { name: /^Chest, right side,/ })).toHaveCount(1)
  await expect(back.locator('[data-body="female"]').getByRole('button', { name: /^Hamstrings, left side,/ })).toHaveCount(1)
  expect((await chest.boundingBox())!.x).toBeLessThan((await front.getByRole('button', { name: /^Chest, left side,/ }).boundingBox())!.x)
  expect((await hamstrings.boundingBox())!.x).toBeLessThan((await back.getByRole('button', { name: /^Hamstrings, right side,/ }).boundingBox())!.x)
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await card.scrollIntoViewIfNeeded()
  await card.screenshot({ path: test.info().outputPath('muscle-readiness-overview.png'), scale: 'css' })

  await chest.locator('path').first().tap()
  await expect(chest).toHaveAttribute('aria-pressed', 'true')
  await expect(selector).toHaveValue('chest')
  await expect(card.getByRole('heading', { name: 'Chest', exact: true })).toBeVisible()

  await hamstrings.press('Space')
  await expect(chest).toHaveAttribute('aria-pressed', 'false')
  await expect(hamstrings).toHaveAttribute('aria-pressed', 'true')
  await expect(selector).toHaveValue('hamstrings')
  await expect(card.getByRole('heading', { name: 'Hamstrings', exact: true })).toBeVisible()

  await selector.selectOption('')
  await expect(hamstrings).toHaveAttribute('aria-pressed', 'false')
  await expect(card.getByRole('heading', { name: 'Hamstrings', exact: true })).toHaveCount(0)

  await page.setViewportSize({ width: 320, height: 700 })
  await expect(card).toBeVisible()
  expect(await card.evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(Math.ceil((await card.boundingBox())!.width))
  expect((await selector.boundingBox())!.height).toBeGreaterThanOrEqual(44)
})
