import { sourceFor } from "./copy-source.js"

export function copyHint(format, t) {
  if (["Blade", "Livewire"].includes(format) || format.endsWith(" binding"))
    return "Original binding with its own API and styles. Customizations apply to the standalone formats."
  const kind =
    {
      React: "React 19 · save as Example.jsx.",
      Vue: "Vue 3 · save as Example.vue.",
      Tailwind:
        "Tailwind CSS v4 utilities plus scoped CSS. Include this HTML in your build's source scan.",
    }[format] || ""
  return (
    kind +
    " " +
    (t.scheme
      ? "Fixed " + t.scheme + " theme."
      : "Follows your site's color-scheme, .dark / .light or data-theme.")
  )
}

// Keep state, media, artwork and theme rules intact. Move unconditional layout
// declarations on stable nodes to static utilities the Tailwind scanner sees.
const utilities = {
  display: [
    "flex",
    "grid",
    "block",
    "inline-flex",
    "inline-block",
    "inline-grid",
  ],
  position: ["absolute", "relative", "fixed", "sticky"],
  "flex-direction": { column: "flex-col", row: "flex-row" },
  "align-items": {
    center: "items-center",
    "flex-start": "items-start",
    "flex-end": "items-end",
  },
  "justify-content": {
    center: "justify-center",
    "space-between": "justify-between",
  },
  "place-items": { center: "place-items-center" },
  "flex-wrap": { wrap: "flex-wrap" },
  overflow: { hidden: "overflow-hidden", auto: "overflow-auto" },
  "text-align": {
    center: "text-center",
    left: "text-left",
    right: "text-right",
  },
}
const sizes = {
  width: "w",
  height: "h",
  gap: "gap",
  padding: "p",
  margin: "m",
  "min-height": "min-h",
  "max-width": "max-w",
  "border-radius": "rounded",
}
function utility(prop, value) {
  const values = utilities[prop]
  if (Array.isArray(values)) return values.includes(value) ? value : null
  if (values) return values[value]
  if (!Object.hasOwn(sizes, prop)) return
  const prefix = sizes[prop]
  if (value === "100%" && ["w", "h"].includes(prefix)) return prefix + "-full"
  if (/^(?:\d+(?:\.\d+)?(?:px|rem|em|%)?|0)(?: (?:\d+px|0))*$/.test(value))
    return prefix + "-[" + value.replaceAll(" ", "_") + "]"
}
function tailwind(source, css, root) {
  const dynamic = /\.append\(|\.innerHTML|createElement/.test(source)
  // A class cannot preserve declaration order when two rules style the
  // same property. Leave the entire conflict (including shorthands) in CSS.
  const counts = new Map()
  const family = (prop) =>
    prop
      .replace(/^(padding|margin|overflow)-.+/, "$1")
      .replace(/^border-.+-radius$/, "border-radius")
  const targets = (selector) =>
    selector === ":scope" ? [root] : [...root.querySelectorAll(selector)]
  for (const [, selector, body] of css.matchAll(
    /^  ([^@{}\s][^{}]*) \{\n([^{}]+)^  \}/gm,
  )) {
    if (selector.includes("::")) continue
    for (const node of targets(selector)) {
      if (!counts.has(node)) counts.set(node, new Map())
      const props = counts.get(node)
      for (const [, name] of body.matchAll(/^    ([\w-]+):/gm)) {
        const key = family(name)
        props.set(key, (props.get(key) || 0) + 1)
      }
    }
  }
  const moved = css.replace(
    /^  ([^@{}\s][^{}]*) \{\n([^{}]+)^  \}/gm,
    (block, selector, body) => {
      if (!/^([.#]?[\w-]+|:scope)$/.test(selector)) return block
      if (dynamic && selector !== ":scope") return block
      const nodes = targets(selector)
      if (!nodes.length) return block
      const rest = body.replace(
        /^    ([\w-]+): (.*);\n/gm,
        (line, prop, value) => {
          const name = utility(prop, value)
          if (
            !name ||
            nodes.some((node) => counts.get(node)?.get(family(prop)) !== 1)
          )
            return line
          for (const node of nodes) node.classList.add(name)
          return ""
        },
      )
      return rest.trim() ? "  " + selector + " {\n" + rest + "  }" : ""
    },
  )
  return source
    .replace(css, () => moved)
    .replace(
      /<div class="wml-[^"]+">[\s\S]*<\/div>(?=\n<script|$)/,
      () => root.outerHTML,
    )
}

const names = {
  class: "className",
  for: "htmlFor",
  maxlength: "maxLength",
  minlength: "minLength",
  autocomplete: "autoComplete",
  inputmode: "inputMode",
  tabindex: "tabIndex",
  datetime: "dateTime",
  colspan: "colSpan",
  readonly: "readOnly",
  popovertarget: "popoverTarget",
  checked: "defaultChecked",
}
const camel = (name) => name.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
const quote = (value) => JSON.stringify(value).replaceAll("<", "\\u003c")
function jsx(node, top = false) {
  if (node.nodeType === 3) {
    const text = node.data
    if (!text.trim() && text.includes("\n")) return "\n"
    return /[<>&{}]|\n/.test(text) ? "{" + quote(text) + "}" : text
  }
  if (node.nodeType !== 1) return ""
  const tag = node.localName
  let attrs = top ? " ref={host}" : ""
  for (const { name, value } of node.attributes) {
    if (name === "selected") continue
    if (name === "style") {
      const style = {}
      for (const prop of node.style)
        style[prop.startsWith("--") ? prop : camel(prop)] =
          node.style.getPropertyValue(prop)
      attrs += " style={" + quote(style) + "}"
      continue
    }
    const key =
      name === "value" && tag === "input"
        ? "defaultValue"
        : names[name] || (/^(aria-|data-)/.test(name) ? name : camel(name))
    attrs +=
      " " +
      key +
      (/^(disabled|checked|readonly|required|open|multiple|hidden)$/.test(name)
        ? ""
        : "={" + quote(value) + "}")
  }
  if (tag === "select" && node.querySelector("option[selected]"))
    attrs +=
      " defaultValue={" +
      quote(node.querySelector("option[selected]").value) +
      "}"
  if (tag === "textarea" && node.textContent)
    attrs += " defaultValue={" + quote(node.textContent) + "}"
  const children =
    tag === "textarea"
      ? ""
      : Array.from(node.childNodes, (x) => jsx(x)).join("")
  return (
    "<" + tag + attrs + (children ? ">" + children + "</" + tag + ">" : " />")
  )
}

function behavior(script, id) {
  const imports = script.match(/^import .*$/gm)?.join("\n") || ""
  let body =
    script
      .split('root.dataset.wmlReady = ""\n')[1]
      ?.trim()
      .slice(0, -1)
      .trim() || ""
  if (id === "busy")
    body = body.replace(
      /window\.addEventListener.*$/,
      "return () => clearTimeout(timer)",
    )
  if (id === "key-action")
    body =
      "const controller = new AbortController()\n" +
      body.replace(
        /\}\)$/,
        "}, { signal: controller.signal })\nreturn () => controller.abort()",
      )
  if (body.includes("pagehide"))
    body = body.replace(
      /window\.addEventListener.*pagehide.*$/,
      'return () => {\n    preference.removeEventListener("change", stop)\n    preference.onchange = null\n    stop()\n  }',
    )
  return { imports, body }
}
function component(root, css, script, id, react) {
  const { imports, body } = behavior(script, id)
  const toggle = ["follow", "lock-field", "press"].includes(id)
  const counter = id === "count"
  const hook = body && !toggle && !counter
  let markup = react
    ? jsx(root, !!hook)
    : root.outerHTML.replaceAll("{", "&#123;")
  if (toggle) {
    markup = markup
      .replace(
        react ? 'aria-pressed={"false"}' : 'aria-pressed="false"',
        react
          ? "aria-pressed={pressed} onClick={() => setPressed(v => !v)}"
          : ':aria-pressed="pressed" @click="pressed = !pressed"',
      )
      .replace(
        /(?<=<output>)Not following(?=<\/output>)/,
        react
          ? '{pressed ? "Following" : "Not following"}'
          : "{{ pressed ? 'Following' : 'Not following' }}",
      )
      .replace(
        "<input ",
        react ? "<input readOnly={pressed} " : '<input :readonly="pressed" ',
      )
  }
  if (counter) {
    css = css.replaceAll("lab-count", ".caption-field")
    markup = markup
      .replace(
        "<lab-count>",
        react
          ? '<div className="caption-field">'
          : '<div class="caption-field">',
      )
      .replace("</lab-count>", "</div>")
      .replace(
        "<input ",
        react
          ? "<input value={caption} onChange={event => setCaption(event.target.value)} "
          : '<input v-model="caption" ',
      )
      .replace(
        /(?<=<output>)60 maximum(?=<\/output>)/,
        react
          ? "{60 - caption.length} remaining"
          : "{{ 60 - caption.length }} remaining",
      )
  }
  if (react) {
    let before = "",
      setup = ""
    if (hook) {
      before = 'import { useEffect, useRef } from "react"\n' + imports
      setup =
        "  const host = useRef(null)\n  useEffect(() => {\n    const root = host.current\n    " +
        body.replaceAll("\n", "\n    ") +
        "\n  }, [])\n"
    } else if (counter || toggle) {
      before = 'import { useState } from "react"'
      setup = counter
        ? '  const [caption, setCaption] = useState("")\n'
        : "  const [pressed, setPressed] = useState(false)\n"
    }
    return (
      before +
      "\n\nexport default function Example() {\n" +
      setup +
      "  return <>\n    <style>{" +
      quote(css) +
      "}</style>\n    " +
      markup +
      "\n  </>\n}\n"
    )
  }
  let setup = ""
  if (hook) {
    markup = markup.replace("<div ", '<div ref="host" ')
    setup =
      'import { ref, onMounted, onBeforeUnmount } from "vue"\n' +
      imports +
      "\nconst host = ref(null)\nlet dispose\nfunction mount(root) {\n  " +
      body +
      "\n}\nonMounted(() => { dispose = mount(host.value) })\nonBeforeUnmount(() => dispose?.())"
  } else if (toggle || counter)
    setup =
      'import { ref } from "vue"\n' +
      (toggle ? "const pressed = ref(false)" : 'const caption = ref("")')
  if (markup.includes("<wml-content>"))
    markup = markup
      .replaceAll("<wml-content>", "<component :is=\"'wml-content'\">")
      .replaceAll("</wml-content>", "</component>")
  return (
    (setup ? "<script setup>\n" + setup + "\n</script>\n\n" : "") +
    "<template>\n" +
    markup +
    "\n</template>\n\n<style>" +
    css +
    "</style>\n"
  )
}

export function exportSource(r, format, variants, t = {}) {
  if (!["Tailwind", "React", "Vue"].includes(format))
    return sourceFor(r, format.replace(" binding", ""), variants, t)
  const source = sourceFor(r, r.tech, variants, t)
  const template = document.createElement("template")
  template.innerHTML = source
  const root = template.content.querySelector("div")
  const css = template.content.querySelector("style").textContent
  if (format === "Tailwind") return tailwind(source, css, root)
  return component(
    root,
    css,
    template.content.querySelector("script")?.textContent || "",
    r.id,
    format === "React",
  )
}
