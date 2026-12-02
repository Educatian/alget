# Student dashboard

`/dashboard` gives a learner a 15-minute "Today's focus" plan (review, resume, retention), a completion streak chip, weakest and strong concept panels, misconception patterns, the cohort live map, and kindred readers.

## Sub-features

- `focus` shows `Today's focus · 15 min` with Review, Resume, and Retention cards.
- `streak` shows `<n>-day streak` from localStorage `alget_completion_streak` when the last day is today or yesterday.
- `concepts` shows `Weakest concepts`, `Misconception patterns`, and `Strong concepts`.
- `social` shows Cohort live map and Kindred readers (empty under the bypass).

## How to get to it (user POV)

- Choose `Open my mastery dashboard` in the reader header or `Open my dashboard` on `/learn`.
- Open `/dashboard`.

## Driving it with alget.mjs

Preconditions:

- Baseline from `README.md`. The flow seeds `alget_completion_streak` to `{lastDay: today, count: 3}` before load.

- **Load.** Run `drive dashboard`. PASS `Today's focus card`.
- **Streak.** PASS `streak chip reads local streak` means `3-day streak` is visible.
- **Concepts.** PASS `concept panels render`.
- **Proof.** Screenshot `01-dashboard.png`.

## Gotchas

- Mastery, misconceptions, and kindred readers come from Supabase. Under the bypass they show empty states, so this flow proves layout and the local streak only.
- The streak chip hides when the count is 0 or the last day is older than yesterday. Seed a current date, not a fixed one.
