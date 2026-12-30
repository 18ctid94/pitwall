# Motorsport editorial refinement

## Changes
- Compact next-race hero: circuit outline beside race title, aligned metrics, next session and race-detail CTA in a single action strip. Season completion count uses actual available race results, not elapsed dates.
- Calendar rows: fixed round/date columns, NEXT/RESULT states and sprint badges remain visible at narrow widths. The current race uses a restrained team-color edge.
- Championship: dedicated position/name/points headings and normalized points bars; home always shows driver rankings independently of the standings tab. No fabricated pre-season results.
- Circuit thumbnails: aligned artwork and metadata, thinner mobile hero path, higher contrast selected approximate corner marker.
- Settings: common section headers, aligned selection, following teams on home. Original angular mark optically centered and enlarged; brand remains separate from team accent.
- Shared SectionHeader, Metric and EmptyState. No added runtime dependencies or changes to datasets, provenance, saved preferences, or legacy.

## QA
- Production build and 11/11 unit/data tests pass. Browser regression: 48/48 checks across 320–1440px in Chromium, including compact hero, filters, points bars, home-rank independence and narrow race details.
- All 12 accent colors exceed 4.5:1 against base and panel surfaces in static token calculation (minimum ~4.56:1 on the panel; not a full accessibility audit).
- CSS gzip ~12.9 KB, JS gzip ~77.1 KB, excluding data. Real Safari/iPhone Duo and full accessibility checks remain pending.
- No changes to production main, official coordinate verification, PWA, or data licensing status.

Previews: [Desktop](editorial-preview-desktop.png), [Mobile](editorial-preview-mobile.png), [Calendar](editorial-preview-calendar.png), [Race](editorial-preview-race.png), [Standings](editorial-preview-standings.png), [Circuits](editorial-preview-circuits.png), [Settings](editorial-preview-settings.png).
