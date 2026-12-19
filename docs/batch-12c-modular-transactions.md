# Batch 12C ? Modular transaction isolation and recovery

Checkpoint parent: 1efe42e6628a0d76010c68a366322996de31ba2d (Third Count).

## Changes
- Modular writes use the browser's origin-scoped Web Locks API (exclusive named lock). The synchronous UI mutation and compare/write execute inside the lock. Storage is compared to the repository's original snapshot before committing and read back after writing.
- A stale writer cannot overwrite a newer snapshot. The UI rolls back the attempted action and offers reload; the user can re-enter the rejected edit. There is no automatic merge. Queued events whose element was detached are ignored; stale input values are not replayed. No modular write is allowed without the lock API. Read-only navigation remains available.
- The journal preserves pending rows in a separate, verified sessionStorage recovery backup before changing the reset generation. On failed reset they stay available via the professional recovery download, not as ordinary clinical/export rows. Successful explicit reset verifies removal of that backup.
- Tests include simultaneous modular writers, a stale writer's retry after reloading, missing lock API, expired write capability, write verification, failed journal reset and same-tab recovery.

## Evidence
79 automated tests; 69 Edge checks at 320 px, including two actual tabs with a held Web Lock, concurrent patient creations, visible conflict, and reload/retry preserving both fictional profiles. Original inventory unchanged. The real browser QA is a separate local script, not a CI gate.

## Boundaries
Web Locks coordination applies to updated cooperating application tabs on a secure origin; older deployed code, external writes, storage eviction and physical crashes cannot be made transactional by this client protocol. Unsupported browsers block modular mutations rather than using an unsafe fallback. The modular store and journal reset remain separate physical operations; a partial reset reports failure. No promise of recovery after total storage failure or closing the browser when only sessionStorage holds the backup. No automatic merge. Stale rejected edits must be entered again. Full physical device/screen reader tests remain pending. Duplicate run/session IDs and invalid cross-patient event attribution remain Batch 13A. Semantic ambiguity remains Batch 13B. Fictional demo only, no backend/auth/real data, no merge to main, Gates A/B/C closed.
