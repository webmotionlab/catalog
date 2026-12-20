// The only persisted values are bounded tokens. Text belongs to one example.
const storageKey = "webmotionlab.design.v1"
const fonts = {
  System: "system-ui",
  Editorial: "Georgia, serif",
  Mono: "ui-monospace, monospace",
  Humanist: "Trebuchet MS, sans-serif",
}
const scales = { Compact: "12px", Regular: "15px", Large: "18px" }
const spaces = { Tight: 6, Comfortable: 12, Airy: 20 }
const shadows = {
  None: "none",
  Soft: "0 6px 20px #11142e1a",
  Lifted: "0 14px 32px #11142e33",
  Offset: "4px 4px 0 #7278a2",
}
const options = {
  font: Object.keys(fonts),
  size: Object.keys(scales),
  spacing: Object.keys(spaces),
  shadow: Object.keys(shadows),
  radius: ["0", "4", "8", "12", "18", "24", "40"],
  duration: ["150", "300", "500", "800", "1200", "2000"],
  easing: ["linear", "ease-out", "ease-in-out", "ease-in"],
  scheme: ["light", "dark"],
}
const colors = ["primary", "secondary"]
const drafts = new Map()
function tokens(value) {
  const result = {}
  for (const key of colors)
    if (/^#[a-f0-9]{6}$/i.test(value?.[key]) && typeof value[key] === "string")
      result[key] = value[key]
  for (const [key, allowed] of Object.entries(options))
    if (allowed.includes(value?.[key])) result[key] = value[key]
  return result
}
let defaults = {}
if (typeof window !== "undefined")
  try {
    defaults = tokens(JSON.parse(localStorage.getItem(storageKey)))
  } catch {}
export function settings(id) {
  return { ...defaults, ...drafts.get(id) }
}
export function defaultStyle() {
  return { ...defaults }
}
function luminance(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function foreground(hex) {
  return luminance(hex) > 0.179 ? "black" : "white"
}
// Playground uses one ink for text on tinted surfaces and fills under white text.
export function libraryInk() {
  return accent(defaults.primary)
}
function accent(ink, night = false) {
  while (ink && (night ? luminance(ink) < 0.45 : luminance(ink) > 0.125)) {
    ink =
      "#" +
      ink
        .slice(1)
        .match(/../g)
        .map((c) =>
          (night
            ? Math.ceil(parseInt(c, 16) * 0.9 + 25.5)
            : Math.floor(parseInt(c, 16) * 0.9)
          )
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
  }
  return ink
}
export function designCss(t, recipe) {
  const canvas = recipe?.color
  const buttonFace = recipe?.id === "press" ? " > span" : ""
  const root = "body"
  const tintCanvas = !canvas || foreground(canvas) === "black"
  const rules = []
  const rule = (selector, ...values) => {
    const declarations = values.filter(Boolean)
    if (declarations.length)
      rules.push(
        selector + "{" + declarations.join("!important;") + "!important;}",
      )
  }
  const p = t.primary,
    s = t.secondary
  const surface =
    root +
    " :is(button,input:not([type=checkbox],[type=radio],[type=range]),textarea,select,article,dialog,summary)"
  rule(
    root,
    t.scheme && "color-scheme:" + t.scheme,
    p && "--wml-primary:" + p,
    s && "--wml-secondary:" + s,
    s &&
      tintCanvas &&
      "background-color:light-dark(color-mix(in srgb," +
        s +
        " 10%,white),color-mix(in srgb," +
        s +
        " 14%,#10111a))",
    t.spacing && "gap:" + spaces[t.spacing] + "px",
    t.spacing && "padding:" + spaces[t.spacing] + "px",
  )
  rule(
    root +
      " :is(button,[role=button]):not(:disabled,[aria-disabled=true])" +
      buttonFace,
    p && "background-color:" + p,
    p && "color:" + foreground(p),
    p && "border-color:" + p,
  )
  rule(
    root +
      " :is(button[aria-pressed=true],button[aria-current]:not([aria-current=false]),button:active):not(:disabled,[aria-disabled=true])" +
      buttonFace,
    s && "background-color:" + s,
    s && "color:" + foreground(s),
  )
  if (p || s) {
    rule(
      root +
        " :is(button[aria-pressed=true],button[aria-current]:not([aria-current=false]))",
      "text-decoration:underline",
      "text-underline-offset:0.18em",
      "box-shadow:inset 0 0 0 2px currentColor",
    )
  }
  rule(root + " :is(input,progress,meter)", p && "accent-color:" + p)
  if (p) {
    rule(root + " summary::marker", "color:" + p)
    rule(
      root + " :is(input:not([aria-invalid]),select,textarea):focus-visible",
      "outline:3px solid light-dark(#183ca1,#c9caff)",
      "box-shadow:0 0 0 4px light-dark(white,#11152d)",
    )
    if (["grouped", "tabs", "rating"].includes(recipe?.id))
      rule(
        recipe.id === "grouped"
          ? "body input:checked + span"
          : "body label:has(input:checked)",
        "background-color:" + p,
        "color:" + foreground(p),
        "text-decoration:underline",
      )
  }
  // Nested surfaces own their ink. Keep text paired with the surface it
  // actually sits on, including small chips inside recolored buttons.
  if (p || s)
    rule(
      root + " button kbd",
      "background:light-dark(#e8eaf2,#303249)",
      "color:light-dark(#242442,#ffffff)",
    )
  rule(
    root +
      " :is(input,select,textarea,article,details,section):not([aria-invalid])",
    s && "border-color:" + s,
  )
  if (p) {
    if (recipe?.project) {
      // The same ink is used for labels, plots and links on tinted surfaces.
      rule(
        root + " article",
        "--tone-day:" + accent(p),
        "--tone-night:" + accent(p, true),
      )
    }
    rule(root + " article", "border-inline-start-color:" + p)
    rule(
      root +
        " :is(input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=color]),textarea,select):not([aria-invalid],:disabled)",
      "border-inline-start:3px solid " + p,
    )
  }
  rule(
    buttonFace ? root + " button" + buttonFace : surface,
    t.radius && "border-radius:" + t.radius + "px",
    t.shadow && "box-shadow:" + shadows[t.shadow],
    t.spacing && "padding:" + spaces[t.spacing] + "px",
  )
  rule(root + ", " + root + " *", t.font && "font-family:" + fonts[t.font])
  rule(
    root +
      ", " +
      root +
      " :is(button,input,textarea,select,p,label,section,article,summary,main,div,h1,h2,h3,strong,legend,caption,blockquote)",
    t.size && "font-size:" + scales[t.size],
  )
  // Custom labels may be unbroken strings up to 80 characters long.
  if (t.label) {
    rule(root, "overflow-wrap:anywhere")
    if (recipe?.id === "fog-dots")
      rule(root + " main", "height:auto", "min-height:210px")
  }
  if (recipe?.id === "password" && (t.spacing || t.font || t.size)) {
    rule(
      root + " section",
      "display:grid",
      "grid-template-columns:minmax(0,1fr) auto",
      "gap:6px",
      "align-items:end",
    )
    rule(root + " button", "position:static")
    rule(root + " input", "padding-inline-end:12px")
  }
  const transition = { save: "button", tabs: "label" }[recipe?.id]
  if (
    recipe?.id !== "busy" &&
    (t.duration || t.easing) &&
    (transition || recipe?.source.includes("@keyframes"))
  ) {
    const target = transition
      ? root + " " + transition
      : root + " *, " + root + " *::before, " + root + " *::after"
    const property = transition ? "transition" : "animation"
    rules.push("@media (prefers-reduced-motion:no-preference){")
    rule(
      target,
      t.duration && property + "-duration:" + t.duration + "ms",
      // A selected duration describes one playback, including for looping presets.
      t.duration && !transition && "animation-iteration-count:1",
      t.easing && property + "-timing-function:" + t.easing,
    )
    if (recipe.id === "wave" && t.duration)
      rule(
        root + " .wave i",
        "animation-delay:calc(var(--d) * " + Number(t.duration) / 700 + ")",
      )
    rules.push("}")
  }
  return rules.join("\n")
}
const anchors =
  /<(h1|h2|summary|button|legend|caption|figcaption|label|strong|p|blockquote|h3|span|div)\b[^>]*>([^<>]*[\p{L}][^<>]*)/gu
function subject(doc) {
  const html = doc.split("<body>")[1].split("<script")[0]
  const matches = [...html.matchAll(anchors)].filter(
    (m) => !/aria-hidden="true"|aria-label=/.test(m[0]),
  )
  const afterIcon =
    /<button\b[^>]*>(?:<svg[^>]*>[\s\S]*?<\/svg>|<span aria-hidden="true">[^<>]*<\/span>)([^<]*[\p{L}][^<]*)/u.exec(
      html,
    )
  if (afterIcon && !matches.some((m) => /^h[12]$/.test(m[1])))
    return { index: afterIcon.index, 0: afterIcon[0], 2: afterIcon[1] }
  return matches.find((m) => /^h[12]$/.test(m[1])) || matches[0]
}
function escapeLabel(text) {
  return text.replace(/[&<>{}@$#"'\[]/g, (c) => "&#" + c.charCodeAt(0) + ";")
}
function timedDocument(doc, t) {
  if (!(t.duration || t.easing) || !doc.includes("matchMedia(")) return doc
  const index = doc.indexOf('<script type="module">')
  if (index < 0) return doc
  let script = doc.slice(index)
  if (t.duration) {
    const seconds = Number(t.duration) / 1000
    script = script
      .replace(/duration:\s*480/g, "duration:" + t.duration)
      .replace("duration:.48", "duration:" + seconds)
      .replace("duration:.16", "duration:" + seconds / 3)
      .replace("duration:.32", "duration:" + (seconds * 2) / 3)
  }
  if (t.easing) {
    const index = options.easing.indexOf(t.easing)
    const motion = ["linear", "easeOut", "easeInOut", "easeIn"][index]
    const anime = ["linear", "outQuad", "inOutQuad", "inQuad"][index]
    const gsap = ["none", "power2.out", "power2.inOut", "power2.in"][index]
    script = script
      .replace(/easing:\s*["']ease-out["']/g, 'easing:"' + t.easing + '"')
      .replace('ease:"easeOut"', 'ease:"' + motion + '"')
      .replace("ease:'outQuad'", "ease:'" + anime + "'")
      .replaceAll('ease:"power2.out"', 'ease:"' + gsap + '"')
  }
  return doc.slice(0, index) + script
}
export function editedDocument(doc, t) {
  if (t.duration)
    doc = doc.replace(
      "Preview interval · 4s",
      "Preview interval · " + Number(t.duration) / 1000 + "s",
    )
  doc = timedDocument(doc, t)
  if (!t.label && !t.icon && !(t.font && doc.includes("steps(6)"))) return doc
  const match = subject(doc)
  if (!match) return doc
  const label = escapeLabel(t.label || "") || match[2].trim()
  const prefix = t.icon
    ? '<bdi aria-hidden="true" style="pointer-events:none">' +
      t.icon +
      "</bdi> "
    : ""
  const start =
    doc.indexOf("<body>") + 6 + match.index + match[0].length - match[2].length
  const updated =
    doc.slice(0, start) +
    prefix +
    label +
    " " +
    doc.slice(start + match[2].length)
  if (doc.includes("width: 6ch;") && doc.includes("steps(6)")) {
    const steps =
      Array.from(t.label || match[2].trim()).length + (t.icon ? 2 : 0)
    return updated
      .replace("width: 6ch;", "max-width: 100%; overflow-wrap: anywhere;")
      .replace("white-space: nowrap;", "white-space: normal;")
      .replace("steps(6)", "steps(" + steps + ")")
      .replace("width: 0;", "clip-path: inset(0 100% 0 0);")
      .replace("width: 6ch;", "clip-path: inset(0);")
  }
  if (doc.includes('role="progressbar" aria-label="Uploading"'))
    return updated
      .replace("<span>", '<span id="upload-label">')
      .replace('aria-label="Uploading"', 'aria-labelledby="upload-label"')
  return updated
}
const icons = ["→", "＋", "✓", "★", "♡", "↗", "↓", "✦", "●"]
const presets = {
  Ocean: ["#1254b6", "#09887a"],
  Plum: ["#7436aa", "#d4698a"],
  Forest: ["#116252", "#e59928"],
  Ink: ["#252636", "#6e75a0"],
}
const select = (key, label, values = options[key]) =>
  "<label>" +
  label +
  '<select name="' +
  key +
  '"><option value="">' +
  (key === "scheme" ? "Auto" : key === "icon" ? "None" : "Original") +
  "</option>" +
  values
    .map(
      (value) =>
        '<option value="' +
        value +
        '">' +
        value +
        (["radius", "duration"].includes(key)
          ? key === "radius"
            ? " px"
            : " ms"
          : "") +
        "</option>",
    )
    .join("") +
  "</select></label>"
export function supportsTiming(r) {
  return (
    r.id !== "busy" &&
    /@keyframes|transition:\s*(?!none)\w|duration:\s*[.\d]/.test(r.source)
  )
}
export function designPanel(panel, r, onChange, globalOnly = false) {
  let current = globalOnly ? defaultStyle() : settings(r.id)
  const sample = r.id === "tabs" ? undefined : subject(r.source)
  const allowMotion = globalOnly || supportsTiming(r)
  panel.innerHTML = `<div class="tune-top"><strong>${globalOnly ? "Library styles" : "Customize"}</strong><button type="button" class="tuneReset">Reset</button></div>
 <div class="theme-pairs">${Object.entries(presets)
   .map(
     ([name, [a, b]]) =>
       '<button type="button" title="' +
       name +
       '" aria-label="' +
       name +
       '" data-pair="' +
       name +
       '"><i style="background:' +
       a +
       '"></i><i style="background:' +
       b +
       '"></i></button>',
   )
   .join("")}</div>
 <div class="tune-fields">
 ${colors.map((k, i) => "<label>" + ["Primary", "Secondary"][i] + '<span><input type="color" name="' + k + '"><output></output></span></label>').join("")}
 ${select("font", "Typeface")}${select("size", "Text size")}
 ${select("radius", "Corners")}${select("spacing", "Spacing")}${select("shadow", "Shadow")}${select("scheme", "Theme")}
 ${allowMotion ? select("duration", "Duration") + select("easing", "Easing") : ""}
 ${sample && !globalOnly ? '<label class="tune-label">Text<input type="text" name="label" maxlength="80"></label>' + select("icon", "Icon", icons) : ""}
 </div>
 <button type="button" class="primary saveDesign">Save as library defaults</button>
 <button type="button" class="clearDesign">Clear library defaults</button>
 <small role="status">${globalOnly ? "Try styles here before saving." : "Edits apply to this example. Text and icons stay local."}</small>`
  if (!globalOnly) {
    // Use the trusted initial markup to avoid offering controls for missing parts.
    const demo = document.createElement("template")
    demo.innerHTML = r.source.split("<body>")[1].split("<script")[0]
    const has = (selector) => Boolean(demo.content.querySelector(selector))
    const omit = (...names) =>
      names.forEach((name) =>
        panel
          .querySelector('[name="' + name + '"]')
          ?.closest("label")
          .remove(),
      )
    if (
      !has(
        "button,input:not([type=checkbox],[type=radio],[type=range]),textarea,select,article,dialog,summary",
      )
    )
      omit("radius", "shadow")
    if (
      !has(
        "button,[role=button],input,progress,meter,article,summary,select,textarea",
      )
    ) {
      omit("primary")
      panel.querySelector(".theme-pairs").remove()
    }
    if (
      foreground(r.color) === "white" &&
      !has("input,button,select,textarea,article,details,section")
    )
      omit("secondary")
    if (!demo.content.textContent.trim() && !has("input,textarea,select"))
      omit("font", "size")
  }
  const status = panel.querySelector("[role=status]")
  const controls = [...panel.querySelectorAll("[name]")]
  if (sample && !globalOnly)
    panel.querySelector("[name=label]").placeholder = sample[2].trim()
  function sync() {
    for (const el of controls) {
      if (el.type === "color") {
        el.value =
          current[el.name] || (el.name === "primary" ? "#5734d9" : "#146755")
        el.nextElementSibling.textContent = current[el.name] || "Auto"
      } else el.value = current[el.name] || ""
    }
    for (const btn of panel.querySelectorAll("[data-pair]")) {
      const [a, b] = presets[btn.dataset.pair]
      btn.setAttribute(
        "aria-pressed",
        String(a === current.primary && b === current.secondary),
      )
    }
  }
  function update() {
    if (!globalOnly) drafts.set(r.id, { ...current })
    status.textContent = globalOnly
      ? "Preview only until saved."
      : "Preview and code updated."
    onChange(current, false)
  }
  panel.oninput = (e) => {
    const el = e.target
    if (!el.name) return
    if (el.value) current[el.name] = el.value
    else current[el.name] = ""
    if (el.type !== "text") sync()
    update()
  }
  panel.onclick = (e) => {
    const btn = e.target.closest("button")
    if (!btn) return
    if (btn.dataset.pair) {
      ;[current.primary, current.secondary] = presets[btn.dataset.pair]
      sync()
      update()
      return
    }
    if (btn.classList.contains("tuneReset")) {
      current = globalOnly ? {} : defaultStyle()
      sync()
      update()
      return
    }
    const clear = btn.classList.contains("clearDesign")
    defaults = clear ? {} : tokens(current)
    current = {
      ...defaults,
      ...(!globalOnly && { label: current.label, icon: current.icon }),
    }
    for (const [id, entry] of drafts)
      drafts.set(id, { label: entry.label, icon: entry.icon })
    if (!globalOnly)
      drafts.set(r.id, { label: current.label, icon: current.icon })
    let saved = true
    try {
      localStorage.setItem(storageKey, JSON.stringify(defaults))
    } catch {
      saved = false
    }
    sync()
    onChange(current, true)
    status.textContent = saved
      ? clear
        ? "Library defaults cleared."
        : "Defaults saved on this device."
      : "Storage unavailable. Applied for this session."
  }
  sync()
  return () => current
}
