# Batch 11B ? Reproducible preview

The fictional-data Cloudflare Worker is built from a precise Git commit, never from unstaged files or a previous deployment. The allowlist deliberately excludes internal notes, tests, Git metadata and the rest of the repository.

Build from the repository root (Node and Git required):

    node scripts/build-preview.cjs <temporary-output-directory> HEAD development/functionality-first

Upload the generated worker.mjs as the existing preview Worker's ES module; keep its existing bindings/settings and use the current compatibility date. Do not deploy to main, production or any clinical service.

The public /version.json provides the full commit SHA, branch, commit date, fictional-data scope and SHA-256/size for every served runtime asset. The X-Talk-Play-Commit header matches the manifest on every response. Responses use no-store and noindex. Verify the deployed manifest against the built manifest and download every listed asset for SHA-256 comparison. A stale manifest or missing asset is a deployment failure, not a pass.

This is preview traceability only, not an authorization or clinical safety control. The noindex header does not make a public demo private. No backend, authentication or real patient data is introduced.
