# Batch 18B - Journal persistence and export metadata

Baseline ac9838b62f7e3c323180d09fe199b420485564b7. Musa P1 findings reproduced before correction.

- Each runtime now has an independent writer identity and bounded chunks of up to 64 records; no full ledger projection on the append hot path. Historical shards are preserved and remain readable, not destructively compacted. The 2,000-record regression went from 2,000 individual keys to at most 40 keys, with fewer than 4,000 enumerations during appends. History projection still reads the ledger.
- Recheck generation before/after writing, readback and cleanup. Interrupted appends do not return success after a detected reset; preserve the batch separately from the new history. Reset captures only the prior generation and leaves unrelated pending markers for recovery.
- Pending backups carry rows and a five-minute expiry, with sessionStorage fallback and verified localStorage writes. Acknowledgement is explicit; a fresh foreign marker blocks it, expired markers are archived before removal, and the professional recovery button remains accessible. A lease is a conservative expiry heuristic, not a browser-tab liveness guarantee. Legacy marker-only warnings cannot reconstruct lost records. If both storage mechanisms are unavailable, durable recovery cannot be guaranteed. No cross-store atomicity or real-data safety claim.
- Corrupt legacy base stays quarantined, but new records can persist in verified independent chunks. Recovery warnings remain visible.
- XLSX and CSV report malformed approval attempts and active excluded sessions/recorded attempts, scoped to the selected patient/session. Draft contents remain excluded. Preserve the existing detail columns and metrics, including unadjudicated practice outcomes.
- README full test command and browser QA instructions updated.
- Verification: 108/108 automated tests, 131/131 Edge checks with no issues or errors, original content inventory unchanged. Includes reset during/after flush, fresh and expired recovery markers, shared sessionStorage identities, quota failure, corrupt source and export scope. The baseline 2,000-append reproduction took about 20.9 s in a simulated store; corrected targeted test took about 0.08 s, not a physical-device benchmark.

Pending: independent re-audit, live preview sync, physical device/accessibility tests, branch protection and clinical/legal decisions. No backend, real patient data, merge to main or gate opening.
