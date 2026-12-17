# Risk register — 2026-12-14
Adapted from Musa V1.0; severities provisional, no risk closed by documentation.

| ID | Severity | Risk | Owner / mitigation |
|---|---|---|---|
| R1 | Critical | Cross-patient exposure | Savi/Chepo: server-enforced isolation; negative tests |
| R2 | Critical | Regulatory misclassification | Chepo + qualified counsel: written determination |
| R3 | Critical | Premature real patient data | Chepo: synthetic only until Gate C |
| R4 | High | Support scoring integrity | Savi/Rafa: versioned events and support regression |
| R5 | High | Fabricated clinical notes | Rafa/Chepo: deterministic draft, human sign-off |
| R6 | High | Vendor contract/tier mismatch | Fabreeze/Chepo: cost and BAA scope verification |
| R7 | High | Clinical overclaiming | Rafa/Chepo: claims review |
| R8 | High | V1 QA-001 remains live | Chepo/Rafa: frozen; decision pending; do not rely on affected scores |
| R9 | Medium | Content/version drift | Savi: exact version pinning |
| R10 | Medium | Locale parity decay | Savi: parity checks and human review |
| R11 | Medium | Rewrite / HTML drift | Savi: incremental migration, markup checks |
| R12 | Medium | Shared-device cache leakage | Savi: no patient record cache |
| R13 | Medium | Backup deletion conflict | Savi/counsel: retention and restore/deletion tests |
| R14 | Medium | Data leakage to vendors | Savi: no trackers; contract and service boundaries |
| R15 | Low | Image weight | Savi: budgets, preserve source assets |
| R16 | Low | Cost escalation | Fabreeze/Chepo: usage estimates, budgets |

Security and legal review are not completed; no real data or deployment authorized.
