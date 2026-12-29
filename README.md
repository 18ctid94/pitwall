# PITWALL Renewal v0.5.0-RC2 — independent review package
This is a separately buildable candidate, not an overwrite of the existing GitHub project. It includes the Phase 1 data foundation and a new React/Vite UI, preserving the old deployed game companion by link. Do not unpack into the existing repository root and do not replace its index.html. No remote repository changes, no deployment.

## Preview
Node.js 24 recommended for source tests. Extract into a new directory, open a terminal in that directory, then:
```
npm ci
npm test
npm run dev
```
Open the printed localhost URL. Production build:
```
npm run build
npm run preview
```
The included dist/ is already built and can be served as static files (not by double-clicking file://index.html).
If Python is installed, an alternative without npm installation is:
```
python -m http.server 8765 --directory dist
```
Open http://localhost:8765 . (On systems where the command is python3, substitute python3.)

## Scope
- Home, calendar, race detail/sessions/results, driver/constructor standings, circuit library, settings.
- 2026 and 2027, 47 events, 27 active-season unique layouts. 28 SVGs total including historic Imola.
- Korean/English UI preference, multiple followed teams and selectable team accent (default PITWALL red), isolated localStorage keys. No legacy records read, overwritten, moved or migrated.
- Existing Bahrain 15 schematic corner positions retained, explicit approximate status; official corner coordinates, sectors and pit markers not fabricated for other tracks.
- F1DB snapshot only by default, no remote API fetch in the browser or backend. Jolpica script remains evaluation-only; no optional result JSON packaged; no automatic refresh schedule.
- Static build uses relative base paths. Deployment on a separate preview URL is recommended. Existing game link currently points to https://18ctid94.github.io/f1-pitwall-old/; confirm before production routing. Team colors are illustrative, not official brand assets.
- Snapshot schedule and roster reflect the pinned upstream source, subject to change. User's device timezone used for session clocks; race calendar day is UTC source date.
- Existing app build and legacy game storage regression are not executed by this standalone build. Production promotion requires a separate integration plan and actual-device QA (iOS/Whale/Windows/Mac).

## Documentation
See docs/PHASE-2-5-REVIEW.md and docs/browser-qa.json (when browser QA complete). 

## GitHub Pages
See docs/DEPLOYMENT.md. RC2 adds the Pages workflow and the configurable legacy companion link. Existing RC1 browser QA is historical; see the current deployment checks.
