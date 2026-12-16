import { expect, test } from '@playwright/test'

test('keeps the next set accessible after expiry on a compact phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 549 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/today')
  await expect(page.getByText(/Catalog:.*up to date/)).toBeVisible({ timeout: 30_000 })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Start workout').click()
  await button('+ Add exercise').click()
  await page.getByLabel('Search exercises').fill('Alternating Floor Press')
  await page.getByRole('button', { name: /Alternating Floor Press/i }).first().click()
  await button('+ Add Set').click()
  await button('Increase Reps').click()
  await button('+ Add Set').click()
  await button('Mark complete').first().click()
  const timer = page.getByRole('group', { name: 'Rest timer' })
  await expect(timer).toBeVisible()
  async function expire() {
    await button('Pause').click()
    for (let i = 0; i < 12 && await button('Subtract 15 seconds').isVisible(); i++) {
      await button('Subtract 15 seconds').click()
    }
  }
  await expire()
  await expect(timer).toContainText('Rest complete')
  await expect(button('Pause')).toHaveCount(0)
  await expect(button('Resume')).toHaveCount(0)
  await page.evaluate(() => window.scrollTo(0, 0))
  const next = page.locator('[data-focus="true"] button[aria-label="Mark complete"]')
  await expect(next).toBeInViewport({ ratio: 1 })
  const box = (await next.boundingBox())!
  expect(box.y + box.height).toBeLessThanOrEqual((await page.locator('nav').boundingBox())!.y)
  await button('Restart').click()
  await expect(button('Pause')).toBeVisible()
  await expire()
  await button('Add 15 seconds').click()
  await expect(button('Pause')).toBeVisible()
  await button('Subtract 15 seconds').click()
  await button('Dismiss').click()
  await expect(timer).toHaveCount(0)
  await expect(button('Completed')).toHaveCount(1)
})
