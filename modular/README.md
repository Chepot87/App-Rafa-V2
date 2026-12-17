# Talk and Play - F1.1 catalog extraction

Draft only, fictional data; no clinical approval. The audited Alpha in demo/ remains unchanged. This first increment extracts the 18 existing items and SVGs into a single content module with stable category IDs and three locale labels. The modular preview uses a temporary adapter for the existing UI and a separate storage key. Full i18n, event logging, active-session recovery, V1 migration, assets/license review and clinical validation are NOT implemented here. No production deploy.

Run: node --test modular/tests/catalog.test.mjs
Serve the repository with a local HTTP static server and open /modular/ (ES modules require HTTP).

## F1.2 — Global language selector

ES / EN / PT-BR UI dictionaries, global header selector, persistent locale, localized catalog labels, prompts, navigation, report labels and export headings. Existing notes stay in their original language. Draft translations are not clinically validated. The transitional view still uses legacy Spanish internal values and the event log does not yet capture response language; these are subsequent F1 tasks. Automated tests exercise real rendering functions with a mocked DOM; real browser/device verification remains pending.

Run: node --test modular/tests/*.test.mjs

## F1.3 — Shared activity runtime

Both professional sessions and free/family practice now use core/activity-runtime.mjs for generation and evaluation; the same option-card component is shared. Current plugins: exclusion and vocabulary recognition. Stable category IDs, seeded shuffle, unique options, validation of responses and a recorded exercise seed/version in new professional rows. Existing practice feedback and manual clinical recording are unchanged; automatic touch events, active-session recovery, post-model classification and clinical foil rules remain pending. The current catalog is still only 18 draft items.

Compact header: Chrome rendered checks at 320, 360, 390, 768 and 1280 CSS px in all three locales on landing and professional portal, 55 px mobile header / 44 px selector, no horizontal overflow or overlap in those checks. Child practice and professional session completed in headless Chrome. Physical-device checks and independent QA remain pending.

## F1.4 — Automatic selection events

A single append-only demo event log captures each accepted selection with UUID, timestamp, sequence, exercise version/seed/options, locale, context, response/result and support/model exposure observed at capture. Clinical confirmation remains separate and links its selection IDs; no-response is explicit. Practice events do not count as confirmed clinical attempts. Model exposure blocks spontaneous classification as a provisional safety guard (taxonomy still pending clinical review). Events are written to local storage before applying a selection; failed writes prevent the selection and show an alert. Approved session CSV/XLSX exports include linked event detail; older sessions have no reconstructed events. Event log is append-only at application level, not tamper-proof or clinical storage. Active-session recovery, comprehensive save-error handling, abandoned-run status/retention, pre/post cue event history and server authorization are pending. No real data or deployment.

## F1.5 - Local checkpoints

Versioned storage saves the active exercise, selection, supports, notes, and confirmed rows together. Reload resumes sessions and practice. Failed writes roll back with a visible warning. Malformed data is preserved until explicit demo reset. Local fictional data only; no cloud sync or clinical storage. Physical-device and independent QA pending.

## Empty profiles and practice reports

New stores contain zero patient profiles. User-created fictional aliases are saved locally; legacy profiles referenced by existing records are retained as test aliases. Completed and partial free-play/family runs have a separate activity history with event-level detail and CSV/XLSX downloads. No free-play results are automatically treated as clinical sessions. Flashcards show viewed-card counts without scoring. Clinical gates remain closed.
