# Support rail

The BigAL support rail sits beside the reader with four tabs. Explain and Reframe generate help for the current section, Practice offers practice items, and Ask launches the tutor chat from a question box.

## Sub-features

- `toggle` opens and closes the rail via `Open support rail` / `Close support rail`, or Esc to close.
- `tabs` switches between `Explain`, `Reframe`, `Practice`, `Ask`.
- `ask-launcher` shows the `Type your question, press Enter to launch the tutor chat...` input.
- `generate` produces Explain/Reframe content (needs Gemini, not scripted).

## How to get to it (user POV)

- Choose the rail toggle in the reader header.
- The rail can open itself when the stuck detector fires or an inline check needs review.

## Driving it with alget.mjs

Preconditions:

- Baseline from `README.md`.

- **Open.** Run `drive support-rail`. The flow opens the rail if closed and waits for the lazy `IntelRail` chunk inside `aside[aria-hidden="false"]`.
- **Tabs.** Four PASS lines confirm each tab button is visible.
- **Ask.** The flow clicks `Ask`. PASS `Ask tab shows tutor launcher input`.
- **Proof.** Screenshots `01-rail-open.png` and `02-rail-ask.png`.

## Gotchas

- At widths below Tailwind `xl` (1280px) the rail renders as a bottom sheet instead of the aside, so the flow's `aside` scope does not match. Keep the 1280x800 viewport.
- The rail shows `Loading adaptive support...` until the chunk loads. An immediate visibility check fails.
- Explain and Reframe content comes from `/api/assist/*` (Gemini). Without `GEMINI_API_KEY` they show an error state. Do not count that as a rail bug.
