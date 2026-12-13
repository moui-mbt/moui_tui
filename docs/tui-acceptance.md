# TUI acceptance and PTY evidence

The external TUI stack is accepted by behavior, not by renderer internals.

## Acceptance apps

- `examples/tui_layers/terminal` is the two-pane acceptance app. It covers focus
  traversal, list selection, tree folding, keypress-without-submit, mouse click
  and wheel, resize reflow, only-visible projection, hovered-pane wheel, and
  theme-to-ANSI color delivery.
- `examples/counter/terminal` is the minimal TUI fixture. It carries the
  label-row-is-click-row invariant that only a button whose label is the
  control can show.

Both entrypoints are thin composition roots. They select an app and call
`@tui_host.run_program`; raw mode, the alternate screen, mouse/keyboard
protocols, cleanup, and the `tui-ansi` provider declaration stay in
`moui_tui_host`.

## Real-PTY smoke

```sh
sh scripts/tui-pty-smoke.sh
```

The script:

1. builds both native entrypoints;
2. fails if either executable is missing — an unset `MOUI_TUI_*_BIN` would
   silently skip cases, which is false green here;
3. sets `TERM=xterm-256color` and `MOUI_TUI_SMOKE_LOG`;
4. runs `moon test moui_tests/tui_pty_smoke --target native`.

The test spawns each app inside a real POSIX PTY through the copied
`moui_tests/pty_host` helper, injects keyboard and mouse input, and decodes the
ANSI byte stream back into a cell grid. Completion is content-anchored: a case
waits for the frame needle that proves its update landed, then flushes a short
confirmation window. Sessions are serialized so CPU starvation cannot turn the
confirmation window red.

Raw failure streams are written only on assertion failure under
`artifacts/smoke/tui-pty-smoke/raw-stream.log`; `artifacts/` is gitignored.

## Evidence boundary

The PTY gate runs on Linux `ubuntu-24.04` and macOS in CI. It is hosted-runner
behavior evidence from a real POSIX pseudo-terminal; it is not
physical-device L3 evidence. The host is POSIX-only, so Windows is not required.

## Moving the gate here

`moui_tests/pty_host` is a copy of the small helper used by the main Skia
terminal emulator's tests. It is copied because the external tests must not
import `examples/terminal/pty_host` across repositories. The main repository
keeps its own helper for `examples/terminal/`.

`moui_tests/tui_spike` was retired with the migration. It depended on the full
Showcase app; equivalent projection coverage lives in
`moui_tui_renderer/projection_test.mbt` and the renderer tests, so the Showcase
app is not copied here.
