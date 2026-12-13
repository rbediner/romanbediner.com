# Repo Agent Instructions

## Startup Requirement
- For any website page work, read `.agents/skills/bediner-site/SKILL.md`, the canonical shared styling, page-type routing, blog conversion/source and SEO contract. Blog Research/Build skills are its specialized workflows, not competing site standards.
- Before making changes in this repository, read `/README.md`.
- Immediately after reading `/README.md`, read `/docs/handoff/latest.md`.
- Treat `/docs/handoff/latest.md` as the live source of truth for current repo state, branch alignment, and operator notes.
- If `/docs/handoff/latest.md` conflicts with older docs or release notes, follow `/docs/handoff/latest.md`.
- Before adding or changing a card-like or contained surface, read `docs/design-system/card-surfaces/README.md`. It is the canonical five-type surface taxonomy; preserve existing approved icons, semantic colors, routes, copy, and analytics.

## Handoff Rule
- After any session that changes code, scripts, QA behavior, or release flow, update `/docs/handoff/latest.md` before ending work.
- Push the handoff as an **isolated commit** using:
  ```bash
  npm run handoff:push
  ```
  This commits only `docs/handoff/latest.md` so the pre-push gate classifies it as `docs-only` (~10s). Bundling the handoff with code changes escalates the gate to full-regression (~2 min). Always commit handoff separately.
- Handoff doc updates must always be committed on `staging` first. Never commit the handoff directly on `prod`.
- The handoff **must** include the phrase `release watcher hygiene` (lowercase) in the body — a contract test asserts this. Use this exact block:
  ```
  ## Release Watcher Hygiene

  Keep release watcher hygiene in place for this repo.
  - Use `npm run release:watchers:status` and `npm run release:watchers:cleanup`
  - Do not use ad-hoc shell polling loops for CI or preview monitoring.
  ```
- After any meaningful product change, also update the live PRD in Google Docs: `SEO Authority PRD` (`https://docs.google.com/document/d/1QPjtqtAVFdhFZUPXl0hvJULNTSnpD4-bzXYeIp7Oigo/edit`).
- Treat the PRD update as required when a session adds or changes a feature, deploy-worthy behavior, UX rule, analytics rule, metadata rule, information architecture decision, content-system rule, or any other product-level decision that changes how the site works or what it promises.

## Dashboard Sub-Project Rule

### What syncs to the public repo
The sync workflow (`sync-dashboard-public.yml`) copies **only** `ai-enabled-operations-dashboard/` to the root of `rbediner/ai-enabled-operations-dashboard` on every prod promotion that touches those files. Nothing outside that folder ever reaches the public repo.

| File | Syncs to public? | Rule |
|---|---|---|
| `ai-enabled-operations-dashboard/docs/PRD.md` | ✅ Yes | Dashboard PRD only — never include website-level content |
| `ai-enabled-operations-dashboard/docs/handoff/latest.md` | ✅ Yes | Dashboard state only — never include website-level changes |
| `ai-enabled-operations-dashboard/README.md` | ✅ Yes | Dashboard README only — already correct |
| `docs/handoff/latest.md` (repo root) | ❌ Never | Website handoff — stays private, never touches dashboard subfolder |
| `README.md` (repo root) | ❌ Never | Website README — stays private |

### Required doc updates after dashboard changes
After any session that adds, changes, or removes dashboard features, **both** of the following must be updated before ending work:
1. `ai-enabled-operations-dashboard/docs/PRD.md` — update the relevant tile, behavior, or release section **in the same commit** as the code change.
2. `ai-enabled-operations-dashboard/docs/handoff/latest.md` — overwrite with **dashboard-only** state (what changed in the dashboard, current SHA, next dashboard steps). Do not include website-level changes here.

### Boundary rules — never cross these
- `ai-enabled-operations-dashboard/docs/handoff/latest.md` must contain **only dashboard content**. If a session touched the website but not the dashboard, do not update this file.
- `docs/handoff/latest.md` (repo root) is the **website handoff only**. Never reference dashboard-specific tile or behavior changes there — those belong in the dashboard handoff.
- Do not edit the public repo (`rbediner/ai-enabled-operations-dashboard`) directly. It is a read-only sync target.

