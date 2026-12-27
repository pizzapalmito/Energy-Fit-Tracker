import { execFile, spawn } from 'node:child_process'
import { promisify } from 'node:util'
import { setTimeout as delay } from 'node:timers/promises'
import { mkdir, readFile, writeFile, appendFile } from 'node:fs/promises'
import { join } from 'node:path'
import { preview } from 'vite'

const out = process.argv[2]
const local = process.argv[3] === '--webkit'
const { SIM_ID, SIM_LABEL, GITHUB_SHA, GITHUB_STEP_SUMMARY } = process.env
if (!out || (!local && !SIM_ID)) throw Error('Expected an output directory and SIM_ID')
await mkdir(out, { recursive: true })
const base = '/Energy-Fit-Tracker/'
const version = JSON.parse(await readFile('package.json', 'utf8')).version
const index = await readFile('dist/index.html', 'utf8')
const driver = await readFile(new URL('safari.js', import.meta.url), 'utf8')
const report = { version, sha: GITHUB_SHA, device: local ? 'Playwright WebKit' : SIM_LABEL, screens: [] }
const run = promisify(execFile)
// A cold Simulator can spend more than two minutes launching Safari.
const sim = (...args) => run('xcrun', ['simctl', ...args], { timeout: args[0] === 'launch' ? 300000 : 120000 })
let page, browser, finish, timer, recorder
const movie = join(out, 'workout.mp4')

// Record just the interactions. Screenshot capture on a slow simulator can
// take seconds per frame and would leave long pauses in the clip.
async function startVideo() {
  if (recorder || report.video) throw Error('Unexpected second recording')
  const child = spawn('xcrun', ['simctl', 'io', SIM_ID, 'recordVideo', '--codec=h264', movie],
    { stdio: ['ignore', 'ignore', 'pipe'] })
  const closed = new Promise(resolve => {
    child.once('error', error => resolve({ error }))
    child.once('close', (code, signal) => resolve({ code, signal }))
  })
  recorder = { child, closed }
  const ready = new Promise(resolve => child.stderr.on('data', chunk => {
    process.stderr.write(chunk)
    if (/recording started/i.test(String(chunk))) resolve()
  }))
  await Promise.race([ready, delay(4000, undefined, { ref: false }), closed.then(() => { throw Error('Recorder exited during start') })])
  await delay(800)
}

async function stopVideo() {
  if (!recorder) throw Error('Recorder was never started')
  const { child, closed } = recorder
  recorder = undefined
  child.kill('SIGINT') // simctl finalizes the MP4 on interrupt
  const status = await Promise.race([closed, delay(30000, null, { ref: false })])
  if (!status) {
    child.kill('SIGKILL')
    throw Error('Timed out finalizing the simulator video')
  }
  if (status.error) throw status.error
  const { stdout } = await run('xcrun', ['swift', 'scripts/ios/check-video.swift', movie], { timeout: 90000 })
  report.video = { path: 'workout.mp4', seconds: Number(stdout.trim()) }
  console.log('Verified simulator recording', report.video)
}
const result = new Promise(resolve => { finish = resolve })
async function capture(name) {
  if (!/^[a-z0-9-]+$/.test(name)) throw Error('Invalid screen name')
  const file = join(out, name + '.png')
  if (local) await page.screenshot({ path: file })
  else await sim('io', SIM_ID, 'screenshot', file)
}

// Only the test server adds the driver. The build and deployed PWA stay unchanged.
async function handle(req, res, next) {
  const path = req.url.split('?')[0]
  if (path === base || path === base + 'index.html') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    return res.end(index.replace('</body>', '<script defer src="/qa.js"></script></body>'))
  }
  if (path === '/qa.js') {
    res.setHeader('Content-Type', 'text/javascript')
    return res.end('const expectedVersion = ' + JSON.stringify(version) + ';\n' + driver)
  }
  if (path !== '/evidence' || req.method !== 'POST') return next()
  if (req.headers.origin !== 'http://' + req.headers.host) {
    res.writeHead(403).end()
    return
  }
  let body = ''
  for await (const chunk of req) {
    body += chunk
    if (body.length > 65536) throw Error('Unexpected report size')
  }
  const event = JSON.parse(body)
  console.log(event)
  if (event.video === 'start' && !local) await startVideo()
  if (event.video === 'stop') {
    report.animation = event.animation
    if (!local) await stopVideo()
  }
  if (event.screen) {
    await capture(event.screen)
    report.screens.push(event)
  }
  res.end('ok')
  if (event.error || event.done) finish(event)
}

const server = await preview({
  configFile: false, base, preview: { host: '127.0.0.1', port: 4548, strictPort: true },
  plugins: [{
    name: 'simulator-evidence',
    configurePreviewServer({ middlewares }) {
      middlewares.use((req, res, next) => handle(req, res, next).catch(error => {
        res.writeHead(500).end()
        finish({ error: String(error) })
      }))
    }
  }]
})
try {
  const url = 'http://127.0.0.1:4548' + base + '#/today'
  timer = setTimeout(() => finish({ error: 'Safari did not finish within 10 minutes' }), 600000)
  if (local) {
    const { webkit, devices } = await import('playwright')
    browser = await webkit.launch()
    page = await browser.newPage(devices['iPhone 13'])
    page.on('pageerror', error => console.error(error))
    await page.goto(url)
  } else {
    // Hide Safari's own first-run TipKit popover on this disposable simulator.
    await sim('launch', '--terminate-running-process', SIM_ID, 'com.apple.mobilesafari',
      '-com.apple.TipKit.HideAllTips', '1')
    await delay(4000)
    await sim('openurl', SIM_ID, url)
  }
  const outcome = await result
  Object.assign(report, outcome)
  if (!outcome.done || outcome.error || report.screens.length !== 10 || (!local && !report.video)) {
    await capture('failure')
    throw Error(outcome.error || 'Missing screenshots')
  }
} finally {
  clearTimeout(timer)
  if (recorder) await stopVideo().catch(error => console.error(error))
  await writeFile(join(out, 'results.json'), JSON.stringify(report, null, 2))
  if (GITHUB_STEP_SUMMARY) {
    await appendFile(GITHUB_STEP_SUMMARY, ['## ' + report.device + ' · ' + version,
      ...report.screens.map(s => '- ' + s.screen + ' · ' + s.width + ' × ' + s.height),
      report.video ? '- workout.mp4 · ' + report.video.seconds.toFixed(1) + ' s' : '',
      report.error || ''].join('\n'))
  }
  await browser?.close()
  await server.close()
}
