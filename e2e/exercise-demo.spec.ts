import { expect, test, type Page } from '@playwright/test'

test.use({hasTouch:true, viewport:{width:390,height:844}})

async function openExercise(page:Page) {
  const name = 'Barbell Squat'
  await page.goto('./#/exercises')
  await page.getByLabel('Search',{exact:true}).fill(name)
  await page.getByRole('button').filter({has:page.getByText(name,{exact:true})}).click()
  const dialog = page.getByRole('dialog',{name,exact:true})
  const button = (label:string)=>dialog.getByRole('button',{name:label,exact:true})
  return {dialog,button,canvas:dialog.locator('canvas'),slider:dialog.getByRole('slider')}
}

test('plays, rotates, seeks and switches anatomy at phone size', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  const {dialog,button,canvas,slider} = await openExercise(page)
  if (!await page.evaluate(()=>Boolean(document.createElement('canvas').getContext('webgl2')))) {
    await expect(dialog.getByRole('img')).toBeVisible()
    await expect(button('3D demo')).toBeDisabled()
    return
  }
  await expect(button('Play')).toBeEnabled({timeout:20000})
  await expect(slider).toHaveValue('0')
  await expect(dialog.locator('[data-primary=true]')).toContainText(/Quadriceps/i)
  await expect(dialog.locator('[data-primary=false]')).toContainText(/Glutes/i)
  await button('Play').tap()
  await expect.poll(()=>slider.inputValue()).not.toBe('0')
  await button('Pause').tap()
  await button('Half speed').tap()
  await expect(button('Half speed')).toHaveAttribute('aria-pressed','true')
  await slider.fill('500')
  await button('Female').tap()
  await button('X-ray').tap()
  await expect(dialog.locator('[data-body="female"][data-xray="true"]')).toBeVisible()
  await expect(slider).toHaveValue('500')
  const start = await canvas.getAttribute('data-angle')
  const bounds = (await canvas.boundingBox())!
  await page.mouse.move(bounds.x+50,bounds.y+75)
  await page.mouse.down()
  await page.mouse.move(bounds.x+155,bounds.y+75,{steps:5})
  await page.mouse.up()
  await expect(canvas).not.toHaveAttribute('data-angle',start!)
  expect(await canvas.evaluate((node:HTMLCanvasElement)=>node.width*node.height)).toBeLessThanOrEqual(480000)
  expect(await dialog.evaluate(node=>node.scrollWidth<=node.clientWidth)).toBe(true)
  await page.screenshot({path:test.info().outputPath('exercise-demo.png'),scale:'css'})
  await button('Replay').tap()
  await expect(button('Pause')).toBeVisible()
  await button('Illustration').tap()
  await expect(canvas).toHaveCount(0)
  await expect(dialog.getByRole('img')).toBeVisible()
  await button('3D demo').tap()
  await expect(button('Pause')).toBeEnabled({timeout:20000})
  await canvas.evaluate(node=>node.dispatchEvent(new Event('webglcontextlost')))
  await expect(dialog.getByRole('img')).toBeVisible()
  await expect(button('3D demo')).toBeDisabled()
})

test('retains illustration and instructions without WebGL',async ({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'WebGL2RenderingContext',{value:undefined}))
  const {dialog,button} = await openExercise(page)
  await expect(button('Illustration')).toHaveAttribute('aria-pressed','true')
  await expect(dialog.getByRole('img')).toBeVisible()
  await expect(dialog.getByRole('heading',{name:'Instructions'})).toBeVisible()
})
