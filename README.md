# Energy Fit Tracker

Energy Fit Tracker is a private, offline-first workout tracker built as an installable progressive web app. It stores training data locally in IndexedDB and does not require an account, subscription, backend, or remote AI service.

## Preview the interface redesign

This folder contains the local `0.1.1-beta.4` candidate, based on GitHub `main` at `648f8db`. Double-click **Preview redesign.cmd** on Windows to open the production build. The launcher uses localhost port 4187 and the dependencies already available in this workspace. Close its terminal window to stop serving. The first visit needs the local server running to cache the app.

Browser storage belongs to each origin. This preview has its own workout history, separate from GitHub Pages. Opening it does not import, replace, or delete a workout on Pages.

See [the redesign review](docs/interface-redesign/README.md) for screen captures and validation.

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
