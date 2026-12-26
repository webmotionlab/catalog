import { mkdir, writeFile } from "node:fs/promises"
import { items, info, registry } from "./catalog-api.mjs"
await mkdir("public/r", { recursive: true })
const metadata = items.map(info)
for (const r of items)
  await writeFile("public/r/" + r.id + ".json", JSON.stringify(registry(r)))
await writeFile("public/webmotionlab.json", JSON.stringify(metadata))
await writeFile(
  "public/llms.txt",
  "# WebMotionLab\n\n> MIT frontend examples. Respect theme and reduced motion. Check dependencies before use.\n\n## Index\n\n- [Metadata](https://ui.dots.to/webmotionlab.json)\n\n## Examples\n\n" +
    metadata
      .map(
        (r) =>
          "- [" +
          r.title +
          "](https://ui.dots.to" +
          r.registry +
          "): " +
          r.description,
      )
      .join("\n") +
    "\n",
)
