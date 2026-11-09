<!-- BEGIN:executor-guide:L2:checkout-release -->
## Checkout release

Read only after a Founder merge and exact-merge checks, when the original task separately grants an objective-specific local checkout release. No Source or premerge delivery permission implies release authority. The Founder alone merges protected branches.

Verify the actual merge SHA M and App15368 `check=PASS` on exact M. The prior Writer must release its ownership. Root then admits one fresh, exclusive Maintenance Child under the exact unused grant. Recheck actual Host effects, canonical checkout/origin, live protected ref, one worktree, ownership, locks, all tracked/untracked/ignored/generated WIP, and safe expected path effects and fast-forward ancestry. The Writer lease does not transfer to Maintenance.

A no-op is allowed only when the sole checkout is already on local `dev`, tracked state is clean, and `HEAD`, local `dev`, `origin/dev`, and freshly verified protected `dev` all match, after fresh WIP/lock checks and current authority plus positive exclusive Maintenance ownership. Otherwise the Maintenance Child uses only the grant's safe switch and fast-forward-only path. It must read back the result and preserve all WIP. Terminal PASS or STOP consumes the one-shot.

Never reset, stash, clean, force, delete/prune branches, create another worktree, opportunistically repair state, or release to a substituted target. A prior terminal PASS may be read back without replaying its Git effects. If authority, M/check, ownership, Host, refs, locks, WIP, or ancestry is unclear, stop and preserve state. This release authorizes no other task.
<!-- END:executor-guide:L2:checkout-release -->
