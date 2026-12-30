# Compact landscape layout

Preview-only design candidate, December 30, 2026.

- For landscape viewports 560–1280 CSS px wide and up to 740 px tall, use a compact left navigation rail instead of fixed bottom navigation. Respect safe-area insets and keep document scrolling unified.
- At widths of 740 px or more, the home race and season schedule sit side by side. Race detail and circuit detail use available horizontal space; circuit map and turn selector can be viewed together.
- Extra compact treatment for heights up to 350 px. Portrait and standard desktop layouts remain unchanged.
- No new dependencies or storage changes.

## Verification

- 114/114 landscape browser checks across 560×420, 640×480, 740×560, 840×600, 844×390, 932×430, 1024×600, 1280×720 and 640×320.
- 48/48 existing browser regression checks and 11/11 unit tests passed; production build passed.
- Includes navigation, overflow, theme/language, viewport rotation, circuit selection and console error checks.
- Browser viewports are representative emulations; physical Duo hardware and its actual browser viewport still require user verification.

See browser-qa-landscape.json and landscape screenshots in this directory.
