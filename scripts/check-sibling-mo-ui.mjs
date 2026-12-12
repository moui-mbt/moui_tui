#!/usr/bin/env node

// The external TUI stack intentionally depends on a sibling MoUI checkout.
// Fail with an actionable message before MoonBit produces a cryptic
// module-resolution error.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const PINNED_MOUI_SHA = "0df75b6d909d1d42229fc25105f9446ec81bb979";
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sibling = resolve(repoRoot, "../MoUI");
const requirePinned = process.argv.includes("--require-pinned");
const required = [
  "moui/moon.mod",
  "moui/render/renderer.mbt",
  "moui_terminal/moon.mod",
];

const missing = required.filter(path => !existsSync(join(sibling, path)));
if (missing.length > 0) {
  console.error("MoUI sibling checkout is missing or incomplete.");
  console.error(`Expected exactly this relative path: ${sibling}`);
  console.error("Missing:");
  for (const path of missing) console.error(`  - ${path}`);
  console.error("");
  console.error("Set it up from the MoUI-TUI clone's parent directory:");
  console.error("  git clone https://github.com/wzzc-dev/MoUI.git MoUI");
  console.error(`  git -C MoUI checkout ${PINNED_MOUI_SHA}`);
  process.exit(1);
}

const expectedModules = new Map([
  ["moui/moon.mod", "wzzc-dev/moui"],
  ["moui_terminal/moon.mod", "wzzc-dev/moui_terminal"],
]);
for (const [path, expected] of expectedModules) {
  const text = readFileSync(join(sibling, path), "utf8");
  const name = text.match(/^name\s*=\s*"([^"]+)"/m)?.[1];
  if (name !== expected) {
    console.error(
      `Sibling module ${path} is ${name ?? "<missing>"}, expected ${expected}`,
    );
    process.exit(1);
  }
}

const head = spawnSync("git", ["-C", sibling, "rev-parse", "HEAD"], {
  encoding: "utf8",
});
if (head.error) {
  console.error(`Cannot read the sibling MoUI commit: ${head.error.message}`);
  process.exit(1);
}
const sha = head.stdout.trim();
console.log(`MoUI sibling: ${sibling}`);
console.log(`MoUI commit:  ${sha}`);
if (sha !== PINNED_MOUI_SHA) {
  const message =
    `MoUI commit ${sha} differs from the pinned TUI migration base ${PINNED_MOUI_SHA}`;
  if (requirePinned) {
    console.error(`${message}.`);
    console.error("Check out the pinned commit before running blocking TUI checks.");
    process.exit(1);
  }
  console.warn(`${message}; continuing because --require-pinned was not requested.`);
}
