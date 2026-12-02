# Global search

Ctrl+K (Cmd+K on macOS) opens a search dialog over every section of every course. Results rank title hits above chapter, concept, and description hits, and Enter opens the active result.

## Sub-features

- `open` opens the dialog named `Search ALGET` by shortcut or the header `Open global search` button.
- `query` fills `Search query` and lists `option`s in the `Search results` listbox with matched tokens highlighted.
- `navigate` moves with arrow keys and opens the active result with Enter.
- `close` dismisses with Esc or `Close search`.

## How to get to it (user POV)

- Press Ctrl+K or Cmd+K on any page (the component mounts globally in `App.jsx`).
- Choose the `Search ⌘K` pill in the reader header.

## Driving it with alget.mjs

Preconditions:

- Baseline from `README.md`. Doctor reports a non-empty search index.

- **Open.** Run `drive global-search`. The flow presses `Control+K` on the reader. PASS `Ctrl/Cmd+K opens search dialog`.
- **Query.** The flow types `rubric`. PASS reports the result count (3 at the time of writing).
- **Navigate.** The flow presses Enter. PASS reports the new `/book/...` path of the top result.
- **Proof.** Screenshots `01-search-results.png` (dialog with highlighted hits) and `02-search-navigated.png`.

## Gotchas

- The index is cached in localStorage `alget_search_index_v1` for 30 minutes. A fresh context avoids stale results. A long-lived browser does not.
- Every whitespace-separated token must match somewhere, so a multi-word query can legitimately return zero results.
