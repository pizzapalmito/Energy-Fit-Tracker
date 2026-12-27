# Energy Fit Tracker

Energy Fit Tracker is a private, offline-first workout tracker built as an installable progressive web app. It stores training data locally in IndexedDB and does not require an account, subscription, backend, or remote AI service.

## Preview Velocity

This folder supports a local preview of Velocity `0.1.1-beta.12`. Double-click **Preview redesign.cmd** on Windows to open the production build. The launcher uses localhost port 4187 and the dependencies already available in this workspace. Close its terminal window to stop serving. The first visit needs the local server running to cache the app.

In **Progress → Muscle readiness**, choose Male or Female and switch between 2D and 3D. Use **X-ray** to show or hide the underlying skeleton. Drag horizontally or use the arrow keys to rotate the 3D figure. Tap a region or choose a muscle from the menu to review its estimated readiness and recent training. In 3D, select the magnifier to inspect that muscle up close. The figures are illustrations and share the same workout data. The app remembers your display choices for the current tab and falls back to 2D if WebGL 2 is unavailable.

Open any of the 374 catalog exercises in **Exercises** to see its **3D demo**. Drag horizontally or use the arrow keys to rotate. Pause, scrub through the repetition, replay, or tap **1×** for half speed. Male and Female follow the body choice in Progress. Turn on **X-ray** to see joint positions. Red highlights the primary muscles and orange shows the secondary muscles from the catalog. The color changes are illustrative and do not measure muscle activation.

The movements are procedural illustrations. The Iron Cross and One-Arm Kettlebell Swings demonstrations follow the approved artwork because their catalog entries have no written steps. **Illustration** opens the original artwork for comparison. Reduced motion starts playback paused. The viewer releases its WebGL resources when you close the exercise or switch to the illustration.

Browser storage belongs to each origin. This preview has its own workout history, separate from GitHub Pages. Opening it does not import, replace, or delete a workout on Pages.

See the [Velocity review](docs/interface-redesign/velocity-0.1.1-beta.6.md) for screen captures and validation.

## iPhone simulator tests

[Run iOS Safari](https://github.com/pizzapalmito/Energy-Fit-Tracker/actions/workflows/ios-safari.yml) manually with **Run workflow**, or open a pull request targeting main. Each push to main also runs it. The workflow skips private repositories and uses only standard GitHub-hosted macOS runners. No Apple credentials are needed.

Each job opens a local production build in Simulator Safari. The compact profile prefers an SE or mini and falls back to a standard iPhone. The Pro profile selects an available Pro model. Check the run summary for the actual devices and OS versions. Download the two **ios-safari** artifacts within two days for native PNG screenshots, JSON results and a short H.264 `workout.mp4` recording. The runner decodes two frames before accepting the movie. All sessions are synthetic.

The test driver uses DOM events to log sets, recover edits on reload, finish a workout and check history. It checks fonts, page overflow, tab heights and whether the logging controls are visible and unobstructed. Frame intervals in the recording window are diagnostic only. Inspect screenshots for rendering problems. Keyboard entry, VoiceOver, background timers and Home Screen installation still need the [physical iPhone checks](docs/release-and-apple-roadmap.md).

To debug the driver locally with Playwright WebKit installed, run `npm run build` and then `node scripts/ios/run.mjs test-results/ios-driver --webkit`. This mode uses a browser profile without Apple Simulator.

## Development

Requires Node.js 20.15 or newer within the Node 20 line.

```powershell
npm install
npm run dev
npm run validate
npm run test:e2e
```

The production build uses `/Energy-Fit-Tracker/` as its GitHub Pages base path. Override `BASE_PATH` only for local or custom-domain deployments.

The staged product release checklist, real-iPhone acceptance gate, Swift conversion sequence, StoreKit/CloudKit design, and App Store operating instructions are in [`docs/release-and-apple-roadmap.md`](docs/release-and-apple-roadmap.md).

## Data and privacy

Workout data stays in the browser unless the user explicitly downloads a backup or CSV export. Browser storage is not a substitute for backups; Energy Fit Tracker provides reminders and validated restore tools.

Recovery and progression values are transparent training estimates, not medical advice.

## Third-party material

Exercise metadata and demonstration sources are tracked in [`docs/licenses`](docs/licenses). No third-party asset is packaged without a recorded source revision and redistribution basis.

## Current catalog selection

The owner-selected catalog contains 374 modern muscle-highlight exercises. All 91 other seeded records are retired from new selection while history and assets remain intact. Read [the selection policy](docs/catalog/SELECTION-POLICY.md) before catalog or import changes. Run `npm run catalog:policy` to verify the pinned cohort and artwork hashes.
