# Batch 08: browser accessibility smoke checks

Run from the project root with Node.js and Playwright installed in an isolated tooling directory or available to Node. Optionally set PLAYWRIGHT_MODULE to its absolute module path and QA_BROWSER_CHANNEL to an installed Chromium channel (default msedge). Run node scripts/qa-browser-accessibility.cjs. The script serves the checkout on a temporary localhost port and uses a disposable headless browser, without real patient records.

2026-12-18: Edge, 320 x 740 CSS pixels, reduced-motion emulation, ES/EN/PT-BR. 54 layout checkpoints, zero horizontal page overflow and zero uncaught page errors. Six original activities opened and representative controls activated using Enter with visible keyboard focus; modular vocabulary options checked in Chromium accessibility tree, with focus retained after selection. Landing, professional home and empty family home checked. Explicitly named text options in quiz/category matching remain intentional visible text.

Limitations: automated browser checks, not a physical mobile device or actual spoken screen-reader validation. No WCAG conformance or equivalent nonvisual clinical task claimed. Full workflows, real screen-reader sessions for six activities, and clinical approval of nonvisual alternatives/audio/model remain open. No backend or real patient data.

## Follow-up: accessibility tree and professional controls

2026-12-18: 60 layout checkpoints passed (zero horizontal overflow, zero uncaught page errors). Automated Chromium accessibility tree assertions cover all six original activities in all three locales, plus neutral modular vocabulary options. Added explicit labels for patient goals and notes, current navigation state, pressed state for image count and offered/used aids, and named control groups. The browser check exercises creation of a fictitious profile, the setup page and family portal with a profile. The neutral assessment labels are not a clinically equivalent nonvisual task.

### Manual screen-reader gate (open)

Use a clean demo profile and Windows Narrator with Edge (or NVDA if already installed). Record reader/version, browser, locale, date, activity and observed speech; do not use real patient data.
- Flashcards: teaching word, progress, previous and next are announced; word is intentionally exposed.
- Quiz: question and visible word options are spoken; no indication of correct answer before selection.
- Matching: visible stimulus word and category options are spoken; no preselection correctness indication.
- Directions: instruction and numbered visual options announced; no hidden image word announced.
- Naming: neutral image label before voluntary support, and explicit support after activation.
- Actions: neutral scene description label before support; chosen cue/model and outcome controls announced when activated.
- For each: Tab/Shift+Tab, Enter/Space, next/return, focus, result messages and any unintended speech. Mark PASS/FAIL with actual observation.
- For purely visual tasks, a nonvisual alternative requires Rafa's approval; do not infer independent performance from a neutral option label.

Narrator executable found on the authorized Windows machine; remote terminal cannot hear its actual speech. No manual reader pass or physical-device pass has been claimed.
