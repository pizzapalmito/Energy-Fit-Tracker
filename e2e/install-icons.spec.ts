import { expect, test } from '@playwright/test'
import sharp from 'sharp'

test('Safari and the install manifest serve opaque Velocity icons at the app base', async ({ page }) => {
  await page.goto('./')
  const link = (rel: string) => page.locator(`head link[rel="${rel}"]`)
  const href = (rel: string) => link(rel).evaluate((node: HTMLLinkElement) => node.href)

  async function checkIcon(url: string, size: number, maskable = false) {
    const name = `velocity-${maskable ? 'maskable-' : ''}${size}.png`
    expect(url).toBe(new URL(`icons/${name}`, page.url()).href)
    const response = await page.request.get(url)
    expect(response.status()).toBe(200)
    expect(await sharp(await response.body()).metadata()).toMatchObject({
      format: 'png', width: size, height: size, hasAlpha: false,
    })
  }

  await expect(link('apple-touch-icon')).toHaveAttribute('sizes', '180x180')
  await checkIcon(await href('apple-touch-icon'), 180)
  await checkIcon(await href('icon'), 32)

  const manifestUrl = await href('manifest')
  const manifest = await (await page.request.get(manifestUrl)).json() as {
    icons: Array<{ src: string, sizes: string, purpose: string, type: string }>
  }
  for (const [size, purpose] of [[192, 'any'], [512, 'any'], [512, 'maskable']] as const) {
    const icon = manifest.icons.find(item => item.sizes === `${size}x${size}` && item.purpose === purpose)
    if (!icon) throw new Error(`Missing ${size}px ${purpose} icon`)
    expect(icon.type).toBe('image/png')
    await checkIcon(new URL(icon.src, manifestUrl).href, size, purpose === 'maskable')
  }
})
