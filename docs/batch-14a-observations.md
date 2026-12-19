# Batch 14A ? Individual response observations

Parent: 6aed071b7174579d0f92259393e017bc85578905.

- Optional adult comment box below each recorded original quiz, match, directions step/retry, expressive outcome and action outcome. Original flashcards have comments on the exact viewed card (no new scoring or outcome taxonomy).
- Explicit save and best-effort save before navigation/next response; pending storage warning remains visible. Comments are append-only annotation events, linked by response ID and verified patient/session/run/activity/exercise/step/context. The journal projects annotations into the existing response's observation cell in cumulative CSV/XLSX; they do not add attempts or change results. Multiple comments accumulate, not replace earlier notes. Reopening a flashcard creates a new view record.
- Invalid or ambiguous annotation references are excluded and retained in the diagnostic recovery backup. Notes limited to 2,000 characters each. Existing clinical/session observations unchanged. Labels localized ES/EN/PT-BR.
- 90 automated tests, including actual XLSX ZIP/XML validation in three languages, formula-like text safety, reload persistence, wrong-patient quarantine and unchanged metrics. 79 local Edge checkpoints at 320 px, including all six original activities, automatic save before moving to next flashcard, cumulative history after reload and isolation between fictitious profiles.

Limitations: local fictional data only; no auth or real clinical data. Browser exit auto-save is best effort, not a guarantee against device crash or storage failure. No clinical validation or new scoring. Saved comments accumulate; no edit/delete UI yet. Physical screen-reader/device QA pending. Browser suite is local, not a required CI gate. Main and public preview unchanged. Gates A/B/C closed. Next: 14B export consolidation/localization.
