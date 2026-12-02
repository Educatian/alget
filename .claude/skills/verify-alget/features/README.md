# ALGET verification map

This directory is the maintained source for verifying ALGET's learner-facing behavior. Read this index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- `node .claude/skills/verify-alget/scripts/alget.mjs launch` has printed `ready:`.
- `node .claude/skills/verify-alget/scripts/alget.mjs doctor` prints five PASS lines, including `auth bypass on (no Supabase)`.
- The signed-in user is the bypass user `e2e@alget.test`. Supabase is a no-op stub, so all persisted state is browser-local.
- Each `drive` starts a fresh browser context with empty localStorage except `alget_onboarding_completed_v1=done`.

## Driving conventions

- Prefer ARIA roles and the app's `aria-label`s over CSS classes.
- The default section is `/book/inst-design/01/01` (Foundations of Instructional Design, Module 1). Its content ships in `frontend/content/`, so it renders without Gemini.
- The reader is lazy-loaded. Wait for the `Mark as Complete` button before acting on a section page.

## Proof and skip reporting

- Capture the action and the resulting state (URL, localStorage, element counts), plus screenshots.
- Open the screenshots. A passing assertion on the wrong element is a false proof.
- Report anything that needs Supabase or Gemini as not verified, with the reason. Never verify it on the deployed site instead.

## Feature entry contract

Each feature file starts with an H1 and one paragraph of user-visible behavior, then four H2s in order: `Sub-features`, `How to get to it (user POV)`, `Driving it with alget.mjs`, `Gotchas`.

## Features

- [Course chooser](./course-chooser.md) covers the landing page and the `/learn` pathway unlock gate.
- [Reader](./reader.md) covers section rendering, Mark as Complete, the streak toast, and next/previous navigation.
- [Global search](./global-search.md) covers the Ctrl/Cmd+K dialog, ranked results, and keyboard navigation to a section.
- [Support rail](./support-rail.md) covers the Explain, Reframe, Practice, and Ask tabs beside the reader.
- [Brain network](./brain-network.md) covers the chapter concept graph popover.
- [Student dashboard](./dashboard.md) covers Today's focus, the streak chip, and the concept panels at `/dashboard`.

## Not covered yet

- `/diagnostic/:course` pre/post assessment, `/lab` Generative Lab, `/instructor`, and `/analytics` behind the researcher passcode. `/lab` and `/instructor` need a passcode validated by `/api/access/validate`.
- BigAL chat, highlight popover (Highlight, Add Note, Ask AI), and Artifact Studio scoring. Chat and Explain call Gemini.
- Cloud progress sync, social presence, kindred readers, and research telemetry. These need real Supabase.
