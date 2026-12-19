# Batch 18A - P0 data integrity

Baseline 2122d2a4c86809d783f88267fd659363d7f1bb1c; Musa First Count, 2026-12-19.
Four targeted baseline regression scenarios failed before correction (original approval/identity spoof, A-B-A overcount, duplicate sessions/events with malformed run context, XLSX invalid XML/numerics).

- Original journal appends assign their own ID, session, date, practice context and false approval; ignore caller authority/source fields. Unknown attributed patients are rejected; raw forged or orphan records are excluded from normal exports and retained in recovery. Unassigned practice remains supported.
- Practice selections are retained in full. One identifiable attempt with multiple selections contributes one unadjudicated result (unknown), not a chosen final/first answer or clinical score. Single-selection behavior stays unchanged. Legacy events without attempt IDs remain separate; schema 3 requires attempt ID and positive integer sequence; conflicting sequences are quarantined.
- Canonically identical session/practice-run/event records collapse without rewriting stored raw data on read. Divergent IDs and conflicting ownership remain blocked/quarantined, including malformed duplicate siblings. Reject invalid practice-run contexts before event projection, protecting unrelated approved sessions.
- Offline XLSX writer removes XML 1.0 invalid code points, preserves valid Unicode, emits nonfinite numerics as blank cells, retains formula-like strings as text. Avoid splitting a surrogate at workbook truncation boundary. Raw stored values are not rewritten.
- Updated affected tests to assert generated identity or use explicit seeded legacy fixtures, preserve previous collision and ownership checks, and add new regression cases.

QA: 100/100 automated tests (zero failed/skipped), 131/131 Edge checks (zero issues/errors), original content inventory unchanged. No clinical scoring decision made; Rafa must determine semantics for clinical interpretation. This is an internal correction checkpoint, not an independent re-audit.

Pending 18B: reset/flush race and recovery semantics, orphan pending warning, corrupt KEY writes, shard scalability, honest exclusion and active-session export metadata, README. Branch protection, physical accessibility, clinical/legal gates and preview sync remain pending. No backend/auth, patient data or main merge. Gates A/B/C remain closed.
