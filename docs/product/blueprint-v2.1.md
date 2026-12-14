# App Rafa V2 — Master Product Blueprint V2.1 (preliminary)
Date: 2026-12-14. Product Owner: Chepo. Clinical direction: Rafa.
Status: research consolidation; no clinical approval or feature authorization implied.

## Baseline and scope
Private repository Chepot87/App-Rafa-V2, imported commit fdbc38f5f47d634d7ca35d5049a3857753fc82b9; 25 ancestor commits, 37 tracked files, 18 inherited tests passed after clone. V1 remains frozen at 82366cc; PR #4 stays open and known QA-001 remains live. V2 inherits a provisional cue classification, not a clinical decision. No rewrite, no deletion of assets or stable IDs. Preserve all 88 items, 11 categories, 3 locales and 7 screens.

## Product direction (proposed)
Calm multilingual semantic and expressive language support, adult-guided and adjunct to therapy. Specialist setup, child activity canvas, eventual family carryover. No automated diagnosis, mastery or generalization claims. Prefer skill-based configurable interaction density over rigid age bands; age reference 3–8 remains pending. No synthetic speech under existing policy; any recorded audio requires clinical and rights review. Design references: Kira's Nordic Studio + Montessori Atelier blend is Savi's proposal only. No name, pricing or visual identity approved.

## Architecture (proposed)
Keep existing vanilla JS working; extract framework-neutral activity engines and versioned exercise/content/event contracts, then consider incremental React/TS islands, not a big-bang rewrite. Preserve permanent vocabulary IDs. No new backend or deployment now. Future stack decision follows Fabreeze's research and qualified counsel. Prefer deterministic draft notes from recorded events only, human interpretation and approval; defer AI drafting. Data minimization, tenant isolation, revocation, audit, retention/deletion and consent precede real records.

## Staged gates (proposed)
A: activities with no patient data. Written Rafa approvals on population, support, feedback and content progression; HTML/parity/support checks; V1 decision recorded; accessibility acceptance criteria; Chepo authorization.
B: measurement with synthetic data only. Approved taxonomy, versioned event model, target stack and isolation prototype, approved note templates and tests; Chepo authorization.
C: real records only with written regulatory classification, applicable contracts, consent and caregiver authorization, verified P0 security, restore/deletion drills, incident plan, penetration test and written sign-off. No real patient data anywhere before C.
All gates CLOSED for feature development. Foundation hygiene authorized Dec 14 only.
