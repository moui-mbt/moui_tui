#!/usr/bin/env node

// Read-only provider contract check. The external provider, its capabilities,
// and the local module versions must stay aligned with the checked-in contract.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const contract = JSON.parse(
  readFileSync(join(repoRoot, "checks/tui-compatibility.json"), "utf8"),
);

const expected = {
  providerId: "tui-ansi",
  backend: "TerminalAnsiNative",
  family: "Terminal",
  backendLabel: "terminal-ansi-native",
  shortLabel: "tui",
  familyLabel: "terminal",
};

function fail(message) {
  console.error(message);
  process.exit(1);
}

for (const [key, value] of Object.entries(expected)) {
  if (contract[key] !== value) {
    fail(
      `checks/tui-compatibility.json ${key} is ${JSON.stringify(contract[key])}, expected ${JSON.stringify(value)}`,
    );
  }
}

const externalRenderer = readFileSync(
  join(repoRoot, "moui_tui_renderer/binding_factory.mbt"),
  "utf8",
);
if (!externalRenderer.includes('id="tui-ansi"')) {
  fail("moui_tui_renderer binding_factory.mbt no longer declares id=\"tui-ansi\"");
}

const externalCapabilities = readFileSync(
  join(repoRoot, "moui_tui_renderer/capabilities.mbt"),
  "utf8",
);
for (const needle of [
  'provider_id="tui-ansi"',
  "backend=TerminalAnsiNative",
  "family=Terminal",
]) {
  if (!externalCapabilities.includes(needle)) {
    fail(`moui_tui_renderer capabilities.mbt is missing: ${needle}`);
  }
}

for (const [moduleName, version] of Object.entries(contract.moduleVersions)) {
  const manifest = readFileSync(
    join(repoRoot, moduleName, "moon.mod"),
    "utf8",
  );
  const declared = manifest.match(/^version\s*=\s*"([^"]+)"/m)?.[1];
  if (declared !== version) {
    fail(
      `${moduleName}/moon.mod version is ${declared ?? "<missing>"}, contract says ${version}`,
    );
  }
}

console.log(
  "TUI compatibility contract matches the external provider and module versions.",
);
