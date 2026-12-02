# Brain network

The Brain Network popover draws the current chapter's concepts as a zoomable, pannable graph, highlighting the current section's concepts as focus nodes and colouring the rest by mastery.

## Sub-features

- `open` opens the popover from `Open chapter brain network`.
- `graph` renders `svg[aria-label^="Concept knowledge graph"]` with one `role="button"` node per concept, labelled `<concept> · <status>`.
- `zoom` uses `Zoom in`, `Zoom out`, `Reset zoom and pan`, plus drag and scroll.

## How to get to it (user POV)

- Choose the network icon in the reader header.

## Driving it with alget.mjs

Preconditions:

- Baseline from `README.md`. The backend answers `POST /api/mastery_graph` (local, no Gemini).

- **Open.** Run `drive brain-network`. The flow clicks `Open chapter brain network` and waits for the graph SVG.
- **Graph.** PASS reports the node count and the first node label (14 nodes, `Instructional Design · current focus` for `inst-design/01/01`).
- **Proof.** Screenshot `01-brain-network.png` shows the labelled graph, not `Loading brain network...`.

## Gotchas

- Do not assert on a bare `svg circle`. Header icons contain circles and pass while the graph is still loading.
- On `inst-design/01/01` the run logs a React duplicate-key warning for `constructivism`, and the graph draws two Constructivism nodes. This is an app bug, not a harness problem.
