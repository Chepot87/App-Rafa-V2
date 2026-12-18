# Batch 08: browser accessibility smoke checks

Run from the project root with Node.js and Playwright installed in an isolated tooling directory or available to Node. Optionally set PLAYWRIGHT_MODULE to its absolute module path and QA_BROWSER_CHANNEL to an installed Chromium channel (default msedge). Run node scripts/qa-browser-accessibility.cjs. The script serves the checkout on a temporary localhost port and uses a disposable headless browser, without real patient records.

2026-12-18: Edge, 320 x 740 CSS pixels, reduced-motion emulation, ES/EN/PT-BR. 54 layout checkpoints, zero horizontal page overflow and zero uncaught page errors. Six original activities opened and representative controls activated using Enter with visible keyboard focus; modular vocabulary options checked in Chromium accessibility tree, with focus retained after selection. Landing, professional home and empty family home checked. Explicitly named text options in quiz/category matching remain intentional visible text.

Limitations: automated browser checks, not a physical mobile device or actual spoken screen-reader validation. No WCAG conformance or equivalent nonvisual clinical task claimed. Full workflows, real screen-reader sessions for six activities, and clinical approval of nonvisual alternatives/audio/model remain open. No backend or real patient data.
