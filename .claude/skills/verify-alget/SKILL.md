---
name: verify-alget
description: Launch and drive the ALGET web app (React reader + FastAPI backend) locally in a real Chromium the way a learner does, and capture screenshot + assertion evidence per feature. Use to prove a frontend or backend change works in the running app (reader, Cmd+K search, support rail, brain network, dashboard, course chooser), not just in vitest. Runs fully offline from Supabase and production.
---

# Verify ALGET

ALGET's primary surface is the learner web app in `frontend/` (React 19 + Vite), backed by the FastAPI app in `backend/server.py`. This skill starts both locally, drives them with Playwright through one helper script, and keeps evidence on disk.

Every command below runs from the repo root through `node .claude/skills/verify-alget/scripts/alget.mjs`.

## Safety boundary

- The web server runs with `VITE_E2E_AUTH_BYPASS=true`. That signs in a fake `e2e-user` and blanks the Supabase URL and key in `frontend/src/lib/supabase.js`, so every Supabase call hits a no-op stub. No study data, auth, or telemetry reaches production.
- `doctor` fails if the served bundle does not carry the bypass. Never drive a dev server you did not start with `launch`.
- Each `drive` run fails if the browser contacts any host other than the local servers and Google Fonts. A Supabase or `alget.onrender.com` request shows up as a FAIL line.
- Do not drive the deployed site (`alget.vercel.app`). It runs against real Supabase, where any interaction can insert `event_logs`, `user_sessions`, and presence rows into the study database.
- No flow calls Gemini. Endpoints under `/api/assist/*`, `/api/orchestrate`, and `/api/generate*` need `GEMINI_API_KEY`, which a verification run should not spend.

## Launch

One-time setup: `npm ci` in `frontend/` and `pip install -r backend/requirements.txt`. Chromium comes from `@playwright/test` (`npx playwright install chromium` in `frontend/` if missing).

```sh
node .claude/skills/verify-alget/scripts/alget.mjs launch
```

This starts `python -m uvicorn backend.server:app` on `127.0.0.1:8000` and Vite (`node frontend/node_modules/vite/bin/vite.js`) on `127.0.0.1:5179 --strictPort`, both detached and spawned without a shell or npm wrapper so the recorded PID is the process that owns the port. It records both PIDs in `.verify-alget/pids.json` and logs in `.verify-alget/{api,web}.log`. It returns when the backend answers `/api/book/inst-design/toc` and Vite answers, printing `ready: web http://127.0.0.1:5179 ...`.

Launch refuses to start if either port already answers. Port 8000 is fixed because the Vite proxy in `frontend/vite.config.js` targets it, so only one verification instance can run per machine. Port 5179 matches `frontend/playwright.config.js`, so `npm run test:e2e` reuses a launched instance.

## Doctor

```sh
node .claude/skills/verify-alget/scripts/alget.mjs doctor
```

Read-only. Prints one PASS/FAIL line each for the state file, the TOC endpoint, the search index (expect a few hundred entries), the web root, and the bypass flag in the served `supabase.js`. Run it first whenever anything looks off. Exit code is non-zero on any FAIL.

## Drive

```sh
node .claude/skills/verify-alget/scripts/alget.mjs drive <feature>
```

Feature names are the keys in `scripts/flows.mjs` and match the files in `features/`. They are `course-chooser`, `reader`, `global-search`, `support-rail`, `brain-network`, and `dashboard`. Each run opens a fresh 1280x800 Chromium context with the onboarding tour pre-dismissed (`alget_onboarding_completed_v1=done`), prints one PASS/FAIL line per assertion, and exits non-zero on any FAIL.

To cover a feature the script does not know yet, add a flow to `scripts/flows.mjs`. A flow receives `{ page, base, shot, check }`. Use roles and the app's `aria-label`s (listed per feature in `features/`), call `check(name, ok, detail)` on observable state, and call `shot(name)` after each meaningful step. Then add or update the matching feature file.

## Evidence

Each drive writes `.verify-alget/evidence/<timestamp>-<feature>/` containing numbered screenshots and `result.json` (assertions, browser console errors, off-origin hosts). The directory is gitignored and survives cleanup.

Proof standards:

- Drive the real user path (clicks, keyboard shortcuts, URLs a learner visits). Do not call React setters or hit the API directly as proof of a UI feature.
- Assert the resulting state, not only a screenshot. Examples are the URL after navigation, the `alget_completion_streak` localStorage value after completion, and the count of graph nodes.
- Open the screenshots and look at them. A selector can match an unrelated element. An earlier draft of the brain-network flow passed on a loading spinner because `svg circle` matched an icon.
- Browser console errors are listed in the output and `result.json` but do not fail the run. Treat each one as a finding to report.
- Side effects here are browser-local (localStorage) because Supabase is stubbed. Server-persisted behavior (cloud progress sync, highlights, social presence, research telemetry) cannot be verified by this skill. Say so instead of claiming it.

## Cleanup

```sh
node .claude/skills/verify-alget/scripts/alget.mjs cleanup
```

Kills the process trees of the two recorded PIDs (`taskkill /T /F` on Windows, process-group SIGTERM elsewhere) and then probes both ports. If either still answers it exits non-zero and keeps `pids.json`. Otherwise it deletes `pids.json` and the logs and prints where the evidence lives. It never kills by process name. Run it after every run, including failed ones.

## Feature map

`features/README.md` indexes the user-facing features and how to drive each. Keep it current when routes, labels, or flows change.
