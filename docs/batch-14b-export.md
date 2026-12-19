# Batch 14B ? Unified export and localization

Parent: 5dc292627139073a0316f28936898bb1243ff5db.

- Remove unused inline ZIP/XLSX writer and duplicate session/practice export functions. The active professional portal, session-scoped export and cumulative history share the existing journal and original XLSX writer.
- Localize known categories, activity types, results, support, offered aids, modality, source and scene labels in ES/EN/PT-BR. Resolve known original and modular vocabulary IDs using the shared catalog. Preserve unknown values, original free text, comments, identifiers, technical controls and historical evidence rather than guessing translations.
- Preserve the first 35 detail column positions; append stable type/result/source codes as columns 36?38. CSV includes localized metadata labels. Machine-readable flags and scope values remain stable. Summary calculations and approval/patient filtering unchanged.
- Regression coverage includes localization of known values, unknown-value preservation, raw codes, actual ZIP/XML parsing, and real browser downloads of cumulative XLSX/CSV in all three locales. Prior portal render test no longer invokes the removed dead exporter; active export coverage remains in journal, archive and browser tests.
- No backend, authentication, real data, main merge, or public preview deployment. Gates A/B/C closed. Physical device and screen-reader certification remain pending. Next: visual identity (Batch 15).
