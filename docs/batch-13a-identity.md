# Batch 13A ? Identity and patient isolation

Parent: a1dfa1e9720f3e061abe920972941ca1a598a205. Resolves the duplicate-run attribution finding from the Third Count and related silent identity conflicts.

## Implementation
- Validate identities before modular decode/encode: unique run IDs across completed sessions and practice runs, active session ownership, attempts scoped to session, unique event/assignment IDs, patient and assignment references, event run/context/attempt, and explicit event patient when present. A completed practice summary may coexist with its matching active checkpoint.
- New selection events record patient identity explicitly (null for anonymous practice); legacy events without that field can be used only when their run and context are unambiguous. Divergent event-ID reuse throws; exact replay is idempotent. New sequence follows the largest retained sequence.
- Explicitly confirmed session discard removes that session's unfinished selection events so it cannot leave orphan events.
- Journal counts duplicate identities in raw modular arrays before removing invalid records. Ambiguous sessions/runs, associated selections, mismatched and orphan events, invalid assignment references and invalid profile references are excluded from normal exports; valid siblings remain exportable. The raw damaged source remains in storage and is exposed through the explicit all-source fictional recovery backup.
- Conflicting journal rows with the same patient/source/identity (session-attempt additionally scoped to run) are excluded, both versions retained in diagnostic recovery, and incomplete-storage warning set. Exact duplicate rows collapse. Separate namespaces remain separate. No silent last-write-wins.
- Acknowledgement cannot hide currently reproducible identity conflicts.

## Evidence
84 automated tests, including duplicate ownership with malformed sibling, wrong patient/context/attempt, orphan event, duplicate attempt, duplicate event, exact replay versus divergent journal conflict. 71 Edge checks at 320 px, including actual guided session creation, observation, approval, assigned family practice, cancellation and corrupt duplicate-run isolation. The original vocabulary inventory is unchanged.

## Boundaries
Local fictional demo data only; this is integrity validation, not authentication or server-side authorization. Corrupted old modular stores may open read-only and require recovery/export and deliberate reset; no automatic reassignment or repair. Legacy unknown original-journal patients remain separately identified as orphan/quarantine profiles, not assigned to known patients. Legacy events cannot prove historical provenance beyond their available identity fields. Patient IDs remain case-sensitive identifiers in the app; no new cross-device synchronization. Clinical metric definitions, semantic ambiguity and physical accessibility testing remain pending. Browser QA is local, not a required CI check. No backend, no real patient data, no main merge. Gates A/B/C closed.
