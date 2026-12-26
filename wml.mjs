#!/usr/bin/env node
import { mkdirSync, writeFileSync, copyFileSync, constants } from "node:fs"
import { join } from "node:path"
import { createInterface } from "node:readline"
import {
  lookup,
  get,
  compose,
  info,
  snippet,
  registry,
} from "./catalog-api.mjs"
const [op, ...args] = process.argv.slice(2)
function install(ids, group) {
  const rows = ids.map(get)
  const html = compose(ids)
  const name = group ? "composition" : rows[0].id
  const dir = join(process.cwd(), name)
  mkdirSync(dir)
  for (const engine of new Set(rows.map((r) => r.engine).filter(Boolean)))
    copyFileSync(
      new URL("./public/engines/" + engine + ".js", import.meta.url),
      join(dir, engine + ".js"),
      constants.COPYFILE_EXCL,
    )
  copyFileSync(
    new URL("./LICENSE", import.meta.url),
    join(dir, "LICENSE"),
    constants.COPYFILE_EXCL,
  )
  writeFileSync(join(dir, "index.html"), html, { flag: "wx" })
  console.log(dir)
}
const tools = [
  ["search", "Find examples by intent or keywords", "query", "string", lookup],
  [
    "get_example",
    "Get example metadata and copy-ready HTML",
    "id",
    "string",
    (id) => {
      const r = get(id)
      return { ...info(r), source: snippet(r) }
    },
  ],
  [
    "compose",
    "Compose distinct examples as one page. Serve listed engine modules beside the page.",
    "ids",
    "array",
    (ids) => ({
      html: compose(ids),
      engines: [...new Set(ids.map((id) => get(id).engine).filter(Boolean))],
    }),
  ],
]
function rpc(message) {
  const { id, method, params } = message
  if (method === "initialize")
    return {
      protocolVersion: "2025-06-18",
      capabilities: { tools: {} },
      serverInfo: { name: "webmotionlab", version: "0.1.0" },
    }
  if (method === "ping") return {}
  if (method === "tools/list")
    return {
      tools: tools.map(([name, description, key, type]) => ({
        name,
        description,
        inputSchema: {
          type: "object",
          properties: {
            [key]:
              type === "array"
                ? { type, items: { type: "string" }, maxItems: 12, minItems: 1 }
                : { type },
          },
          required: [key],
          additionalProperties: false,
        },
      })),
    }
  if (method === "tools/call") {
    const tool = tools.find((t) => t[0] === params?.name)
    if (!tool) throw { code: -32602, message: "Unknown tool" }
    const [, , key, type, run] = tool
    const value = params.arguments?.[key]
    if (
      type === "string"
        ? typeof value !== "string"
        : !Array.isArray(value) || !value.every((v) => typeof v === "string")
    )
      throw { code: -32602, message: "Invalid arguments" }
    try {
      return { content: [{ type: "text", text: JSON.stringify(run(value)) }] }
    } catch (e) {
      return { isError: true, content: [{ type: "text", text: e.message }] }
    }
  }
  throw { code: -32601, message: "Method not found" }
}
async function serve() {
  for await (const line of createInterface({ input: process.stdin })) {
    let m
    try {
      m = JSON.parse(line)
      if (m?.jsonrpc !== "2.0" || typeof m.method !== "string")
        throw { code: -32600, message: "Invalid request" }
      if (m.id === undefined) continue
      console.log(JSON.stringify({ jsonrpc: "2.0", id: m.id, result: rpc(m) }))
    } catch (e) {
      console.log(
        JSON.stringify({
          jsonrpc: "2.0",
          id: m?.id ?? null,
          error: { code: e.code ?? -32700, message: e.message },
        }),
      )
    }
  }
}
try {
  if (op === "mcp") await serve()
  else if (op === "search")
    console.log(JSON.stringify(lookup(args.join(" ")), null, 2))
  else if (op === "get")
    console.log(JSON.stringify(registry(get(args[0])), null, 2))
  else if (op === "add" && args.length === 1) install(args, false)
  else if (op === "compose") install(args, true)
  else
    throw Error(
      "Usage: node wml.mjs search <words> | get <id> | add <id> | compose <ids...> | mcp",
    )
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}
