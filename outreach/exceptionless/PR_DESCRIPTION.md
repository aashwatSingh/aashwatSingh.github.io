**Title:** Show the date and time in the event grid for events older than 30 minutes

---

Fixes #1297. The event grid's **Date** column shows only a relative time ("3 hours ago"), so matching an event to a log timestamp means hovering over every row or opening each event. This PR shows the actual date and time for events older than 30 minutes.

## Changes

- New `EventDateCell` for the events grid's Date column:

  | Event age | Cell shows | Hover title |
  | --- | --- | --- |
  | Under 30 minutes | `5 minutes ago` (live, existing `TimeAgo`) | Full timestamp |
  | 30 minutes or older | `Aug 10, 1:02:03 AM` | Full timestamp with time zone |
  | From an earlier year | `Dec 31, 2025, 11:59:59 PM` | Full timestamp with time zone |
  | In the future (clock skew), missing or invalid | Date and time, or nothing | — |

- A recent row runs a 30-second clock only while it is inside the window, so it switches to the date by itself once it ages out. Older rows run no timer.
- The date uses the browser's locale, like the existing `DateTime` and `TimeAgo` formatters. It includes seconds, so events a few seconds apart can be told apart.
- The stack grid's First and Last columns are unchanged. They can use the same cell in a follow-up if you'd like.

```mermaid
flowchart LR
  A[event date] --> B{age 0 to 30 min?}
  B -- yes --> C[TimeAgo, live]
  B -- no --> D["date and time (year if not this year)"]
  C -- ages past 30 min --> D
```

## Breaking changes and deploy notes

- None

## Testing

- `event-date-cell.svelte.test.ts` (11 tests): the window boundaries (0, 29 and 30 minutes, days old, future), when the year is shown, rendering for recent and old events, the hover title and `datetime` attribute, the switch from relative to absolute as the clock passes 30 minutes, and missing or invalid values.
- I checked that the clock test fails if the timer doesn't update `now`.
- `npx vitest run src/lib/features/events src/lib/features/shared/components/formatters` passes: 27 files, 285 tests. `npm run check` reports 0 errors, and ESLint and Prettier are clean on the changed files.
