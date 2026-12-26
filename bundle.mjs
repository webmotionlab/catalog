import { build } from "esbuild"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { indexLibrary, sections } from "./sections.js"

// Keep the directory small. Source and still documents travel with their
// collection, and the still version usually differs by one media condition.
const { records, variants } = JSON.parse(await readFile("library.json"))
const indexed = indexLibrary(records)
await mkdir("generated/topics", { recursive: true })
const manifest = indexed.map(
  ({
    id,
    title,
    color,
    description,
    intent,
    timing,
    engine,
    formats,
    tech,
    category,
    project,
  }) => [
    id,
    title,
    color,
    description,
    intent,
    timing,
    engine,
    formats,
    tech,
    category,
    project,
  ],
)
await writeFile(
  "generated/manifest.js",
  "export const rows=" +
    JSON.stringify(manifest) +
    "\nexport const variants=" +
    JSON.stringify(variants) +
    "\n",
)
for (const topic of sections.flatMap((s) => s.topics)) {
  const entries = indexed
    .filter((r) => r.topic === topic)
    .map(({ id, source, still }) =>
      source.replace("(prefers-reduced-motion: reduce)", "all") === still
        ? [id, source]
        : [id, source, still],
    )
  await writeFile(
    "generated/topics/" + topic.id + ".js",
    "export default " + JSON.stringify(entries) + "\n",
  )
}
await mkdir("public/engines", { recursive: true })
for (const [engine, name] of [
  ["gsap", "gsap"],
  ["animejs", "animate"],
  ["motion", "animate"],
]) {
  await build({
    stdin: {
      contents: "export { " + name + ' } from "' + engine + '"',
      resolveDir: process.cwd(),
    },
    bundle: true,
    minify: true,
    format: "esm",
    outfile: "public/engines/" + engine + ".js",
  })
}
await import("./registry.mjs")
await import("./templates.mjs")
