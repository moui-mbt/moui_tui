///|
/// The contract file lives at the repository root; `moon test` may start the
/// test process either at the root or at the package directory, so try the
/// small set of paths that can reach it and fail closed otherwise.
fn read_first(paths : Array[String]) -> String raise {
  for path in paths {
    let text = @fs.read_file_to_string(path) catch { _ => continue }
    return text
  }
  fail("TUI compatibility test could not read any of: " + paths.join(", "))
}

///|
fn contract_text(contract : @json.Json, key : String) -> String raise {
  match contract {
    Object(fields) =>
      match fields.get(key) {
        Some(String(value)) => value
        _ => fail("TUI compatibility contract is missing string field " + key)
      }
    _ => fail("TUI compatibility contract must be a JSON object")
  }
}

///|
fn contract_module_version(
  contract : @json.Json,
  module_name : String,
) -> String raise {
  match contract {
    Object(fields) =>
      match fields.get("moduleVersions") {
        Some(Object(versions)) =>
          match versions.get(module_name) {
            Some(String(version)) => version
            _ =>
              fail(
                "TUI compatibility contract is missing module version " +
                module_name,
              )
          }
        _ => fail("TUI compatibility contract is missing moduleVersions")
      }
    _ => fail("TUI compatibility contract must be a JSON object")
  }
}

///|
fn manifest_version(text : String) -> String raise {
  for line in text.split("\n") {
    let trimmed = line.trim()
    if trimmed.has_prefix("version") {
      let parts = trimmed.split("\"").to_array()
      if parts.length() >= 2 {
        return parts[1].to_owned()
      }
    }
  }
  fail("MoonBit module manifest has no version field")
}

///|
fn read_contract() -> @json.Json raise {
  let text = read_first([
    "checks/tui-compatibility.json", "../checks/tui-compatibility.json", "../../checks/tui-compatibility.json",
    "../../../checks/tui-compatibility.json",
  ])
  @json.parse(text) catch {
    _ => fail("checks/tui-compatibility.json is not valid JSON")
  }
}

///|
test "real provider matches the read-only compatibility contract" {
  let contract = read_contract()
  let provider = @tui_renderer.ansi(sink=@tui_renderer.TuiSink::discard())
  let descriptor = provider.descriptor()
  assert_eq(provider.id(), contract_text(contract, "providerId"))
  assert_eq(descriptor.backend.label(), contract_text(contract, "backendLabel"))
  assert_eq(
    descriptor.backend.short_label(),
    contract_text(contract, "shortLabel"),
  )
  assert_eq(descriptor.family.label(), contract_text(contract, "familyLabel"))
  assert_eq(descriptor.backend, @render.RendererBackendKind::TerminalAnsiNative)
  assert_eq(descriptor.family, @render.RendererFamily::Terminal)
  assert_eq(contract_text(contract, "backend"), "TerminalAnsiNative")
  assert_eq(contract_text(contract, "family"), "Terminal")
}

///|
test "contract module versions match the external manifests" {
  let contract = read_contract()
  let renderer_manifest = read_first([
    "moui_tui_renderer/moon.mod", "../moui_tui_renderer/moon.mod", "../../moui_tui_renderer/moon.mod",
    "../../../moui_tui_renderer/moon.mod",
  ])
  let host_manifest = read_first([
    "moui_tui_host/moon.mod", "../moui_tui_host/moon.mod", "../../moui_tui_host/moon.mod",
    "../../../moui_tui_host/moon.mod",
  ])
  assert_eq(
    manifest_version(renderer_manifest),
    contract_module_version(contract, "moui_tui_renderer"),
  )
  assert_eq(
    manifest_version(host_manifest),
    contract_module_version(contract, "moui_tui_host"),
  )
}
