import { execFileSync } from "node:child_process"
import { readFileSync, mkdtempSync, rmSync, existsSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import assert from "node:assert/strict"
import { items, registry } from "./catalog-api.mjs"
const dir = mkdtempSync(join(tmpdir(), "wml-"))
const run = (args, input) =>
  execFileSync(process.execPath, [resolve("wml.mjs"), ...args], {
    cwd: dir,
    input,
    encoding: "utf8",
    stdio: "pipe",
  })
try {
  for (const r of items)
    assert.deepEqual(
      JSON.parse(readFileSync("public/r/" + r.id + ".json")),
      registry(r),
    )
  assert.equal(JSON.parse(run(["search", "login form"]))[0].id, "demo-login")
  run(["add", "primary"])
  assert(existsSync(join(dir, "primary/index.html")))
  assert.throws(() => run(["add", "primary"]))
  assert.throws(() => run(["add", "../unknown"]))
  run(["compose", "disclosure", "pulse"])
  assert(existsSync(join(dir, "composition/animejs.js")))
  const requests = [
    ["initialize", {}],
    ["tools/list", {}],
    ["tools/call", { name: "get_example", arguments: { id: "primary" } }],
    [
      "tools/call",
      { name: "compose", arguments: { ids: ["primary", "secondary"] } },
    ],
    ["tools/call", { name: "search", arguments: { query: "login form" } }],
  ]
  const answers = run(
    ["mcp"],
    requests
      .map(([method, params], id) =>
        JSON.stringify({ jsonrpc: "2.0", method, params, id }),
      )
      .join("\n") + "\n",
  )
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line).result)
  assert.equal(answers[0].protocolVersion, "2025-06-18")
  assert.equal(answers[1].tools.length, 3)
  assert.match(answers[2].content[0].text, /Save changes/)
  assert.match(answers[3].content[0].text, /Edit profile/)
  assert.match(answers[4].content[0].text, /demo-login/)
  console.log(items.length, "registry entries, CLI and MCP checks passed")
} finally {
  rmSync(dir, { recursive: true, force: true })
}
