import { editedDocument, designCss } from "./design.js"
import { adaptiveCss, artwork } from "./preview-theme.js"

// A private inherited token bridges class-based themes without changing the
// host page's color-scheme. The nearest explicit marker wins. With no marker,
// the component inherits the site's native color-scheme, including light dark.
export function themeRules(selector, vue = false) {
  const marker = (mode) => {
    const rule = `:where(.${mode}, [data-theme=${mode}], [data-bs-theme=${mode}])`
    return (
      (vue ? ":global(" + rule + ")" : rule) +
      " { --wml-host-scheme: " +
      mode +
      "; }"
    )
  }
  return [
    marker("light"),
    marker("dark"),
    selector + " { color-scheme: var(--wml-host-scheme, inherit); }",
  ].join("\n")
}

// Non-solid artwork needs its own colors. No catalog class or JavaScript is
// required in the host, even for an in-place theme change.
const accents = {
  orbit:
    ".orbit i:not(:nth-child(2))::after{background:light-dark(#5936dc,#ad99ff)}.orbit::before{background:light-dark(#6744ee,#927aff)}",
  chart: "span:nth-child(6)::before{background:light-dark(#2538bf,#bcc7ff)}",
  grouped:
    "input:focus-visible+span{outline-color:light-dark(#14112d,#c9caff)}",
  tabs: "label:focus-within{outline-color:light-dark(#151527,#c9caff)}",
  rating: "label:focus-within{outline-color:light-dark(#163082,#c9caff)}",
  "outline-text":
    "main div{-webkit-text-stroke-color:light-dark(#162337,#dbe4ff)}",
  "lamp-color": ".product svg{background:#f8eee5;border-radius:8px}",
  "asset-list": "section{color:#19233b}",
  "ticket-cut": "main{color-scheme:only light;color:#35200d}",
  tape: "main div{color-scheme:only light;color:#312500}",
  offset: "main div{color-scheme:only light;color:#192034}",
  desaturate: "main div{color-scheme:only light;color:#291904}",
  spark:
    "svg path{stroke:light-dark(#17624e,#70dcbd)}svg circle{fill:light-dark(#17624e,#70dcbd)}",
  "ring-fill": "circle{stroke:light-dark(#4952b3,#a8b2ff)}",
  "preview-theme":
    'button[aria-pressed="false"] + section{background:white;color:#192034}',
  cassette: "main div{color:#171825}",
  peel: "main div{color:#171825}",
  donut: "main div{color:#192034}",
}

// These layouts start with light type on a dark section. Pair the original
// ink with a light page surface instead of darkening it a second time.
const darkSections = {
  mono: "#d2ff43",
  agency: "#d4ff37",
  "studio-footer": "white",
  "type-foundry": "#fadd99",
  observatory: "#ecf1ff",
  runner: "#dfff61",
  "service-menu": "#fff2ee",
  pass: "#f4ffce",
  venue: "#ffd5a1",
  rental: "#d6fc84",
  usage: "white",
  "portfolio-footer": "#f7dfb3",
  "legal-footer": "#eef6ff",
  "meetup-footer": "#caf4d3",
  "pod-footer": "#f8e9ff",
  "support-footer": "white",
}
export function canvasColors({ id, color }) {
  const ink = darkSections[id]
  if (ink) {
    let rules =
      "body{background-color:light-dark(#faf9f6," +
      color +
      ");color:light-dark(" +
      color +
      "," +
      ink +
      ")}"
    if (id === "service-menu")
      rules +=
        "section:last-child{background:light-dark(#482536,#fff2ee);color:light-dark(#fff2ee,#482536)}"
    if (id === "studio-footer") rules += "footer{color:inherit}"
    if (id === "support-footer")
      rules += "footer>p{color:light-dark(#12523c,#acf3cf)}"
    if (id === "venue") rules += "li p{color:light-dark(#172344,white)}"
    if (id === "rental")
      rules +=
        "select{background:light-dark(white,#212b1c)}input{accent-color:light-dark(#212b1c,#d6fc84)}"
    if (id === "mono")
      rules +=
        "header{color:inherit}p{color:light-dark(#191820,white)}details{background:light-dark(#faf9f6,#191820)}"
    if (id === "agency")
      rules +=
        "header{color:light-dark(#19191b,white)}h1{color:light-dark(#19191b,#d4ff37)}header::after{border-color:currentColor;background:repeating-radial-gradient(ellipse at bottom right, transparent 0 4vw,currentColor 4.1vw 4.2vw);opacity:.2}"
    return "@supports (color:light-dark(white,black)){" + rules + "}"
  }
  // Light-emitting artwork needs a dark backdrop in both palettes.
  if (
    ["#12152b", "#1c1729", "#162821", "#191623", "#161829", "#272334"].includes(
      color,
    )
  )
    return "body{background-color:light-dark(" + color + ",#0d0e18)}"
  return ""
}

