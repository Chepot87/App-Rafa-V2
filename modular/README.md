# Talk and Play - F1.1 catalog extraction

Draft only, fictional data; no clinical approval. The audited Alpha in demo/ remains unchanged. This first increment extracts the 18 existing items and SVGs into a single content module with stable category IDs and three locale labels. The modular preview uses a temporary adapter for the existing UI and a separate storage key. Full i18n, event logging, active-session recovery, V1 migration, assets/license review and clinical validation are NOT implemented here. No production deploy.

Run: node --test modular/tests/catalog.test.mjs
Serve the repository with a local HTTP static server and open /modular/ (ES modules require HTTP).
