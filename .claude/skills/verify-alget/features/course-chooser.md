# Course chooser

The landing page introduces ALGET and routes a signed-in learner to `/learn`, where a pathway unlock form (Engineering or Education) gates the course cards.

## Sub-features

- `landing` renders the hero with the product name.
- `learn-gate` shows the pathway select and passcode form before any course card.
- `learn-unlock` reveals the pathway's course cards after a valid passcode.

## How to get to it (user POV)

- Open `/`.
- Open `/learn` directly, or follow the landing call to action.
- Use `Back to pathway selection` (aria-label) to return to the gate after unlocking.

## Driving it with alget.mjs

Preconditions:

- Baseline from `README.md`.

- **Landing.** Run `drive course-chooser`. PASS `landing renders title` means the body text matches `Generative Intelligent Textbook`.
- **Gate.** The same run opens `/learn`. PASS `pathway unlock form shown on /learn` means a `form select` with `Engineering` and `Education` options is visible.
- **Proof.** Screenshots `01-landing.png` and `02-learn-locked.png`.

## Gotchas

- `learn-unlock` is not scripted. The local backend accepts the fallback passcodes in `validate_access_passcode` (`backend/server.py`) when the `*_ACCESS_CODE` env vars are unset. Read them there for a local run. Never type them into the deployed site.
- Without the bypass, `/learn` redirects to `/` because no user is signed in.
