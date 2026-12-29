# PITWALL Renewal Phase 2–5 review — 2026-12-29

## Phase 2: circuit engine / data
Existing repository 18ctid94/f1-pitwall pinned to main 580728b4122ffbc9ebae5ba32451fa1bdf83d049. Existing 25 SVGs and processed paths retained. New F1DB SVGs: sepang-1, portimao-1, istanbul-1 at revision 1d456ade96225c8b2a104e5c026169a2ffbee0a2, normalized through svgpathtools path bounds to 320×200 (16 px padding). 47 races across 2026 and 2027 reference 27 unique layouts, all drawable. Imola retained but absent from those seasons.
No MultiViewer dependency, no live external browser requests.

### Geometry experiment
Existing normalized samples (501 per layout), existing SVG path centerline and bacinger pinned GeoJSON LineStrings compared. Longitude scaled by cos(mean latitude), latitude inverted for screen Y. Both closed tracks arc-length resampled 500 points. Searched cyclic shift, reverse traversal, reflection; least-squares similarity transform. RMS normalized to reference bounding-box diagonal. This is a shape fit, NOT a georeferencing/landmark certification. Figure-eight topology requires lap-order attention. No reflection was selected in any pilot.

| Layout | External points | Ordered normalized RMSE | Max ordered error (XY) | SVG sample max nearest error (XY) | Length reference / external |
|---|---:|---:|---:|---:|---:|
| Bahrain | 94 | 2.751% | 18.002 | 0.296 | 5412 / 5412 m |
| Suzuka | 172 | 0.326% | 2.112 | 0.279 | 5807 / 5807 m |
| Silverstone | 135 | 0.184% | 0.947 | 0.223 | 5891 / 5891 m |
| Madring | 116 | 0.801% | 6.792 | 0.282 | 5416 / 5474 m |

Decision: retain F1DB shape for rendering. Bacinger only for independent local comparison; no coordinate overlays from these fits. Bahrain reverse traversal selected and high max error, so no automatic landmark mapping. Madring length difference 58 m and source layout revision uncertainty. Suzuka and Silverstone promising but no official labelled coordinates supplied by either source. A low fit error cannot establish corner numbering, start line or timing sector boundaries. Existing Bahrain coordinates are approximate and remain clearly marked in UI. Other annotations held pending manual FIA-based verification. 2026 Bahrain GP held at Sepang per pinned data; do not match by GP name.

Machine-readable result: public/circuits/audit.json. Re-run script: python scripts/circuit-audit.py BASELINE_INPUT_DIR (requires numpy, scipy, svgpathtools). Input directory structure: public/pilot-circuits.json (subset of existing public/circuits.json, four exact layoutId entries); bacinger/circuits/{bh-2002,jp-1962,gb-1948,es-2026}.geojson from https://github.com/bacinger/f1-circuits/tree/fda4a2f74728fa033c81ba8d3b628966a4a095d2 . Raw external GeoJSON not packaged; read from pinned source separately if repeating.
FIA source documents are verification references, not redistributed assets:
- Bahrain 2025 V4: https://www.fia.com/system/files/decision-document/2025_bahrain_grand_prix_-_event_notes_-_circuit_map_v4.pdf
- Japan 2026: https://www.fia.com/system/files/decision-document/2026_japanese_grand_prix_-_competition_notes_-_circuit_map_pit_lane_drawing_emergency_exits_map_battery_containment_area_and_red_zone.pdf
- British 2026 discovery candidate: https://www.fia.com/system/files/decision-document/2026_british_grand_prix_-_competition_notes_-_circuit_map_pit_lane_drawing_emergency_exits_map_and_red_zone.pdf
- Spanish 2026 discovery candidate: https://www.fia.com/system/files/decision-document/2026_spanish_grand_prix_-_competition_notes_-_circuit_map_pit_lane_drawing_and_emergency_exits_map.pdf
The latter two are URLs recorded in existing reference-report.json. Official landmark coordinate extraction and manual sign-off not completed. Do not infer that official sector data is validated.

## Phase 3: new UI
React 18 / TypeScript Vite, original desktop sidebar and mobile bottom nav, shared styling and no official logos. Home, schedule, race details, standings, circuit library, settings. State and data flow use static assets and hash navigation. Existing UI not copied from KERB.

## Phase 4: personalization / game tools
Follow multiple teams in settings and select followed team as theme. Default neutral dark and red accent. Language and season saved locally. New keys: pitwall.renewal.preferences.v1, pitwall.renewal.season.v1. Existing game companion linked but not embedded; no migration or modification of previous records. Future integration may add internal game page with verified original build and legacy storage tests.

## Phase 5: release gate
- 11 automated Node tests + production TypeScript/Vite build.
- Local Chromium browser QA: 33 checks passed; five viewport widths (320, 390, 540, 768, 1440) × five primary pages; route refresh, language and theme persistence, standings, search, approximate Bahrain marker, no unhandled errors. See browser-qa.json.
- Existing repo main unchanged; exact baseline had missing src/i18n/ko.ts and scripts/check-i18n.mjs, so no verified original full build. Do not overwrite the established deployment.
- Manual actual device QA, public preview deployment, data update operational approval, official FIA landmark registration, legacy integration/release rollback checks remain open.
- Build release as isolated preview first, review, then choose migration routing; do not replace legacy site until authorized.
