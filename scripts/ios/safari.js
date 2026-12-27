// Runs inside Safari on a fresh loopback origin. Use only synthetic inputs.
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const first = selector => document.querySelector(selector)
const all = selector => Array.from(document.querySelectorAll(selector))
const errors = JSON.parse(sessionStorage.getItem('issues') || '[]')
window.addEventListener('error', event => errors.push(event.message))
window.addEventListener('unhandledrejection', event => errors.push(String(event.reason)))
async function send(data) {
  const response = await fetch('/evidence', { method: 'POST', body: JSON.stringify(data) })
  if (!response.ok) throw Error('Evidence upload failed')
}
async function waitFor(predicate, label) {
  for (let i = 0; i < 450; i++) {
    const value = predicate()
    if (value) return value
    await sleep(100)
  }
  throw Error('Timed out waiting for ' + label)
}
const button = name => all('button').find(el =>
  (el.getAttribute('aria-label') || el.textContent).trim() === name && el.getClientRects().length && !el.disabled)
async function press(name) {
  const el = await waitFor(() => button(name), name)
  el.click()
  await sleep(250)
}
async function visit(tab) {
  const link = await waitFor(() => first('nav a[href="#/' + tab + '"]'), tab)
  link.click()
  await waitFor(() => location.hash === '#/' + tab && first('main h1'), tab)
  await sleep(400)
}
async function fill(selector, value) {
  const input = await waitFor(() => first(selector), selector)
  input.focus()
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}
function checkControls(screen) {
  const controls = [first(load), first(reps), ...all('[data-focus="true"] button:not([id$="-delete"])')]
  for (const el of controls) {
    if (!el) throw Error('Missing workout input')
    const box = el.getBoundingClientRect()
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
    if (box.top < 0 || box.bottom > first('nav').getBoundingClientRect().top + 1 || !el.contains(hit)) {
      errors.push('Obstructed ' + (el.getAttribute('aria-label') || el.id) + ' on ' + screen + ' at y=' + Math.round(box.bottom))
    }
  }
}