### Release completion gate
After promoting to prod, verify `sync-dashboard-public.yml` ran green in GitHub Actions. A dashboard release is not complete until the sync is confirmed green and the public repo's `docs/PRD.md` and `docs/handoff/latest.md` reflect the shipped state.
## Google Drive drift (ALL agents & tools — read this)

This repo is checked out inside Google Drive and synced across machines, which can corrupt `.git`. Full explanation and install kit: **`docs/runbooks/google-drive-drift.md`**. Before starting work, and before committing:

```
scripts/clean-drive-drift.sh --fix      # remove conflict-copies + verify with git fsck
scripts/clean-drive-drift.sh --check    # report only (exit 1 if any found)
```

This also runs automatically via git hooks, on every `npm install`, and at Claude session start. Never commit a file whose name ends in ` 2` / ` 3` — it is Drive junk, not a real file.

<!-- ci-standard:begin -->
## CI/CD standard (Roman, 2026-10-23; local testing 2026-11-11). Binding.

Read `CI-STANDARD.md` at the repository root before you push code or change anything under `.github/workflows/`.

- **Test locally, deploy through git (CI010, 2026-11-11).** Before every push run `bash .github/ci-standard/local-gate.sh`
  (the CI standard lint plus this repository's `local_gate` commands from `.github/ci-standard/config.json`). Never push on a
  red gate. Read your own full diff before pushing; a deploy, auth, money or workflow change also gets one second-model review.
- **Prove it.** Put the gate's last line, `Local-Gate: pass <sha> <time>`, in the pull request body (or the commit message when
  you push straight to the default branch). Run it after your last commit.
- **Release check.** Every workflow that publishes runs `bash .github/ci-standard/local-gate.sh --all` as its first step and
  publishes nothing on a failure: the combined code is tested once, on GitHub, right before it goes live.
- **GitHub does not test pull requests.** No workflow starts on `pull_request` except `ci-standard.yml`, whose job skips itself
  there (free, and it still satisfies the required check). GitHub only runs the release check and the deploy.
- Workflow changes go through a pull request. Never `gh pr merge --admin`, and never push a workflow change straight to the
  default branch. The required check is named `ci-standard`; its name is frozen.
- The rules that matter most: no pull_request runs (CI010); push triggers only on the default or a release branch with a
  `paths:` filter (CI001); a `concurrency:` group on every push workflow (CI002); a job-level `if:` on comment, issue,
  workflow_run and repository_dispatch jobs (CI003); `timeout-minutes` on every job (CI004); no schedule more often than hourly (CI007).
- Branch hygiene (CI009): only active branches exist on GitHub. Delete your branch once it is merged, never leave one idle, and create
  branches only under the prefixes in `branch_hygiene.allowed_branches`. A daily janitor archives unmerged tips under
  `refs/archive/branches/<name>` and deletes inactive branches; the release gate refuses a release push while merged branches linger.
- Clean up before you stop (CI104): merge or close your own pull request and let its branch be deleted; never leave a branch you made
  without an open PR. Unmerged work is never deleted automatically; the daily sweep lists anything idle 3 days for the morning fixer.
- Open the pull request when you push (CI105): when you push a branch, open its pull request in the same turn without asking.
- Push once when ready, batch merges, test only what you touch, and put a cost line (Actions minutes, API calls, model) in every report.
- `CI-STANDARD.md` and the files under `.github/ci-standard/` (except `config.json`) are byte copies from `rbediner/automation-estate`.
  Do not edit them here; change the canonical copy there and the installer opens the pull requests.
<!-- ci-standard:end -->

