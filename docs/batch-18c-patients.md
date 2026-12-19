# Batch 18C - Professional patient management

Baseline a8e352e93692d8863ab8419c407f5f94ebe78036. Fictional local preview only.

Reproduced on Edge: creating QA Alpha saved its alias, age and goal, but the export selector rendered before commit and showed only Unassigned. A profile edit action was missing.

- Create/edit form validates alias, integer age (optional), and goal (optional); supports Enter, prevents overlapping submit, and rejects queued stale form values. Commit precedes successful profile navigation. Failed write restores entered fields; no success confirmation before verification.
- Patient list offers search by alias or display code and displays recently added profiles first. Profiles show age, code, goal, session/activity counts, notes and goals. Edit retains the same ID and associated records; no destructive patient removal.
- Profile history filters professional sessions and modular practice runs by selected patient; original practice shows five most recent meaningful records and points to cumulative export. Patient-specific export is locked to the profile, while Reports retains its selector and unassigned export. Report back navigation respects its originating view.
- Localized field errors, save feedback, duplicate note/goal feedback, preservation of other unsaved profile field, and responsive professional styling in ES/EN/PT-BR.
- QA: 109/109 automated tests, 141/141 Edge checks (zero issues/errors), unchanged original inventory. New browser cases cover creation, immediate scoped CSV, edit, goal/note persistence, search, isolation, original practice, keyboard submission, reload and conflicting writes. Unit regression checks identity and linked record preservation.
- No schema expansion, real patient data, backend/auth, merge to main, or gate opening. Preview deployment and independent verification remain pending. Original practice panel shows a limited recent list, not a complete in-app record browser; the cumulative export remains the full record. Physical iOS/Android and clinical/legal validation remain outstanding.