async function shot(screen) {
  document.activeElement?.blur()
  await document.fonts.ready
  await sleep(650)
  button('Later')?.click()
  window.scrollTo(0, 0)
  await sleep(650)
  if (screen === '04-workout' || screen === '06-reloaded') checkControls(screen)
  const width = document.documentElement.clientWidth
  const overflow = document.documentElement.scrollWidth - width
  const tabs = all('nav a').map(el => Math.round(el.getBoundingClientRect().height))
  const font = Array.from(document.fonts).find(f => f.family.includes('Mona Sans'))?.status
  await send({ screen, width, height: innerHeight, overflow, tabs, font,
    title: first('main h1')?.textContent, platform: navigator.userAgent })
  if (overflow > 1 || tabs.length !== 5 || tabs.some(h => h < 44) || font !== 'loaded') {
    errors.push('Layout or font check failed on ' + screen)
  }
}
const load = '[data-focus="true"] input[id$="-load"]'
const reps = '[data-focus="true"] input[id$="-reps"]'
const lift = 'Barbell Bench Press - Medium Grip'
async function test() {
  if (sessionStorage.getItem('resume') !== 'yes') {
    await waitFor(() => /Catalog:.*up to date/i.test(document.body.innerText), 'catalog')
    await shot('01-today')
    await visit('exercises')
    await waitFor(() => document.body.innerText.includes('374 of 374'), '374 exercises')
    await waitFor(() => first('main li img')?.naturalWidth, 'exercise image')
    await shot('02-exercises')
    await visit('settings')
    await waitFor(() => document.body.textContent.includes('v' + expectedVersion), 'app version')
    await shot('03-settings')
    await visit('today')
    const name = await waitFor(() => first('#workout-name'), 'workout name')
    name.closest('details').open = true
    await fill('#workout-name', 'Upper body')
    await press('Start workout')
    await press('+ Add exercise')
    await fill('input[type="search"]', lift)
    const pick = await waitFor(() => all('button').find(b => b.textContent.includes(lift)), lift)
    pick.click()
    await press('View ' + lift + ' demonstration')
    const timeline = await waitFor(() => first('[role="dialog"] input[type="range"]:enabled'), '3D demonstration')
    if (button('Play')) await press('Play')
    const start = timeline.value
    await waitFor(() => timeline.value !== start && first('[role="dialog"] canvas[data-angle]'), 'moving repetition')
    await press('Pause')
    await press('X-ray')
    await waitFor(() => first('[role="dialog"] [data-xray="true"] canvas'), 'exercise X-ray')
    await shot('03-demo')
    await press('Close demonstration')
    await press('+ Add Set')
    await fill(load, '60')
    await fill(reps, '7')
    document.activeElement?.blur()
    window.scrollTo(0, 0)
    await send({ video: 'start' })
    let frames = 0, previous = 0, maxGapMs = 0, request
    function measure(time) {
      if (previous) maxGapMs = Math.max(maxGapMs, time - previous)
      previous = time
      frames++
      request = requestAnimationFrame(measure)
    }
    request = requestAnimationFrame(measure)
    await sleep(900)
    await press('Increase Load (kg)')
    await sleep(550)
    await press('Increase Reps')
    await waitFor(() => first(load)?.value === '62.5' && first(reps)?.value === '8', 'increments')
    await press('+ Add Set')
    await sleep(500)
    await waitFor(() => all('input[id$="-load"]').length === 2, 'second set')
    await press('+ Add Set')
    await waitFor(() => all('input[id$="-load"]').length === 3, 'three sets')
    await sleep(650)
    await press('Set 2')
    await sleep(650)
    await press('Set 1')
    await sleep(650)
    await press('Mark complete')
    await waitFor(() => first('[aria-label="Rest timer"]'), 'rest timer')
    await sleep(850)
    await press('Pause')
    await sleep(500)
    await press('Resume')
    await sleep(950)
    cancelAnimationFrame(request)
    await send({ video: 'stop', animation: { frames, maxGapMs: Math.round(maxGapMs) } })
    await shot('04-workout')
    await visit('today')
    await waitFor(() => button('Resume workout'), 'active workout')
    await shot('05-active')
    await press('Resume workout')
    await waitFor(() => first(load), 'next set')
    sessionStorage.setItem('issues', JSON.stringify(errors))
    sessionStorage.setItem('resume', 'yes')
    await fill(reps, '9')
    location.reload()
    return
  }

  await waitFor(() => first('#session-name')?.value === 'Upper body', 'saved workout')
  await waitFor(() => first(load)?.value === '62.5' && first(reps)?.value === '9', 'pending set after reload')
  await waitFor(() => button('Completed') && first('[aria-label="Rest timer"]'), 'completed set and timer')
  await shot('06-reloaded')
  await press('Finish workout')
  await waitFor(() => location.hash.includes('/summary/') && document.body.textContent.includes('Upper body'), 'summary')
  await shot('07-summary')
  await visit('progress')
  await waitFor(() => document.body.textContent.includes('Upper body'), 'workout history')
  await waitFor(() => first('main [data-view="3d"] canvas[data-angle], main [data-view="2d"] svg[data-filtered]'), 'anatomy')
  await shot('08-progress')
  await press('2D')
  await waitFor(() => first('main [data-view="2d"] svg[data-filtered]'), '2D muscle map')
  await visit('settings')
  await press('Light')
  await waitFor(() => document.documentElement.dataset.theme === 'light', 'light theme')
  await shot('09-light')
  if (errors.length) throw Error(errors.join(', '))
  await send({ done: true })
}
test().catch(error => send({ error: String(error), route: location.hash, errors,
  visible: document.body.innerText.slice(0, 700) }))
