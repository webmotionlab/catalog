import { readFileSync } from "node:fs"
import { indexLibrary } from "./sections.js"
import { sourceFor } from "./copy-source.js"
import { search } from "./find.js"
const { records, variants } = JSON.parse(
  readFileSync(new URL("./library.json", import.meta.url)),
)
export const items = indexLibrary(records)
const index = new Map(items.map((r) => [r.id, r]))
export function get(id) {
  const r = index.get(id)
  if (!r) throw Error("Unknown example: " + id)
  return r
}
export function info(r) {
  const { id, title, category, group, description, tech, timing, engine } = r
  return {
    id,
    title,
    category,
    topic: r.topic.title,
    group,
    description,
    tech,
    timing,
    dependencies: engine ? [engine] : [],
    license: "MIT",
    url: "https://ui.dots.to/#" + r.topic.id + "/" + id,
    registry: "/r/" + id + ".json",
  }
}
export function lookup(query) {
  return search(items, query).slice(0, 12).map(info)
}
export function snippet(r) {
  return sourceFor(r, r.tech, variants, {})
}
export function compose(ids) {
  if (
    !Array.isArray(ids) ||
    ids.length < 1 ||
    ids.length > 12 ||
    new Set(ids).size !== ids.length
  )
    throw Error("Choose 1–12 distinct example IDs")
  const list = ids.map(get)
  const imports = Object.fromEntries(
    list
      .filter((r) => r.engine)
      .map((r) => [r.engine, "./" + r.engine + ".js"]),
  )
  const map = Object.keys(imports).length
    ? '<script type="importmap">' + JSON.stringify({ imports }) + "</script>"
    : ""
  return (
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><title>WebMotionLab examples</title>' +
    map +
    "<body>" +
    list
      .map(
        (r) =>
          '<section aria-label="' +
          r.title.replaceAll("&", "&amp;").replaceAll('"', "&quot;") +
          '">' +
          snippet(r) +
          "</section>",
      )
      .join("\n") +
    "</body></html>"
  )
}
export function registry(r) {
  const file = "webmotionlab/" + r.id + ".html"
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    type: "registry:file",
    name: r.id,
    title: r.title,
    description: r.description,
    dependencies: info(r).dependencies,
    files: [
      { type: "registry:file", path: file, target: file, content: snippet(r) },
    ],
  }
}
