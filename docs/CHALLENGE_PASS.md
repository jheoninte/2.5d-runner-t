# Requested challenge changes — 2026-12-09

| Stage | Authored change |
|---|---|
| 02 | Pop spike (28,15), before exit29 |
| 03 | Quick hatch (27,16), void at (27,17) |
| 05 | Pop spike (29,15), after fake27 and before true30 |
| 06 | Pop spike (28,11), before exit29 |
| 07 | Add falling rocks (8,13),(26,13): seven total |
| 08 | Repeat warning/flight every180ticks; quick hatch (22,16) with void below |
| 09 | Add falling rocks (19,11),(22,11),(25,11): seven total |
| 10 | Accepted, unchanged |
| 12 | Pop spike (29,11), before final fled door30 |
| 14 | After total Q collapse: accepted left jump creates one tile four columns left, TTL60ticks, maxone |
| 15 | Existing R→r→u→y extended to w(23,14), requiring another rightward pursuit |

Coordinates are zero-based source cells. Existing14tick hidden-spike arming and24tick arrow warning remain. New floor gaps remove lower support as well as the hatch. Seven rocks in07reflect the actual five-rock baseline, despite the prompt recalling six.

## Rescue invariants

- Availability requires every Q tile to have reached its authoritative collapse threshold.
- Accepted ground/coyote jump plus left input near row16creates at most one replacement, only in Q columns9–26. Idle, held input alone and air presses cannot spawn tiles.
- Lifetime is60simulation ticks; pause does not advance it, expiry clears collision, retry clears state and visual hints. Creation replaces the previous tile; no accumulating bridge.
- The single cyan lip/chevrons, remaining-life bar and existing HUD hint explain the visible option. Reduced/effects-off retains these rule cues.
- Exact rescue cell/TTL/coyote/jump-buffer/jumping state and repeating projectile phase are included in solver keys. World clone and reset preserve/clear them appropriately.

## Verification and limits

37unit tests, typecheck/build, source01and all20clean replay wins. Actual browser clean replays on every edited stage plus unchanged10; six late14frames and a separate clean delayed rescue witness (758ticks). Stage14's pre-existing fast route remains384ticks; stage15new witness587ticks. Browser timing probe covers three sniper cycles. See docs/STATUS.md and artifacts/challenges for reports.

Policy report uses fixed1200tick budgets. Idle, always-right and fixed48tick jump rhythm each0/11wins; solver oracle11/11. Precise late14route succeeds; a synthetic6tick-lag controller does not succeed in12seeds, although its intact-floor calibration crosses the rescue corridor12/12. Final bank spikes also expose that controller's limited strategy. Therefore retain the requested strict one-tile rescue but do not claim human-balanced difficulty or increased fun from these data. Hands-on play is the next calibration source. No physical iPhone or inactive Godot certification.
