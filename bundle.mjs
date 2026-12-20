import { build } from "esbuild"
import { mkdir } from "node:fs/promises"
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
