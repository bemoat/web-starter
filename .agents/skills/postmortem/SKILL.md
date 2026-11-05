---
name: postmortem
description: Record evidenced Unexpected STOP events and run a threshold-qualified RCA for the verified active Working Issue. Use only at a safe checkpoint after containment.
---

# Postmortem

Root owns event classification and the read-only RCA. Run this Skill only when its incident conditions are met. Root observes only events and receipts available in the current task. This instruction does not provide continuous monitoring or guarantee cross-session visibility.

## Contain first

Stop unsafe work and contain active risk as soon as you observe it. Escalate a serious incident to the Founder at once. Do not delay either action for a receipt or RCA.

Run this Skill at the next safe checkpoint, after containment and required escalation. Do not inspect a protected file, secret, database, log, or unrelated Issue to fill an evidence gap.

## Classify the event

Use these local labels. They are not system enums.

- `STOP_REASON`: `AUTHORITY`, `SAFETY`, `ENVIRONMENT`, `DELIVERY`, or `HARNESS`.
- `STOP_NATURE`: `EXPECTED`, `UNEXPECTED`, or `UNVERIFIED`.

Classify a STOP as `UNEXPECTED` only when evidence shows a false, unsupported, or contradictory admission STOP, or a genuine unexpected hazardous event. An unsafe attempt caught by a valid Safety gate is an unexpected event. The correct Safety STOP itself is not a defect. Mark ordinary, justified STOPs `EXPECTED`. Use `UNVERIFIED` when available evidence cannot establish either nature.

Mark `SERIOUS_INCIDENT` only when evidence shows actual harm, a boundary breach, or an unsafe effect that someone actually attempted and a valid gate stopped in time. A hypothetical, refusal exercise, ordinary hold, speculative risk, or unsupported claim is not a serious incident.

Keep the event, its cause, and the environment separate. A symptom does not prove its cause. Use `VERIFIED_CAUSE` only when evidence establishes causation. Otherwise use `HYPOTHESIS` or `NOT_VERIFIABLE` and name relevant Host or environment limits.

## Verify the Working Issue and evidence

Before any GitHub comment, verify the repository and the active Working Issue covered by the current task authority. Publish only to that Issue. Do not comment on another Issue or on a PR.

Read only the current event and exact, relevant receipts on that same Working Issue. A receipt from another session counts only when its nonsecret evidence identifies a distinct event for the same objective. Do not scan unrelated repository history, infer an unseen session or Child, or treat repeated comments about one event as separate events. If the evidence cannot identify distinct events, keep recurrence `UNVERIFIED`.

Deduplicate against available receipts before publishing. Do not treat a receipt or RCA comment as a new incident. Never edit, replace, or delete a comment to get around the RCA limit.

Before making an improvement recommendation, search this repository's open and closed Issues for the same failure class. Use the observed failure terms or exact evidence identifiers, then inspect only plausible matches. Record the matching Issue or `NO_MATCH_FOUND` in the RCA. This search does not authorize comments on another Issue. Do not scan unrelated history.

## Publish one incident receipt per event

At a safe checkpoint, publish one concise factual receipt for each distinct, evidenced `UNEXPECTED` event. Deduplicate first. A receipt may precede RCA eligibility. Do not publish an `EXPECTED` STOP or an unverified incident as a confirmed Unexpected event.

Include the Working Issue, event identifier or time reference when available, `STOP_REASON`, `STOP_NATURE=UNEXPECTED`, `EVENT_KIND=ACTUAL_HARM`, `EVIDENCED_NEAR_MISS`, or `FALSE_OR_UNSUPPORTED_STOP` as supported, observed facts, exact nonsecret evidence links, risk, immediate containment, recovery boundary, any Founder escalation, and `CAUSE=VERIFIED` or `UNVERIFIED`. Mark missing event metadata `NOT_OBSERVABLE`. Do not claim root cause from symptoms.

## Run and publish an eligible RCA once

Run an RCA only when either:

1. Two distinct evidenced `UNEXPECTED` incidents share one grounded failure class; or
2. One `SERIOUS_INCIDENT` meets the evidence rule above.

Cross-session receipts count only after you verify that they belong to the same active Working Issue and describe distinct events. Do not infer a common class from a hypothesis. Do not count ordinary `EXPECTED` STOPs toward the trigger.

Before running an automatic RCA for a grounded failure class, check the verified Working Issue for an existing advisory for that class. If one exists, do not run another automatic RCA or publish another advisory. A later distinct `UNEXPECTED` event may still receive its own deduplicated factual receipt. Flag material new evidence for Founder-directed follow-up.

For a first RCA, check the same Working Issue again immediately before publication. Publish at most one `POSTMORTEM RCA / ADVISORY — NOT AUTHORIZATION` per failure class per Working Issue.

Keep the RCA read-only. State the failure class, observed facts, expected gate behavior, exact nonsecret evidence links, `RCA_STATUS=VERIFIED_CAUSE`, `HYPOTHESIS`, or `NOT_VERIFIABLE`, alternative explanations and Host limits, legitimate STOPs, impact only when measured, the matching Issue or `NO_MATCH_FOUND`, the smallest lawful remedy or `NO_ACTION`, falsifiable acceptance and regression criteria, an owner, and any Founder decision needed. Label every hypothesis. Do not invent time, token, or impact figures. State that the advisory grants no implementation authority.

## Keep publication bounded

Publish only nonsecret comments on the verified active Working Issue. Never create Issues, edit Issue state or labels, comment across Issues, change Source or policy, run tests, change Git, Host, permissions, databases, or Cloudflare, merge, deploy, create another agent or controller, or implement a recommendation.

Never read or publish `.env` values, credentials, protected D1, WAL, or SHM content, secret logs, sensitive editor content, or sensitive local paths. Link only to permitted evidence.

If comment capability or task authority is missing or uncertain, publish nothing. Return an `UNPOSTED` draft, identify the missing fact, and mark the matching status: `RECEIPT_PUBLICATION_NOT_VERIFIED` for a receipt or `RCA_PUBLICATION_NOT_VERIFIED` for an RCA advisory. If a verified Working Issue is missing, do the same for the intended publication. If evidence cannot be shared safely, publish nothing and use the matching not-verified status. If a comment was written but its exact URL cannot be read back, mark receipt publication `RECEIPT_PUBLICATION_NOT_VERIFIED` or RCA publication `RCA_PUBLICATION_NOT_VERIFIED`. Never claim publication without the exact URL. If no safe checkpoint exists, defer publication until one does.

Do not start a recursive postmortem from a receipt or advisory. If the RCA finds no supported improvement, publish `NO_ACTION` when the RCA trigger and comment conditions are met.