function colors(css, recipe) {
  const { id } = recipe
  let result = adaptiveCss(css, true)
  const special = {
    "storage-report": ["#1e497c", "#54dabb"],
    mark: ["#ffce51", "#855000"],
    "sun-title": ["#fe9363", "#9c4220"],
  }[id]
  if (special) {
    const [day, night] = special
    result =
      result.replaceAll(day, "var(--wml-accent," + day + ")") +
      "\n@supports (color: light-dark(white,black)){main{--wml-accent:light-dark(" +
      day +
      "," +
      night +
      ")}}"
  }
  if (artwork[id]) result += "\n" + artwork[id] + "{color-scheme:only light}"
  if (accents[id]) result += "\n" + accents[id]
  if (/input|textarea/.test(css))
    result += "\n::placeholder{color:light-dark(#68697b,#afb3c5);opacity:1}"
  if (/aria-pressed|aria-current|:checked/.test(css)) {
    result +=
      '\n:is(button[aria-pressed="true"],button[aria-current]:not([aria-current="false"]),label:has(input[type=radio]:checked)){text-decoration:underline;text-underline-offset:2px}'
  }
  return result + "\n" + canvasColors(recipe)
}

function localMarkup(markup) {
  // A fragment can sit inside the site's main landmark and a surrounding
  // form. Only the recipe's own forms should get implicit submit buttons.
  return markup
    .replace(/<(\/?)main>/g, "<$1wml-content>")
    .replace(/<form\b[\s\S]*?<\/form>|<button\b(?![^>]*\btype=)/g, (tag) =>
      tag === "<button" ? '<button type="button"' : tag,
    )
}

export function placementNote(r, format) {
  return ([r.tech, "Tailwind", "React", "Vue"].includes(format) &&
    r.source.includes("<form")) ||
    format === "Livewire"
    ? "This example contains a form. Paste it outside any existing form."
    : ""
}

// Trusted recipe CSS has compact rules. Break them into editable declarations.
function readable(css, depth = 0) {
  return css
    .trim()
    .replace(/([^;\s{}])\s*}/g, "$1;\n}")
    .replace(/([;{}])(?=\S)/g, "$1\n")
    .split("\n")
    .map((line) => {
      const value = line.trim()
      if (value.startsWith("}")) depth--
      const indent = "  ".repeat(depth)
      if (value.endsWith("{")) depth++
      return (
        indent +
        value.replace(/(\S)\{$/, "$1 {").replace(/^([\w-]+):(?=\S.*;$)/, "$1: ")
      )
    })
    .join("\n")
}

