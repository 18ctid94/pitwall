# Phase 2 — Design system pilot

Decision: evaluate Mantine 8.3.18 (core/hooks, pinned) alongside React 18.3.1. Keep React and Vite versions unchanged. Mantine 9 requires React 19.2, so defer that migration. The design remains original to PITWALL.

## Evaluation
- Mantine: MIT, 100+ components, theme provider and CSS variables, optional dates/charts/notifications. Preferred for breadth and custom skins.
- shadcn/ui: MIT, source-owned components. Consider for reference if a Mantine primitive cannot meet a need; avoid a second base system.
- Ant Design and Ant Design Mobile: MIT; desktop and mobile suites respectively. Strong for enterprise controls, but combining two suites increases integration cost.
- MUI Core: MIT; MUI X advanced features are commercial. Avoid paid extensions.
- Chakra UI: MIT, flexible and accessible; additional specialised chart/table needs.
- PrimeReact: existing MIT releases stay MIT; upstream repository now security-only. Defer.

Sources: https://mantine.dev/getting-started/ · https://mantine.dev/styles/styles-api/ · https://github.com/shadcn-ui/ui · https://github.com/ant-design/ant-design · https://github.com/ant-design/ant-design-mobile · https://mui.com/x/introduction/licensing/ · https://github.com/chakra-ui/chakra-ui · https://github.com/primefaces/primereact

## Implemented
DesignProvider, Panel and ChoiceTabs wrap the shared UI system. NativeSelect, TextInput, Button, Badge and UnstyledButton migrate key existing controls. Existing routing, data, preference keys, circuit SVGs and legacy link untouched. Dark base and follow-team primary palette retained. No third-party paid templates or proprietary visual assets added. Only selected component CSS imported.

## QA and cost
- Production compile/build and 11 automated data/model tests pass.
- Chromium browser QA: 33/33; 320, 390, 540, 768 and 1440px page widths; calendar/result/standings routing, preferences, search, Bahrain approximate marker.
- RC1/RC2-era baseline compressed JS+CSS approximately 57 kB; pilot approximately 88 kB (Vite gzip; data assets excluded). Full core CSS approach was 109 kB combined; selective CSS reduces it by 21 kB.
- Vite emits informational ignored "use client" directive warnings from Mantine ESM; no build failure.
- Sourcemap inspection found only @mantine/core, @mantine/hooks, clsx, react, react-dom and scheduler in emitted JS. Actual runtime notices stored in public/licenses/runtime-notices.txt. Other installed packages not bundled; re-audit whenever charts, dates etc. are added.
- No new commercial data rights granted; external F1 data, artwork, trademarks and team identities remain independent review items.

## Next steps
Confirm visual direction (mobile first, readable information hierarchy, less dashboard-like). Migrate AppShell navigation, accessible dialogs, all buttons/forms, then charts and standings table. Add light/dark mode only if wanted, mobile Safari real-device testing, theme contrast review and final production merge. Do not change current main/Pages deployment until pilot review. No change to legacy repo.

Screenshots: [mobile](design-preview-mobile.png) · [desktop](design-preview-desktop.png).
