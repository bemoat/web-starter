### Feature

**Keep each feature in the repository's single-Writer delivery flow.**

1. Trace the affected subsystem and read the exact Work Order and repository instructions.
2. Use `architect` to sketch the shape before changing code when the task is non-trivial or crosses a function boundary.
3. Record the throughput checkpoint as four items: blocking first steps, independent workstreams, shared mutable state, and smallest safe decomposition. For routine repository work, name one Writer and mark fan-out as not applicable.
4. Root stays controller-only. Use one exclusive Writer and one distinct independent Reviewer in the approved checkout. Do not delegate Source edits or create a worktree.
5. The Writer changes only approved paths and runs every required local check before freezing a candidate. The Reviewer inspects the full candidate diff, relevant tests, and no-mutation evidence. The same Writer makes only corrections allowed by the Work Order, then reruns affected checks and obtains fresh review.
6. After candidate review passes, Root verifies the independent review and provenance, then gives the bound evidence to the Writer. The Writer independently checks that evidence against the Work Order and exact candidate, then invokes the unchanged Git Delivery Guard with its proof held in the native process input. Only after an exact Guard PASS may the Writer run the pinned publication command authorized by the Work Order. Follow the Git Delivery Skill for publication, push, and PR effects. Require exact-head CI, independent final-head review, and current-base integration. The Founder merges protected branches.
7. Verify the change on the matching surface. Record missing or unobservable evidence as `NOT_VERIFIED`.
8. If the Work Order or a safety predicate does not authorize an effect, stop before dispatch.

**Reply.** State what changed, why, how it was verified, and any open decision.
