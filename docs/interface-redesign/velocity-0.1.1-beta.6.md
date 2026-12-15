# Velocity · 0.1.1-beta.6

Built from [beta.5](https://github.com/pizzapalmito/Energy-Fit-Tracker/commit/d7a6307649e1653a7aceda30a26efc43d20343dc). Screenshots use an isolated test profile with synthetic sessions. The local preview and GitHub Pages have separate storage.

![Today, workout and progress](velocity-0.1.1-beta.6-phone.png)

![Exercise library and settings](velocity-0.1.1-beta.6-library.png)

![Desktop Today](velocity-0.1.1-beta.6-desktop.png)

## Checks on December 15, 2026

- Opened a beta.5 IndexedDB profile on the same local origin with the Velocity build. Compared all 11 stores before and after viewing the five tabs. No records changed. The profile included a completed workout, an active session, four sets, exercise snapshots and preferences.
- In a separate copy, increased the load and rep count on a pending set and reloaded. The intended set changed from 62.5 kg × 8 to 65 kg × 9. The other sets were unchanged.
- Full validation passed, including 399 tests. Pinned exercise catalog reproduction passed. The selection policy retains 374 selectable exercises and 91 retired records.
- Playwright passed 24 checks across Chromium and mobile WebKit. Two offline cases run only in Chromium on Windows. These pre-release checks did not include physical iPhone validation.
- Vite warns that the main bundle and the dynamically loaded Three.js scene each exceed 500 kB before compression. The offline cache includes the font, scene and static plate fallback.
