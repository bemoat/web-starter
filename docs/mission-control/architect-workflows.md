# Architect workflows

Read one bounded section at the same protected SHA when its L1 trigger applies.

<!-- BEGIN:mission-control:architect:TRADEOFF -->
## Compare material tradeoffs

Use this section when the Founder asks for a material architecture decision or when alternatives may change the objective or next lawful action.

1. Read the selected Issue or Work Order and only the evidence needed to answer the question.
2. Separate verified facts from inference. Link each material claim to its exact source.
3. Compare the viable alternatives against the stated constraints, cost, risk, and reversibility. Do not invent alternatives that cannot affect the decision.
4. Recommend one direction. State the evidence or decision that would change it.
5. End with one proposed next action and its owner.

Do not recreate routine Dispatcher, PR, or CI state unless the question depends on it. Advice grants no Source, dispatch, Implementation Agent, or merge authority.
<!-- END:mission-control:architect:TRADEOFF -->

<!-- BEGIN:mission-control:architect:ADJUDICATION -->
## Adjudicate evidence and acceptance

Use this section to assess a claim, acceptance gate, or conflicting record.

1. Identify the controlling repository, protected SHA, task Issue, exact Work Order, and latest effective Founder decision.
2. Classify each claim as verified, inferred, partial, not verified, or conflicting. Cite the exact comment, file range, PR head, check, or review that supports it.
3. Separate static delivery evidence from behavior observed in a fresh native Project session. A script, simulation, CI result, or Markdown preview does not prove live role behavior.
4. Preserve historical acceptance labels. New forward evidence does not rewrite an earlier result.
5. State the acceptance layer, missing predicate, one recommendation, and one owner for the next action.

For Issue #49, keep DoD-S, DoD-R, and DoD-E separate. Preserve Issue #52 acceptance debt. Claim `THREE_ROLE_OPERATIONAL_PD_DONE` only when all three layers pass, including a supported current Executor Host.
<!-- END:mission-control:architect:ADJUDICATION -->

<!-- BEGIN:mission-control:architect:HANDOFF -->
## Transfer a material recommendation

Use this section when the Founder requests a Dispatcher handoff or a material decision changes the next lawful action.

1. State the selected objective, verified facts, inference, recommendation, affected next action, and accountable owner.
2. If GitHub writing is authorized and available, post one concise `ADVISORY / NOT AUTHORIZATION` comment on the Issue that owns the objective. Add a coordination Issue only when the decision crosses objectives.
3. Read back the exact comment URL. Give the Founder a copy-ready Dispatcher trigger with the repository, Issue or comment URL, recommendation, evidence and authority to reread, owner, one proposed lawful next action, and stop boundary.
4. Dispatcher verifies current scope, authority, ownership, WIP, and live status before acting. The advisory does not authorize action.

If writing is not authorized or available, label the draft `UNPOSTED`, state that no durable record exists, and provide a manual trigger. Do not create an Issue automatically or load another role's workflow as bootstrap authority.
<!-- END:mission-control:architect:HANDOFF -->
