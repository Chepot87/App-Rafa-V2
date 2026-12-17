# Talk and Play - F1.1 catalog extraction

Draft only, fictional data; no clinical approval. The audited Alpha in demo/ remains unchanged. This first increment extracts the 18 existing items and SVGs into a single content module with stable category IDs and three locale labels. The modular preview uses a temporary adapter for the existing UI and a separate storage key. Full i18n, event logging, active-session recovery, V1 migration, assets/license review and clinical validation are NOT implemented here. No production deploy.

Run: node --test modular/tests/catalog.test.mjs
Serve the repository with a local HTTP static server and open /modular/ (ES modules require HTTP).

## F1.2 — Global language selector

ES / EN / PT-BR UI dictionaries, global header selector, persistent locale, localized catalog labels, prompts, navigation, report labels and export headings. Existing notes stay in their original language. Draft translations are not clinically validated. The transitional view still uses legacy Spanish internal values and the event log does not yet capture response language; these are subsequent F1 tasks. Automated tests exercise real rendering functions with a mocked DOM; real browser/device verification remains pending.

Run: node --test modular/tests/*.test.mjs
