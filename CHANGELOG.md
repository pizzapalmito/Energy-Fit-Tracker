# Changelog

## 0.1.1-beta.12 — 2026-12-27

- New Home Screen shortcuts use the gold Velocity E. The Safari touch icon, browser tab and installable app now share the same artwork.
- On narrow phones, the Progress muscle picker sits below its heading so longer translations fit.

## 0.1.1-beta.11 — 2026-12-27

- Explore all 374 selectable catalog exercises in 3D. Rotate the demonstration, change anatomy, toggle X-ray, and see primary and secondary muscles.
- Pause, scrub, replay or slow a repetition to half speed. Reduced motion starts paused. The original illustrations remain available offline and when 3D is unavailable.


## 0.1.1-beta.10 — 2026-12-27

- Inspect muscle fibers, tendons and skeletal landmarks on the updated male and female figures. Switch the X-ray overlay on or off in 2D and 3D.
- Select a muscle in 3D and use the magnifier to zoom in and rotate the close-up. Return to the full figure without losing the selection.

## 0.1.1-beta.9 — 2026-12-27

- Choose a complete male or female anatomy in Progress. Keep the selected muscle when switching between the 2D map and the interactive 3D figure.
- Rotate the model by dragging, using the arrow keys or choosing Front or Back. Rendering pauses when idle and the 2D map remains available if WebGL 2 fails.
- Select a muscle to see recent training from up to three completed sessions alongside its recovery estimate.

## 0.1.1-beta.8 — 2026-12-27

- Select a recorded day on Today to see every session from that day. Weekly totals include minutes and follow the local calendar used when logging workouts.
- See which sets are complete, how much rest remains and which exercise to resume. Failed edits stay visible and failed completions can be retried.
- Expand workout history in Progress and review volume and records in the selected weight unit. Select a highlighted muscle again to return to the full map.
- Remove an individual exercise filter while keeping the search text and other filters.
- Add motion to navigation, the interactive weight plates, settings, dialogs, training plans, readiness and summaries. Respect the system's reduced motion preference.

## 0.1.1-beta.7 — 2026-12-16

- Keep load, reps and the log button together on compact phones. Add reduced-motion-aware feedback for set changes, exercise details, readiness and workout summaries.
- Defer offline and update notices while logging a workout so they cannot shift the next set behind the navigation bar.
- Replace expired rest controls with extension, restart and dismissal.
- Correct the misplaced arm in Alternating Floor Press and redraw 13 more exercise illustrations after [reviewing the other 373](docs/catalog/muscle-images/review-beta7.md). Keep the same exercise IDs and workout records.
- Record the synthetic logging sequence on both iOS Simulator profiles.

## 0.1.1-beta.6 — 2026-12-15

- Apply Velocity across Today, workout logging, exercise browsing, progress, settings, dialogs and summaries in both appearances. Bundle Mona Sans and the interactive plate artwork for offline use.
- Show the active exercise queue and completed sets on Today. Add a set selector, load and rep controls, and a focused logging view alongside the editable set rows.
- Keep beta.5 workout storage, backup format, exercise selection policy, training calculations and muscle diagrams unchanged.

## 0.1.1-beta.5 — 2026-12-04

- Redraw the front and back muscle readiness figures with male and female anatomy, clearer muscle boundaries, and shaded contours. Make “All muscles” available after any selection.

## 0.1.1-beta.4 — 2026-12-03 (local candidate)

- Rebuild the five main screens and workout summary as a responsive training journal with desktop sidebar navigation and phone tabs.
- Put starting and resuming a session first on Today and reorganize planning, set logging, exercise search, training history, and settings.
- Introduce a graphite and training-green palette for both appearances. Existing sessions, custom exercises, backups, and the approved exercise cohort retain their identities.

## 0.1.1-beta.3 — 2026-10-16

- Pin the owner-selected 374 modern muscle-highlight exercises; retire 91 legacy entries from new selection without deleting assets or workout history.
- Enforce the policy on rebuild, startup, restore, generation, substitution and workout creation. Preserve genuine custom exercises; incompatible bundled programs require a new plan decision.


## 0.1.1-beta.2 — 2026-10-15

- Default to a charcoal dark appearance, with Dark and Light options in Settings. Save the choice locally and restore it across navigation, reloads and offline use.
- Adapt surfaces, status colors, recovery-map artwork, focus and browser/PWA theme color to the selected appearance; preserve the existing light palette and workout data.
- Remove the obsolete header logo and its served asset. The icon generator no longer recreates that header image.
- Document the manifest as the authoritative app version and show that version in Settings.
