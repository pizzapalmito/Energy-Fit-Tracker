import { expect, test, type Page } from '@playwright/test'

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

function readiness(page: Page) {
  const card = page.getByRole('heading', { name: 'Muscle readiness' }).locator('..')
  const map = card.getByRole('group', { name: 'Front and back muscle readiness map' })
  const selector = card.getByRole('combobox', { name: 'Muscle', exact: true })
  const button = (name: string) => card.getByRole('button', { name, exact: true })
  return { card, map, selector, button }
}

test('selects muscles on full male and female 2D maps and clears the selection', async ({ page }) => {
  await page.goto('./#/progress')
  const { card, map, selector, button } = readiness(page)
  await button('2D').tap()
  await expect(button('2D')).toHaveAttribute('aria-pressed', 'true')
  const front = map.getByRole('group', { name: 'Front body', exact: true })
  const back = map.getByRole('group', { name: 'Back body', exact: true })

  await expect(selector).toHaveValue('')
  await expect(button('Male')).toHaveAttribute('aria-pressed', 'true')
  await expect(front).toHaveAttribute('data-body', 'male')
  await expect(back).toHaveAttribute('data-body', 'male')
  await expect(front.getByRole('button', { name: /^Chest,/ })).toHaveCount(2)
  await expect(back.getByRole('button', { name: /^Hamstrings,/ })).toHaveCount(2)
  const chest = front.getByRole('button', { name: /^Chest, right side,/ })
  const hamstrings = back.getByRole('button', { name: /^Hamstrings, left side,/ })
  expect((await chest.boundingBox())!.x).toBeLessThan((await front.getByRole('button', { name: /^Chest, left side,/ }).boundingBox())!.x)
  expect((await hamstrings.boundingBox())!.x).toBeLessThan((await back.getByRole('button', { name: /^Hamstrings, right side,/ }).boundingBox())!.x)
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await card.scrollIntoViewIfNeeded()
  await card.screenshot({ path: test.info().outputPath('muscle-readiness-overview.png'), scale: 'css' })

  await chest.locator('path').first().tap()
  await expect(chest).toHaveAttribute('aria-pressed', 'true')
  await expect(selector).toHaveValue('chest')
  await expect(card.getByRole('heading', { name: 'Chest', exact: true })).toBeVisible()

  await button('Female').tap()
  await expect(button('Female')).toHaveAttribute('aria-pressed', 'true')
  await expect(front).toHaveAttribute('data-body', 'female')
  await expect(back).toHaveAttribute('data-body', 'female')
  await expect(front.getByRole('button', { name: /^Chest,/, pressed: true })).toHaveCount(2)
  await expect(back.getByRole('button', { name: /^Hamstrings,/ })).toHaveCount(2)
  await expect(selector).toHaveValue('chest')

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

async function open3D(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/progress')
  const supportsWebGL2 = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(gl)
  })
  test.skip(!supportsWebGL2, 'This browser cannot create a WebGL 2 context')

  const { card, map, selector, button } = readiness(page)
  const stage = card.locator('[data-view="3d"]')
  const canvas = stage.locator('canvas')
  await expect(button('3D')).toHaveAttribute('aria-pressed', 'true')
  await expect(stage).toHaveAttribute('data-body', 'male')
  await expect(canvas).toHaveAttribute('data-angle', '0')
  return { card, map, selector, button, stage, canvas }
}

