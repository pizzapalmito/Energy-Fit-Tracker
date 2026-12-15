# Interface redesign review

See the [Velocity review for 0.1.1-beta.6](velocity-0.1.1-beta.6.md) for the current local build.

## Historical beta.4 review

The local candidate is **0.1.1-beta.4**, based on GitHub main at [648f8db](https://github.com/pizzapalmito/Energy-Fit-Tracker/commit/648f8db3f92a2ead72e095ed0f5bfd3cefecefea). The original Windows authoring folder identified itself as 0.1.1-beta.2 and contained unpublished work. This separate repository keeps that work in place. No release or deployment was made.

Open [the screenshot gallery](index.html) for all seven captures. The launcher in the candidate root opens the working production app on localhost port 4187. The Codex embedded browser could not connect to a preview started in the sandbox. The installed Chromium test runner verified the production app separately.

## Validation on December 3, 2026

| Gate | Result | Evidence |
| --- | --- | --- |
| Lint, type checking, brand scan and production build | PASS | Full local validation with the offline service worker generated. Vite reports a chunk over 500 kB. |
| Unit and component tests | PASS | 397 tests across 45 files. |
| Catalog policy and reproduction | PASS | 374 selectable exercises, 91 retired records and 748 approved display slots. The catalog, audit record and all media matched a fresh rebuild using the pinned source. |
| Production browser workflows | PASS | All 12 Chromium workflows passed using the locally installed build 1248. Tests covered 320, 390, 768 and 1440 pixel viewports, four locales, theme persistence, offline reload, workout recovery, backup restore and image fitting. |
| Playwright WebKit and physical iPhone Add to Home Screen | NOT RUN | The local machine has no Playwright WebKit install. Real-device installation remains a release gate. |

The browser run used disposable profiles. It did not migrate existing user data. The app retains the existing IndexedDB and backup formats, catalog policy, and versioned engines.
