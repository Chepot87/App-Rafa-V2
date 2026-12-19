# Batch 12A ? Local storage recovery (fictional demo)

Scope: targeted corrections to malformed-record handling and recovery, without altering clinical metrics, storage schema, authentication or backend.

- Journal reads preserve the original source on corruption. Well-formed sibling records remain available for ordinary scoped CSV/XLSX export; affected sources mark incomplete storage.
- Malformed content is isolated in a separate, explicit JSON recovery download for the professional demo portal. It is an all-affected-sources diagnostic, not a patient-scoped clinical export. The user must confirm before downloading; raw corrupted source data is never included in normal exports.
- A corrupted journal is not overwritten by an append. Pending entries remain available for export. The corrupt raw source is retained while it remains in storage; no claim of recovery after storage deletion or total device/storage failure.
- Reset verifies requested journal keys are absent. Failure reports an error instead of declaring success. Browser reload is available after a modular save error and warns that unsaved edits may be lost.
- The storage warning is re-evaluated against underlying sources. Existing persistent failure markers still require a later acknowledgement design.

Remaining Batch 12B work: cross-tab serialization and anti-resurrection reset, durable acknowledgement for unrecoverable warnings, stronger modular store validation and conflict recovery tests. No guarantee of atomic cross-tab updates or crash-proof storage. Duplicate session/run identities and clinical attempt semantics remain separate pending work. Gates A/B/C stay closed. No real patient data.
