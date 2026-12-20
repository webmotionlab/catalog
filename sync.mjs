import { writeFile, readFile } from "node:fs/promises"
import {
  recipes as elements,
  documentFor as element,
} from "../elements/index.js"
import { recipes as motion, documentFor as animate } from "../motion/index.js"
const read = (path) => readFile("../" + path, "utf8")
const variants = {
  React: await read("bindings/react/index.tsx"),
  Vue: await read("bindings/vue/index.ts"),
  Blade: await read("laravel/views/components/disclosure.blade.php"),
  Livewire: await read("laravel/views/preferences.blade.php"),
}
const records = [...elements, ...motion].map((r) => {
  const doc = r.category === "Motion" ? animate : element
  const { html, css, js, ...meta } = r
  const formats =
    r.id === "save"
      ? ["React", "Vue"]
      : r.id === "disclosure"
        ? ["React", "Vue", "Blade"]
        : r.id === "settings"
          ? ["Livewire"]
          : []
  return {
    ...meta,
    source: doc(r.id),
    still: doc(r.id, { still: true }),
    tech: js ? "JavaScript" : "HTML/CSS",
    formats,
  }
})
await writeFile(
  "library.json",
  JSON.stringify({ records, variants }, null, 2) + "\n",
)
