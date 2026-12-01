# NOTICE for the skills-only distribution

This distribution contains MIT-licensed work from three upstream sources. The copyright notices and license terms travel beside this file.

This repository-local Codex package intentionally excludes Claude marketplace metadata, hook files, and upstream-only agent definitions. No PStack `SessionStart` hook is active.

## Upstream sources

| Included work | Upstream | Copyright | License |
| --- | --- | --- | --- |
| pstack-derived skills, principles, and scripts (upstream agent definitions are provenance-only and omitted locally) | [cursor/plugins/pstack](https://github.com/cursor/plugins/tree/e46364b8be46000b7df0f260550cd712afbb8d36/pstack), with later additions from [3fe2823](https://github.com/cursor/plugins/tree/3fe2823ce17c1656c222d4b7c59d3f82fbf20143/pstack) , [4612556](https://github.com/cursor/plugins/tree/4612556/pstack), and [7314f72](https://github.com/cursor/plugins/tree/7314f72/pstack) | (c) 2026 Lauren Tan | [MIT](LICENSE) |
| `deslop`, `make-pr-easy-to-review`, `fix-ci`, `fix-merge-conflicts`, `get-pr-comments`, and `what-did-i-get-done` | [cursor/plugins/cursor-team-kit](https://github.com/cursor/plugins/tree/e46364b8be46000b7df0f260550cd712afbb8d36/cursor-team-kit) | (c) 2026 Cursor | [MIT](LICENSE-cursor-team-kit) |
| `thermos`, `thermo-nuclear-review`, and `thermo-nuclear-code-quality-review` (upstream subagent definitions are provenance-only and omitted locally) | [cursor/plugins/thermos](https://github.com/cursor/plugins/tree/118e73b0e196e4d49d5aade7ce6dd8985a621f68/thermos) | (c) 2026 Cursor | [MIT](LICENSE-thermos) |

The selected pstack-claude baseline is v0.9.162 at commit `abedb40100a6fab56f991bfcd76834a4d9191418`. The port changes runtime names, tool calls, model defaults, and supporting prose. The port's modifications and additions are (c) 2026 Michael Denyer under the same [MIT license](LICENSE). The [repository notice](https://github.com/michael-denyer/pstack-claude/blob/abedb40100a6fab56f991bfcd76834a4d9191418/NOTICE.md) records full provenance. The [change log](https://github.com/michael-denyer/pstack-claude/blob/abedb40100a6fab56f991bfcd76834a4d9191418/CHANGES.md) records each release. The pinned [`tools/upstream.json`](https://github.com/michael-denyer/pstack-claude/blob/abedb40100a6fab56f991bfcd76834a4d9191418/tools/upstream.json) and [`tools/forks.json`](https://github.com/michael-denyer/pstack-claude/blob/abedb40100a6fab56f991bfcd76834a4d9191418/tools/forks.json) record upstream inputs, exclusions, and retained adaptations.
