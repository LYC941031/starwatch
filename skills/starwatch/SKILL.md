---
name: starwatch
description: Check GitHub star velocity from daily snapshots — which open-source projects are surging, whether a star spike looks suspicious, and what happened 30 days after a project took off. Use when evaluating an open-source project's momentum, comparing candidates, or sanity-checking a viral repo before adopting it.
---

# starwatch

Data: AI Unlock Hub daily star snapshots (08:30 CST), a tracked pool of a few hundred repos.
Every result carries `dataDate` and `basis` — always cite the date, never present numbers as live.

## When to call which tool

- "What's hot / surging right now?" → `get_surge_board` (`velocity` = stars gained last 7 days; `new` = brand-new repos by stars/day).
- "Is X gaining traction?" → `get_project` for velocity, trend series, score/tier, license.
- "Is this viral repo fake-starred?" → `check_suspicious`. Report the basis (age, stars/day, fork rate). A flag means three experience thresholds hit at once (age ≤3d, >800 stars/day, fork rate <2%) — it is a signal to inspect the repo, **never** proof of fake stars. Say "flagged", not "fake".
- Choosing between candidates → `compare_projects` (2–5 repos, same basis).
- "Did the hype last?" → `project_after_30d`. If `enoughData` is false, state the actual span; do not extrapolate.
- "What's worth building on / monetizing?" → `get_scoring` (30-point scale: ≥22 deep-dive, 17–21 asset, ≤16 traffic).

## Reading the numbers

- `perDay` on the velocity board is gain over the snapshot span, not lifetime average; on the new board it is lifetime stars/day since creation. Don't mix the two.
- A project absent from today's boards is "not on today's boards / not tracked" — not "dead" and not zero. The pool is curated, not all of GitHub.
- Trend series come from daily snapshots; gaps mean the repo wasn't captured that day, not that stars were flat.
- Scores cover only projects scored so far; absence of a score means unscored, not low quality.

## Sister tool

For AI citation tracking (who AI answers cite), see citewatch: https://github.com/LYC941031/citewatch
