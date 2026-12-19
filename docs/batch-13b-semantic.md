# Batch 13B ? Semantic exercise generation

Parent: a0ba6c866bb99e5cae38ec193d6c58bc923c4c6b. Resolves the reproducible modular exercise ambiguity from Kira and Savi Third Count.

- Activity engine version 2 preserves the ten conservative category overlap pairs from V1 for exclusion and category matching. Vocabulary and exclusion disallow simultaneous options sharing a normalized label in any of ES/EN/PT-BR, emoji, asset ID, image path, or identical artwork markup. Selection uses a deterministic compatible subset, not a silent partial result. Maximum option count reflects available compatible options.
- All 90 modular words and 12 categories remain; original 88 words, 11 categories, 22 assets and six activities unchanged.
- Seeded replay of version 1 remains available for historical traceability. The currently resumed version-1 exercise retains its original options and selection, with a localized notice. The next newly generated exercise uses version 2. Historical results are not re-scored; version-1 exercises may still contain historical ambiguity. No new clinical taxonomy or scoring interpretation is asserted.
- Reproduced Third Count sample of 24,000 exercises: zero pairwise duplicate labels or identical visual identifiers/markup. Every forced vocabulary target, every matching stimulus across 25 seeds, option counts, original seed replay and invalid-version rejection tested.
- Local regression suite: 87/87; real Edge checks at 320 px: 72/72, including a stored v1 practice checkpoint replay and transition to v2 with original event retained. These are software checks, not proof of clinical validity, visual perceptual distinguishability or WCAG compliance. Browser suite remains local.

Fictional demo only. No backend, auth, patient data, or merge to main. Gates closed. Rafa retains clinical authority. Next: 14A individual observations in guided original activities and accumulated export.
