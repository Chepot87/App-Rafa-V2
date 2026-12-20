# Batch 18D · Session review

Scope: frontend, fictional profiles only. Starting point 1af5191. No migration or changes to clinical criteria, games, permissions or approvals. All gates remain closed.

The professional portal drafts the editable note once when a session closes. Only confirmed rows for that session enter the calculation. Opening history or switching languages never regenerates saved text. The summary and expandable evidence follow the UI language. The note retains the original language and any edits.

- Attempts are confirmed rows, not taps. Exercise numbers identify exercises. First attempts have ordinal 1. Higher ordinals are retries. Each score uses the entire corresponding set, including explicit nonresponses. No percentage, progress, causality or oral production is inferred.
- Each cue is counted at most once per row in each of its offered and used groups. A cue score counts correct rows with that cue used over all rows with that cue used. Several cues can overlap. No recorded cue is not evidence of independence. Model exposure includes earlier presentation within an exercise. Showing a model is not itself a recorded use of a visual cue.
- Up to four linked examples keep long sessions readable. All nonblank observations and recorded modalities remain in the draft. The detailed log retains all attempts. The family summary stays separate from the note and requires explicit approval and sharing. Local demo portals do not constitute access control.
- Approval enables the copy action and existing scoped exports. An edit clears approval and sharing. Clipboard fallback selects the text for manual copying. This is a workflow convention, not protection of local text. Cumulative XLSX/CSV still carry the approved note once and count the underlying answers separately. A long cell retains the existing export truncation warning.
- A cue refresh could erase text entered during the wait for a Web Lock. The handler now captures current fields before replacing the form. The browser regression queues a cue and a text edit together.

## Reproduce with fictional data

Run node scripts/verify-tests.cjs, node scripts/content-inventory.cjs --check and node scripts/qa-browser-accessibility.cjs with Playwright and Edge available. The report test uses seed 294 for five animal recognition exercises with six attempts, three matches and one nonresponse. Visual cues on positions 2 and 4 give 2/2 compared with 0/2 on 3 and 5. All 64 cue subsets are checked in each of the three locales.

Manually create a fictitious profile, start vocabulary recognition, register a selection with an offered cue, repeat with the cue used, then mark a nonresponse. Finish, review the attempt log, approve the note, authorize a family summary and edit the note. Verify reapproval is required and the family has no professional text. Review terminology, denominators and time saved with Rafa before treating any design as accepted. Test physical devices and assistive technologies separately.
