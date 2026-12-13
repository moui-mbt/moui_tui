# MoUI-TUI

External repository for the experimental MoUI terminal output stack. It owns
the ANSI cell renderer, the POSIX terminal host, the TUI acceptance apps, and
the real-PTY evidence that exercises them.

## Ownership boundary

This repository owns:

- `moui_tui_renderer/` (`wzzc-dev/moui_tui_renderer@0.10.7`) — semantics-frame
  to ANSI cell projection
- `moui_tui_host/` (`wzzc-dev/moui_tui_host@0.10.7`) — raw-mode POSIX TTY input
  and terminal lifecycle
- `examples/tui_layers/` and the minimal `examples/counter/app` +
  `examples/counter/terminal` fixture
- `moui_tests/tui_pty_smoke/`, the copied `moui_tests/pty_host/` helper, and the
  compatibility contract test
- `scripts/tui-pty-smoke.sh`

The main [MoUI](https://github.com/wzzc-dev/MoUI) repository keeps:

- `moui_terminal/` — the renderer-independent terminal domain, including
  Unicode width, screen model, and input vocabulary
- `examples/terminal/` — the featured Skia terminal emulator, including its own
  `pty_host/` helper
- the public compatibility surface `RendererBackendKind::TerminalAnsiNative`,
  label `terminal-ansi-native`, family `Terminal`, and short label `tui`

There is intentionally no second copy of the terminal domain here. The external
workspace consumes `wzzc-dev/moui@0.10.7` and
`wzzc-dev/moui_terminal@0.10.7` from the sibling checkout.

## Sibling MoUI checkout

The workspace depends on a sibling checkout at this exact relative path:

```text
parent/
  MoUI/
  MoUI-TUI/
```

From `MoUI-TUI`'s parent directory:

```sh
git clone https://github.com/wzzc-dev/MoUI.git MoUI
git -C MoUI checkout 0df75b6d909d1d42229fc25105f9446ec81bb979
git clone https://github.com/moui-mbt/moui_tui.git MoUI-TUI
```

The initial pin is MoUI `main` at
`0df75b6d909d1d42229fc25105f9446ec81bb979`. The matching MoUI removal PR is
open against that repository; until it merges, the pin still contains the TUI
output modules. Advancing this pin after the removal merge is a deliberate
follow-up, not something CI does automatically.

Fail closed before MoonBit resolves modules:

```sh
node scripts/check-sibling-mo-ui.mjs --require-pinned
```

CI checks out the exact pinned SHA. There is no nightly drift job that advances
the pin.

## Local commands

Run from this repository's root:

```sh
node scripts/check-sibling-mo-ui.mjs --require-pinned
node scripts/check-tui-compatibility.mjs
moon fmt --check
moon check --target native
moon test moui_tui_renderer --target native
moon test moui_tui_host --target native
moon test moui_tests/tui_compatibility --target native
sh scripts/tui-pty-smoke.sh
```

`scripts/tui-pty-smoke.sh` builds `examples/tui_layers/terminal` and
`examples/counter/terminal`, refuses to run when either binary is missing, then
runs the moved `moui_tests/tui_pty_smoke` gate with `TERM=xterm-256color`.

## Compatibility contract

`checks/tui-compatibility.json` is the read-only provider contract:

- provider id `tui-ansi`
- backend `TerminalAnsiNative`, label `terminal-ansi-native`, short label `tui`
- family `Terminal`, family label `terminal`
- module versions `0.10.7` for the renderer and host

The MoonBit test `moui_tests/tui_compatibility` constructs the real
`@tui_renderer.ansi(...)` provider and compares its id, descriptor, backend and
family labels with that file. The Node check also compares the file with the
pinned sibling MoUI public enum/label surface. A label rename in MoUI therefore
fails externally as well as in MoUI's own API checks.

## PTY evidence boundary

The host is POSIX-only. CI runs Linux (`ubuntu-24.04`) and macOS; Windows is not
supported and is not required. The PTY smoke is behavior evidence from a real
POSIX pseudo-terminal: it builds native entrypoints, decodes their ANSI byte
streams back into a cell grid, and asserts what the terminal displays. CI
runner evidence is not physical-device L3 evidence and must not be labeled as
such. Raw failure streams are written under
`artifacts/smoke/tui-pty-smoke/` and are never committed.

## Migration and release rule

The migration to this repository is a plain copy, not a `git filter-repo`
history rewrite. `git-filter-repo` is available, but the acceptance apps and
tests are being restructured into a standalone workspace, so a filtered history
would be misleading about paths that no longer exist. The source snapshot is
MoUI `0df75b6d909d1d42229fc25105f9446ec81bb979`.

`moui_tests/tui_spike/` was retired rather than moved: it depends on the full
Showcase app, and the equivalent projection coverage already exists in
`moui_tui_renderer` tests. The Showcase app is intentionally not copied here.

This repository does **not** publish, tag, or create releases without an owner
decision. The existing `moui_tui_renderer` / `moui_tui_host@0.10.7` registry
artifacts remain valid during the migration. A future release line and its
automation are a separate owner decision; the README must not claim "no
publish" while a package is being published.