<!-- editorial-source-and-first-delivery-20261026 -->
Shared-state diagrams must show every actual consumer, not imply ownership through one example arrow. Use a clearly labeled shared layer/enclosure for common memory, verify every role is covered, and measure inter-line gaps as well as panel containment in loaded-font browser QA.
Browser QA must await event-driven cleanup: native dialog visibility and focus can update before the queued close event restores body scrolling. Use a retrying observable assertion for cleanup, retain the failed receipt, and rerun the unchanged normal gate.
Before proposing recurring automation, finish the owner-visible first deliverable and agree the full workflow. For editorial work, read owner-supplied source artifacts before preserving a recovered draft, and keep the owner-selected examples and conversion purpose consistent across copy, diagrams, metadata and the hub. When an owner requests consistency with an existing page, reuse its actual components and stylesheet rather than approximate them. Verify computed typography, pills, card spacing and actions against that reference at desktop and phone widths, and inspect the final screenshots. October 26: a custom blog hero, oversized card, tiny links and cropped portrait missed Resources parity; the correction reuses Resources components and adds real browser parity checks. Staging verification remains required. Visual parity alone does not establish editorial acceptance. Verify that a closed animated menu actually stops rendering and covering content; a hidden attribute or opacity transition alone is insufficient. When pinning a browser runtime, inspect every actual installer and caller, including production post-deploy smoke; staging CI alone cannot prove the production runner supports that pinned browser. For fit-to-width mobile diagrams, verify each diagram frame has no internal horizontal overflow, then exercise real two-finger zoom and pan in the expanded viewer; a page-level overflow check can miss a clipped scrolling diagram. For a community article, preserve the owner's audience and narrative: relationships, participation and business purpose lead; implementation examples support. Review the complete reading flow before release, rather than treating passing UI tests as proof that the story works. October 26 EBI correction removes the room-preparation detour, leads with CEO/owner community value and shows the full eight-role example without making it the article's subject.

<!-- blog-desktop-title-20261029 -->
## Blog title parity

Observation: the approved blog pilot's desktop H1 wrapped despite matching site typography. Use a concise display H1 with the established Resources/fleet heading style; keep the longer argument in the subtitle/deck and SEO title. Never force nowrap or shrink the site type to fit. Verify loaded-font single-line geometry at1024px and1440px, plus natural phone wrapping without overflow. Correction: “AI agent attention budget” and the authoritative Blog Build skill now enforce this; focused desktop/phone checks pass. Exact-source CI, staging deployment and production verification remain release gates.

<!-- blog-review-controls-20261029 -->
## Blog control verification

Observation: the native review pilot caught locale-dependent manifest ordering and a generic smoke check that could miss the approved article. The first proposed PASS-marker format also differed from the real provider receipt. Prevention: inspect native receipt schemas before coding gates, use bytewise path ordering with an independently frozen fixture, verify the actual live article and release token, and atomically bind promotion to the expected old ref. Read-only recovery must remain usable after mutable preview/review state advances. Verify each native endpoint permission in both workflow defaults and every explicit job override. Use the actual JS header contract and a verified dependency runner before QA. Cloud jobs explicitly select the installed Node20; a default PATH or an install artifact is not initialization proof. Remy delivery uses its supported parent-child callback, not an unattached task. Correction: focused regressions and independent review are in place; the title release e2c8cbe is production-verified. New publication controls, native receipt acceptance and weekly activation still require their actual release/delivery evidence.

## Weekly research evidence custody

December2 preflight correction: before model admission, inspect the actual selector and normal hook's browser concurrency against current resource policy. A serial-review exception is not authority for a concurrent browser gate. Keep native tool/thread responses private, project an explicit metadata allowlist, and budget the complete combined display; native preview and turn fields can exceed requested per-item limits. Re-resolve instruction files from their immutable ref after a branch change. Preserve the declared QA temporary-directory boundary; the blog fixture refuses repository-contained temporary briefs. The current weekly runbook carries these checks. The retained second-user draft/council is not a verified staging release.

Put raw third-party source caches in the private Git-state path returned by `git rev-parse --git-path weekly-blog/<week>/sources`. Keep their exact bytes and a manifest with URL, source format, retrieval time and hash. The legacy-reference gate scans both `.html` and `.txt`, including ignored QA/results; inspect its actual scanner before selecting a cache location. The November 4 blog hook refused a publisher cache, and the initial extension-only remedy was insufficient. All source bytes were then moved to private Git state and hash-verified before the focused guard and unchanged normal hook. Do not exclude website pages or relax QA for research caches.