// Distinct variants can sit side by side. Keep the original selectors for
// unedited recipes and derive a repeatable suffix for customized copies.
function variantSuffix(text) {
  let n = 0
  for (let i = 0; i < text.length; i++)
    n = (Math.imul(n, 31) + text.charCodeAt(i)) | 0
  return "--" + (n >>> 0).toString(36)
}
function component(r, css, customized) {
  const name = "wml-" + r.id + (customized ? variantSuffix(r.source + css) : "")
  const body = r.source.split("<body>")[1].split("</body>")[0]
  const [markup, script] = body.split('<script type="module">')
  // Keep the demo reset and page-level selectors inside this example.
  css = css.replace(/\bbody\b/g, ":scope").replace("min-height:100vh;", "")
  if (markup.includes("<main>"))
    css =
      "wml-content{display:block}\n" + css.replace(/\bmain\b/g, "wml-content")
  for (const [, key] of css.matchAll(/@keyframes\s+([\w-]+)/g)) {
    css = css.replace(
      /(@keyframes\s+|animation(?:-name)?:\s*)([\w-]+)/g,
      (all, prefix, value) => (value === key ? prefix + name + "-" + key : all),
    )
  }
  let result =
    "<style>\n" +
    themeRules("." + name) +
    "\n@scope (." +
    name +
    ") {\n" +
    readable(css, 1) +
    '\n}\n</style>\n<div class="' +
    name +
    '">' +
    localMarkup(markup) +
    "</div>"
  if (script) {
    const imports = script.match(/^import .*$/gm) || []
    let code = script
      .replace(/^import .*$/gm, "")
      .replace("</script>", "")
      .trim()
      .replace(
        /\bdocument\s*\.\s*(querySelector(?:All)?|onkeydown|addEventListener)\b/g,
        "root.$1",
      )
      .replace(/(root\.querySelector(?:All)?\(")main\b/g, "$1wml-content")
      .replace(
        'const b = document.createElement("button")',
        'const b = document.createElement("button")\n      b.type = "button"',
      )
    if (r.id === "validation")
      code = code.replace(
        'note.id="note-"+i',
        'let id = "wml-validation-note-" + i\n while (root.getRootNode().getElementById(id)) id += "-"\n note.id = id',
      )
    // The advertised Alt+J shortcut must work before the control has focus.
    if (r.id === "key-action")
      code = code.replace(
        'root.addEventListener("keydown", (e) => {',
        'document.addEventListener("keydown", (e) => {\n  if (!root.isConnected || e.defaultPrevented || e.repeat) return',
      )
    result +=
      '\n<script type="module">\n' +
      imports.join("\n") +
      "\n" +
      'for (const root of document.querySelectorAll(".' +
      name +
      ':not([data-wml-ready])")) {\n  root.dataset.wmlReady = ""\n' +
      code
        .split("\n")
        .map((line) => "  " + line)
        .join("\n") +
      "\n}\n</script>"
  }
  // Keep labels, SVG fills, links and popovers connected when different
  // examples share a page. Also isolate native radio and disclosure groups.
  for (const [, id] of markup.matchAll(/\bid="([\w-]+)"/g)) {
    const local = name + "-" + id
    result = result.replaceAll("#" + id, "#" + local)
    for (const attr of [
      "id",
      "for",
      "aria-controls",
      "aria-labelledby",
      "aria-describedby",
      "popovertarget",
    ]) {
      result = result.replaceAll(
        attr + '="' + id + '"',
        attr + '="' + local + '"',
      )
    }
  }
  if (/type="radio"|<details/.test(markup)) {
    result = result
      .replaceAll('name="', 'name="' + name + "-")
      .replaceAll("[name=", "[name=" + name + "-")
  }
  const note = placementNote(r, r.tech)
  return note ? "<!-- " + note + " -->\n" + result : result
}

export function sourceFor(r, format, variants, t = {}) {
  if (r.formats.includes(format)) return adapter(format, variants[format])
  const custom = designCss(t, r)
  const original = r.source
  r = { ...r, source: editedDocument(original, t) }
  const css =
    colors(r.source.split("<style>")[1].split("</style>")[0], r) +
    (custom ? "\n" + custom : "")
  if (format === r.tech)
    return component(r, css, custom || original !== r.source)
  const pageStyle =
    "<style>\n" + themeRules("html, body") + "\n" + readable(css) + "\n</style>"
  const meta = '<meta name="color-scheme" content="light dark">'
  if (format === "TypeScript") {
    if (original !== r.source)
      return (
        "const html: string = " +
        JSON.stringify(
          r.source.replace(
            /<style>[\s\S]*?<\/style>/,
            () => meta + "\n" + pageStyle,
          ),
        ).replaceAll("<", "\\u003c")
      )
    const lib = r.category === "Motion" ? "motion" : "elements"
    return (
      'import { documentFor } from "@webmotionlab/' +
      lib +
      '"\n\n' +
      "const theme = " +
      JSON.stringify(meta + "\n" + pageStyle) +
      "\n" +
      'const html: string = documentFor("' +
      r.id +
      '").replace(/<style>[\\s\\S]*?<\\/style>/, () => theme)'
    )
  }
  return r.source.replace(
    /<style>[\s\S]*?<\/style>/,
    () => meta + "\n" + pageStyle,
  )
}

function adapter(format, source) {
  const css =
    themeRules("[data-wml-control]") +
    `
[data-wml-control] {
  color: light-dark(#202134,#f5f5ff);
  background: light-dark(white,#252633);
  border: 1px solid light-dark(#737b91,#989bad);
  border-radius: 8px;
  padding: .65em .9em;
}
[data-wml-control] :is(button,select) {
  color: inherit;
  background: light-dark(#f4f4fa,#33354a);
  border: 1px solid light-dark(#737b91,#989bad);
  border-radius: 6px;
  padding: .45em;
}
[data-wml-control][aria-pressed=true] { box-shadow: inset 0 0 0 2px currentColor; }`
  if (format === "Blade")
    return (
      "<style>\n" +
      css +
      "\n</style>\n" +
      source.replace("<details ", "<details data-wml-control ")
    )
  if (format === "Livewire")
    return (
      "@assets\n<style>\n" +
      css +
      "\n</style>\n@endassets\n" +
      source.replace("<form ", "<form data-wml-control ")
    )
  const theme = "\nconst theme = `" + css + "`\n"
  if (format === "React")
    return source
      .replace("const query =", theme + "\nconst query =")
      .replaceAll(
        "return (\n    <",
        "return (<>\n    <style>{theme}</style>\n    <",
      )
      .replaceAll("\n  )\n}", "\n  </>)\n}")
      .replace("<details ", '<details data-wml-control="" ')
      .replace("<motion.button", '<motion.button data-wml-control=""')
  // Keep the Vue root intact for fallthrough attributes, directives and refs.
  return source
    .replace("export const Disclosure", theme + "\nexport const Disclosure")
    .replace(
      "onToggle: (event",
      '"data-wml-control": "",\n          onToggle: (event',
    )
    .replace("slots.default?.()]", 'slots.default?.(), h("style", theme)]')
    .replace(
      'type: "button",',
      '"data-wml-control": "",\n          type: "button",',
    )
    .replace(
      '" " + props.label,',
      '" " + props.label,\n            h("style", theme),',
    )
}
