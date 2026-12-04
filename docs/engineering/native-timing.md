# How to record an Issue timing trace

Use this procedure during a separately approved engineering task when Codex Desktop hooks or their task binding are not verified. It records explicit checkpoints in the owning GitHub Issue. It does not enable hooks or change task authority.

## Start only from an approved task

Before recording a trace, identify the live Issue and the Founder-approved Work Order comment for the engineering task. Confirm the repository, protected base SHA, and permitted work. The timing record observes that task. It does not authorize work.

Use one trace ID for the task attempt. A trace ID is a correlation label, not a credential. Record the repository, Issue number, Work Order comment URL and ID, protected base SHA, trace ID, and attempt number in the first Issue receipt. Do not copy the full prompt into the receipt.

Capture each timestamp with the available UTC clock when the checkpoint happens. Record the checkpoint name, timestamp, source, and result. If you did not record a timestamp when the event happened, use `NOT_MEASURED`. Do not reconstruct a time from memory, a commit, or an unrelated Host event.

## Record the admission checkpoints

Record these checkpoints in order. Use `PASS` only for the named logical checkpoint. A Host event can confirm that an event occurred, but it cannot prove the admission checks passed.

| Checkpoint | Record `PASS` when | Timestamp source |
| --- | --- | --- |
| T0 `ROOT_START` | The Root begins the approved Issue task. | Root records UTC when the task starts. |
| T1 `L0_L1_READ` | Root finishes the required root instructions and bounded L1 read. | Root records UTC after the read. |
| T2 `PREFLIGHT_PASS` | Issue authority, Host boundary, checkout ownership, protected ref, locks, and WIP checks pass. | Root records UTC after all checks pass. |
| T3 `STAGE_A_PASS` | Root completes its read-only PStack Stage A checks. | Root records UTC after Stage A. |
| T4 `WRITER_SPAWN` | The Host creates the one eligible Writer and returns its identity. | Root records UTC after the spawn result. A `SubagentStart` observation alone is `SPAWN_OBSERVED`, not `PASS`. |
| T5 `STAGE_B_PASS` | The Writer completes Stage B and reports its admission receipt before any mutation. | Root records UTC after receiving the receipt. |

Add a separate row for each later boundary that occurs: first authorized mutation, PR opened, exact-head CI result, independent review result, Founder merge, exact merge-SHA CI, and any separately authorized checkout release. Mark a boundary `NOT_REACHED` when the task has not reached it. Do not infer a missing checkpoint from a later timestamp.

If the clock, Host event, or stage result is unavailable, record `NOT_OBSERVABLE` for that evidence. Keep an observed event separate from a logical result. For example, a successful child spawn is an observed Host event; it does not prove Stage B passed.

## Publish one bounded receipt

After the task reaches a useful boundary, use only a GitHub Connector that the task already authorizes. Before posting, have the authorized Dispatcher or Connector reconcile the live owning Issue, Founder Work Order, repository, and current task scope. Do not post if that authority no longer matches.

Post one concise metadata-only comment on the owning Issue. Read the comment back and verify its Issue and Work Order binding and receipt contents. If the POST result is ambiguous, check the owning Issue for a matching receipt before retrying. Match the Issue, Work Order comment URL and ID, trace ID, and attempt. If GitHub is unavailable, mark `GITHUB_SYNC_PENDING` in the task's existing status and continue only the already authorized engineering work. Retry only after checking the Issue for a matching receipt and reconciling live authority again. If the task reaches a materially new boundary, post one final summary comment. Keep the total at two timing comments or fewer for the Work Order. Do not post one comment per event.

Use this example shape and omit fields that do not apply. Bind each actual receipt to its owning repository and Work Order:

```text
ISSUE_TIMING_CHECKPOINT
repo=bemoat/web-starter-v2
issue=<number>
work_order=<Founder comment URL>#issuecomment-<id>
base_sha=<full SHA>
trace_id=<correlation label>
attempt=<number>
captured_at_utc=<ISO-8601 UTC>
source=ROOT_CLOCK_AND_EXPLICIT_CHECKPOINTS
status=CHECKPOINT_ONLY
events=
  T0 ROOT_START | <UTC> | PASS | Root clock
  T1 L0_L1_READ | <UTC or NOT_MEASURED> | <PASS or NOT_MEASURED> | Root clock
  T2 PREFLIGHT_PASS | <UTC or NOT_MEASURED> | <PASS or NOT_MEASURED> | Root receipt
  T3 STAGE_A_PASS | <UTC or NOT_MEASURED> | <PASS or NOT_MEASURED> | Root receipt
  T4 WRITER_SPAWN | <UTC or NOT_MEASURED> | <PASS, SPAWN_OBSERVED, or NOT_MEASURED> | Host spawn result
  T5 STAGE_B_PASS | <UTC or NOT_MEASURED> | <PASS or NOT_MEASURED> | Writer receipt
limitations=<short factual limitations>
```

Use full UTC timestamps such as `2026-11-06T02:30:00Z`. If a GitHub comment records a receipt, preserve both `captured_at_utc` and GitHub's separate comment creation time. GitHub timestamps show when the comment was created, not when each checkpoint happened.

Do not include prompts, transcripts, tool inputs, environment values, secrets, file contents, raw session or agent IDs, or tokens. Use a short pseudonymous label only when an ID is needed to distinguish the approved Implementation Agent from other observed agents. Never publish a Host event that cannot be bound to the approved Issue and Work Order.

## Native hook limitation

The [Codex Hooks documentation](https://learn.chatgpt.com/docs/hooks) describes project-local lifecycle hooks and trust review. Repository files and public documentation do not prove that the selected Desktop build supports the needed events, that the project hook layer is trusted, or that a callback belongs to this approved task. A `SessionStart` event may occur before the Work Order is bound. A `SubagentStart` event identifies a parent session and child, but does not prove Implementation Agent admission or Stage B.

Until the local Desktop build, effective hook policy, exact reviewed hook definition, real callback delivery, task binding, and approved scratch boundary are verified on the actual Host, record `HOOK_DELIVERY_NOT_VERIFIED / CHECKPOINT_ONLY`. Do not install, trust, enable, or run an unreviewed hook. Do not create scratch or change Host settings as part of this fallback.

The first real trace must come from a separate, worthwhile engineering task with its own current Founder approval. Do not create a sample task for timing. Do not claim a speed improvement from this procedure alone.
