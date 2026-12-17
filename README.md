# ShiftGap

**[Open the free checker](https://moneygoomba.github.io/shiftgap-check/)**

You have your own shift notes and someone else's daily totals. This tool puts them side by side so you can see which dates to check. It does not estimate wages, infer overtime rules, or ask for a pay stub, name, or account.

## Try it in 30 seconds

1. Click **Try a sample**. The sample crosses midnight and has a break after midnight, plus a separate day shift with two breaks.
2. Under **Split at midnight**, February 1 shows **+0:15**, and dates missing from either list are marked separately.
3. Switch to **Use clock-in date** if that's how the record groups overnight shifts. Share an exported CSV only with people you want to see it.

| Your log | Recorded daily total |
| --- | --- |
| `2026-01-31 22:00 06:00 01:00 01:30` | `2026-02-01 5:15` |
| Date, start, end, followed by a start/end pair for each unpaid break | Date, hours in H:MM or decimal hours |

For example, `2026-02-02 09:00 17:00 12:00 12:15 15:00 15:15` has 30 minutes of unpaid breaks and totals 7:30 worked. Breaks cannot overlap or extend outside the shift. An entered date covered entirely by a break counts as zero in Split at midnight mode; a date you never entered is still missing.

The app runs entirely in the browser after the page loads. It doesn't send entries, store them, or measure usage. Refreshing clears the form. The tool uses civil clock minutes, so don't use it to compute actual elapsed time across daylight-saving or timezone changes.

## Reproduce the checks

```sh
node --test engine.test.cjs
python -m http.server 8000
```

Open `index.html` directly or at localhost after starting the server. The parser handles month boundaries and unpaid breaks, rejects ambiguous or overlapping shifts, and separates absent entries from a reported zero. No dependencies or backend.

### What this is not

Not a punch clock, a payroll processor, or a finding that time or wages are owed. If your record aggregates pay by week or only shows total hours for a period, you'll need daily totals for a date-by-date comparison. The public example uses fictional data.
