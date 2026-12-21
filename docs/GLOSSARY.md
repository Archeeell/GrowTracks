# Glossary

## Growtopia terms

| Term | Meaning here |
|---|---|
| World | A named place in Growtopia. Names are stored normalized (uppercase). |
| Farm | A world (or part of one) where the player plants trees to harvest. |
| Farmable | An item (seed) that grows into a tree and is harvested. |
| Provider | An item that produces something on a repeating timer. |
| Grow time / duration | Seconds until a planted item or provider cycle is ready. |
| Harvest | Collecting the result once ready. |
| Replant | Planting again after a harvest, starting a new cycle. |

## GrowTracks terms

| Term | Meaning |
|---|---|
| Tracker | One item in one world with `planted_at`, `duration_seconds`, `ready_at`. |
| READY | Derived state: `now ≥ ready_at` and the tracker is `active`. |
| Cycle | One run from `planted_at` to `ready_at`. Replant or provider harvest starts a new one. |
| Catalog | The list of known items and default durations. |
| Snapshot | The duration copied into a tracker at creation. |
| Tick | One run of the every-minute cron notifier. |
| Outbox | Table of pending notifications that survives crashes. |
| Spike | A time-boxed throwaway experiment that answers one question. |
| Gate | A point where work stops until a named check or person approves. |
| Design-ready | A screen with a linked Figma node, cleared for Frontend. |
| PASS / REWORK | Tech Lead verdicts on a review. |
| Handoff | `docs/HANDOFF.md`, the note that carries state between sessions. |
