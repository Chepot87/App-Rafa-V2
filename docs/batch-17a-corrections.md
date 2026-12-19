# Batch 17A - Third Count corrections

Parent: 469f528cf671ca8ce152f1a0fc8c3270c67eee32.

- Reproduced malformed approval values (including string "false") being accepted and exported. Persistence and recovery projection now reject non-boolean approval/sharing flags and sharing without explicit approval. Absent legacy flags remain unapproved. Export and family sharing require literal true; malformed records and dependent references are quarantined with raw recovery data preserved. No automatic approval or data repair.
- Prevent repeated selection of the currently selected practice answer from creating another scored selection, including after reload. A different answer remains a legitimate retry. Historical selection events are preserved unchanged; existing selection counts are not reinterpreted as clinically validated attempt counts. Professional explicit attempt workflow unchanged.
- 94/94 automated tests, 129/129 Edge checks (including repeat/reload/legitimate retry), original inventory preserved. No clinical scoring changes.
- Remaining: branch protection enforcement, physical device/spoken screen reader checks, independent Musa/Kira audits of the new exact checkpoint, preview synchronization. No backend, real data, auth activation or main merge; gates A/B/C closed.