test('keeps X-ray visibility, muscle and body across views and supports drag and keyboard rotation', async ({ page }) => {
  const { card, map, selector, button, stage, canvas } = await open3D(page)
  const xray = button('X-ray')
  await expect(xray).toHaveAttribute('aria-pressed', 'true')
  await canvas.scrollIntoViewIfNeeded()
  const { width, height } = (await canvas.boundingBox())!
  await canvas.tap({ position: { x: width * 0.45, y: height * 0.25 } })
  await expect(selector).toHaveValue('chest')
  await expect(card.getByRole('heading', { name: 'Chest', exact: true })).toBeVisible()

  await xray.tap()
  await expect(xray).toHaveAttribute('aria-pressed', 'false')
  await button('Female').tap()
  await expect(stage).toHaveAttribute('data-body', 'female')
  await expect(xray).toHaveAttribute('aria-pressed', 'false')
  await expect(selector).toHaveValue('chest')
  await button('2D').tap()
  await expect(map.getByRole('button', { name: /^Chest,/, pressed: true })).toHaveCount(2)
  await expect(button('Female')).toHaveAttribute('aria-pressed', 'true')
  await button('3D').tap()
  await expect(stage).toHaveAttribute('data-body', 'female')
  await expect(xray).toHaveAttribute('aria-pressed', 'false')
  await xray.tap()
  await expect(xray).toHaveAttribute('aria-pressed', 'true')
  await expect(selector).toHaveValue('chest')

  await selector.selectOption('')
  await button('Back').tap()
  await expect(canvas).toHaveAttribute('data-angle', '180')
  await button('Front').tap()
  await expect(canvas).toHaveAttribute('data-angle', '0')
  await canvas.scrollIntoViewIfNeeded()
  const box = (await canvas.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5, { steps: 6 })
  await page.mouse.up()
  await expect.poll(() => canvas.evaluate((element) => Number(element.getAttribute('data-angle')))).toBeGreaterThan(0)
  await expect(selector).toHaveValue('')

  await selector.selectOption('hamstrings')
  await expect(canvas).toHaveAttribute('data-angle', '180')
  await canvas.press('ArrowLeft')
  await expect(canvas).toHaveAttribute('data-angle', '150')
  await canvas.evaluate((element) => element.dispatchEvent(new Event('webglcontextlost', { cancelable: true })))
  await expect(button('2D')).toHaveAttribute('aria-pressed', 'true')
  await expect(button('Female')).toHaveAttribute('aria-pressed', 'true')
  await expect(map.getByRole('button', { name: /^Hamstrings,/, pressed: true })).toHaveCount(2)
})

test('jumps between the selected muscle and full body without intermediate zooms under reduced motion', async ({ page }) => {
  const { selector, button, canvas } = await open3D(page)
  const zoom = async () => Number(await canvas.getAttribute('data-zoom'))
  await expect.poll(zoom).toBe(1)
  await selector.selectOption('chest')
  await expect(button('Zoom in')).toBeVisible()
  await expect.poll(zoom).toBe(1)

  // Check rendered zoom levels instead of relying on wall-clock animation timing.
  const levels = await canvas.evaluateHandle((element) => {
    const seen = new Set<number>()
    const observer = new MutationObserver(() => seen.add(Number(element.getAttribute('data-zoom'))))
    observer.observe(element, { attributes: true, attributeFilter: ['data-zoom'] })
    return () => {
      observer.disconnect()
      return [...seen]
    }
  })
  await button('Zoom in').tap()
  await expect(button('Full body')).toBeVisible()
  await expect.poll(zoom).toBeGreaterThan(1)
  const closeUp = await zoom()
  await button('Full body').tap()
  await expect(button('Zoom in')).toBeVisible()
  await expect.poll(zoom).toBe(1)
  await expect(selector).toHaveValue('chest')
  expect(new Set(await levels.evaluate((finish) => finish()))).toEqual(new Set([1, closeUp]))
})

test('keeps the 2D map usable when WebGL 2 is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    const prototype = HTMLCanvasElement.prototype
    const original = Object.getOwnPropertyDescriptor(prototype, 'getContext')!.value as HTMLCanvasElement['getContext']
    Object.defineProperty(prototype, 'getContext', {
      value(this: HTMLCanvasElement, type: string, options?: unknown) {
        return type === 'webgl2' ? null : original.call(this, type, options)
      },
    })
  })
  await page.goto('./#/progress')
  const { map, selector } = readiness(page)
  await expect(map).toBeVisible()
  await selector.selectOption('hamstrings')
  await expect(map.getByRole('button', { name: /^Hamstrings,/, pressed: true })).toHaveCount(2)
})
