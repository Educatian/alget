# Reader

The reader at `/book/<course>/<chapter>/<section>` renders a section's MDX narrative with objectives, inline checks, and practice, lets the learner mark it complete (bumping a daily streak), and steps to the next or previous section.

## Sub-features

- `render` shows the section narrative and learning objectives.
- `complete` flips `Mark as Complete` to `Section Completed`, writes `alget_completion_streak`, and toasts `Section complete`.
- `next-prev` moves between sections via `Next section: <title>` and `Previous section: <title>`.
- `bookmark` toggles `Save section` / `Remove bookmark` (not scripted).

## How to get to it (user POV)

- Choose a course card on `/learn`.
- Open a URL such as `/book/inst-design/01/01`.
- Pick a section from the left `Course navigation` panel or its `Search chapters or sections` box.
- Pick a Cmd+K search result (see `global-search.md`).

## Driving it with alget.mjs

Preconditions:

- Baseline from `README.md`. Streak storage is empty.

- **Render.** Run `drive reader`. PASS `section narrative rendered` reports the body length (about 18k chars for `inst-design/01/01`) and confirms no `Section Not Found` or `Failed to load`.
- **Complete.** The flow clicks `Mark as Complete`. PASS lines confirm the button now reads `Section Completed`, localStorage `alget_completion_streak` holds `{"lastDay":"<today>","count":1}`, and the toast is visible.
- **Next.** The flow clicks the `Next section:` button. PASS reports the label and new path (`/book/inst-design/01/02`).
- **Proof.** Screenshots `01-section-open.png`, `02-marked-complete.png`, `03-next-section.png`.

## Gotchas

- The header chip reads `Cloud sync on` even with Supabase stubbed. It is not evidence that anything synced.
- Completion calls `socialState.recordCompletion()`, which is a no-op under the bypass. Only the localStorage effect is observable.
- `Mark as Complete` renders after the lazy reader chunk loads. Wait for it before reading the page.
