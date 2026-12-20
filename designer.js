import { defaultStyle, libraryInk } from "./design.js"
import { themeRules } from "./copy-source.js"
import {
  adaptiveCss,
  siteTheme,
  supportsPreviewTheme,
} from "./preview-theme.js"
const colors = {
  Violet: "#5734d9",
  Blue: "#1859c6",
  Green: "#087050",
  Rose: "#b71c50",
  Ink: "#21222d",
}
const types = {
  buttons: {
    label: "Create project",
    presets: ["Solid", "Outline", "Soft", "Icon only", "Split", "Loading"],
    states: ["Primary", "Outline", "Soft", "Destructive", "Icon only"],
  },
  inputs: {
    label: "Email address",
    presets: ["Text", "Email", "Search", "Password"],
    states: ["Text", "Email", "Search", "Password"],
  },
  actions: {
    label: "Confirm",
    presets: ["Solid", "Outline", "Soft", "Destructive"],
    states: ["Primary", "Outline", "Soft", "Destructive"],
  },
  data: {
    label: "Storage",
    presets: ["Capacity", "Activity", "Steps"],
    states: ["Capacity", "Activity", "Steps"],
  },
}
const escapeText = (text) =>
  text.replace(/[&<>"'{}@]/g, (c) => "&#" + c.charCodeAt(0) + ";")
function specimen(id, config, state = "") {
  const { preset, label, size, color, radius, icon, disabled, value } = config
  const data = id === "data",
    field = id === "inputs"
  const ink = preset === "Destructive" ? colors.Rose : color
  const px = { S: 12, M: 14, L: 17 }[size]
  const outline = preset === "Outline"
  const light = outline || preset === "Soft"
  const locked = disabled || state === "Disabled" || preset === "Loading"
  const caption = escapeText(label.trim() || types[id].label)
  const attrs = locked ? " disabled" : ""
  const geometry =
    "font:600 " +
    px +
    "px system-ui; border-radius:" +
    radius +
    "px; padding:.78em 1.15em; box-sizing:border-box; max-width:100%; overflow-wrap:anywhere;"
  const tint = "color-mix(in srgb," + ink + " 10%, white)"
  let css = "",
    markup = ""
  if (data) {
    const max = { Capacity: 100, Activity: 40, Steps: 10 }[preset]
    const current = Math.round((max * value) / 100)
    markup =
      '<label class="wm-meter">' +
      caption +
      " · " +
      current +
      " / " +
      max +
      '<progress max="' +
      max +
      '" value="' +
      current +
      '"></progress></label>'
    css =
      ".wm-meter{display:grid;gap:8px;min-width:120px;" +
      geometry +
      "color:#20202a;background:white}.wm-meter progress{width:100%;height:1em;appearance:none;border:0;border-radius:" +
      radius +
      "px;overflow:hidden;background:#e6e5f0}.wm-meter progress::-webkit-progress-bar{background:#e6e5f0}.wm-meter progress::-webkit-progress-value{background:" +
      ink +
      "}.wm-meter progress::-moz-progress-bar{background:" +
      ink +
      "}"
  } else if (field) {
    markup =
      '<label class="wm-field">' +
      caption +
      '<input type="' +
      preset.toLowerCase() +
      '"' +
      attrs +
      ' placeholder="Enter text"></label>'
    css =
      ".wm-field{display:grid;gap:7px;min-width:0;font:500 " +
      px +
      "px system-ui;overflow-wrap:anywhere}.wm-field input{" +
      geometry +
      "background:white;color:#1c1e2b;min-width:0;width:100%;border:1px solid " +
      ink +
      ";}"
  } else {
    const only = preset === "Icon only"
    const split = preset === "Split"
    const symbol = only ? "♡" : preset === "Loading" ? "◌ " : icon ? "＋ " : ""
    const content =
      '<button class="wm-button" type="button"' +
      attrs +
      (only ? ' aria-label="' + caption + '"' : "") +
      (preset === "Loading" ? ' aria-busy="true"' : "") +
      ">" +
      (symbol ? '<span aria-hidden="true">' + symbol + "</span>" : "") +
      (only ? "" : caption) +
      "</button>"
    markup = split
      ? '<div class="wm-group">' +
        content +
        '<button class="wm-button" type="button" aria-label="More actions"' +
        attrs +
        ">▾</button></div>"
      : content
    css =
      ".wm-button{" +
      geometry +
      "background:" +
      (outline ? "white" : light ? tint : ink) +
      ";color:" +
      (light ? ink : "white") +
      ";border:1px solid " +
      ink +
      ";cursor:pointer;" +
      (only ? "padding:0;width:2.9em;height:2.9em;border-radius:50%;" : "") +
      "}"
    if (split)
      css +=
        ".wm-group{display:flex;max-width:100%}.wm-group button:first-child{border-start-end-radius:0;border-end-end-radius:0}.wm-group button+button{border-start-start-radius:0;border-end-start-radius:0;border-inline-start:1px solid #fff8;padding-inline:.7em}"
  }
  if (!data) {
    const target = field ? ".wm-field input" : ".wm-button"
    for (const [name, rule] of Object.entries({
      Hover: "filter:brightness(.91);box-shadow:0 2px 6px #10122524",
      Pressed: "filter:brightness(.78)",
      Focus: "outline:3px solid " + ink + ";outline-offset:3px",
      Disabled: "opacity:.48;cursor:default",
    })) {
      const selector =
        state === name
          ? ""
          : {
              Hover: ":hover:not(:disabled)",
              Pressed: ":active:not(:disabled)",
              Focus: ":focus-visible",
              Disabled: ":disabled",
            }[name]
      css += target + selector + "{" + rule + "}"
    }
  }
  let preview = adaptiveCss(css).replace(
    tint,
    "light-dark(" + tint + ", color-mix(in srgb, " + ink + " 24%, #181925))",
  )
  // The sample focus ring sits on the canvas, independent of the chosen ink.
  preview = preview.replace(
    "outline:3px solid " + ink,
    "outline:3px solid light-dark(" + ink + ", #c9caff)",
  )
  // Keep an Ink fill distinguishable from the track for every preset.
  if (data) preview += ".wm-meter progress{color-scheme:only light}"
  return {
    markup,
    preview: supportsPreviewTheme() ? preview : css,
    adaptive: preview,
    css,
  }
}
function snippet({ markup, css: original, adaptive }, format) {
  const selector = "." + markup.match(/class="([^"]+)"/)[1]
  const css =
    themeRules(selector, format === "Vue") +
    "\n" +
    adaptive.replaceAll("}", "}\n") +
    "@supports not (color: light-dark(white,black)){\n" +
    original.replaceAll("}", "}\n") +
    "}\n"
  if (format === "Vue")
    return (
      "<template>\n  " +
      markup +
      "\n</template>\n\n<style scoped>\n" +
      css +
      "</style>"
    )
  if (format === "React")
    return (
      "export function Example() {\n  return (<>\n    <style>{" +
      JSON.stringify(css) +
      "}</style>\n    " +
      markup
        .replace(/(<[a-z]+) class=/g, "$1 className=")
        .replace(/<input([^>]+)>/g, "<input$1 />") +
      "\n  </>)\n}"
    )
  return "<style>\n" + css + "</style>\n" + markup
}
function defaults(id) {
  const theme = defaultStyle()
  return {
    format: "HTML",
    night: siteTheme() === "dark",
    size: { Compact: "S", Large: "L" }[theme.size] || "M",
    color: libraryInk() || colors.Violet,
    radius: Number(theme.radius ?? 8),
    label: types[id].label,
    preset: types[id].presets[0],
    icon: id === "buttons",
    disabled: false,
    value: 65,
  }
}
function palette() {
  const primary = libraryInk()
  return (
    '<label>Color<select name="color">' +
    Object.entries(primary ? { "Library ink": primary, ...colors } : colors)
      .map(([k, v]) => '<option value="' + v + '">' + k + "</option>")
      .join("") +
    "</select></label>"
  )
}
const sizes =
  '<label>Size<select name="size"><option>S</option><option selected>M</option><option>L</option></select></label>'
export function matrix(root, id) {
  const settings = defaults(id),
    progress = id === "data"
  const states = progress
    ? ["Empty", "Quarter", "Half", "Full"]
    : ["Default", "Hover", "Pressed", "Focus", "Disabled"]
  root.innerHTML =
    '<div class="matrixControls">' +
    sizes +
    palette() +
    '</div><div class="matrixScroll" tabindex="0" role="region" aria-label="Scrollable comparison"><table><thead><tr><th>Variant</th>' +
    states.map((s) => "<th>" + s + "</th>").join("") +
    '</tr></thead><tbody></tbody></table></div><p class="hint">Reference states for comparison. Try the controls in Gallery or Playground.</p>'
  function render() {
    root.querySelector("tbody").innerHTML = types[id].states
      .map(
        (preset) =>
          '<tr><th scope="row">' +
          preset +
          "</th>" +
          states.map(() => '<td><div class="specimen"></div></td>').join("") +
          "</tr>",
      )
      .join("")
    root.querySelectorAll(".specimen").forEach((cell, n) => {
      const i = n % states.length,
        preset = types[id].states[Math.floor(n / states.length)]
      const part = specimen(
        id,
        {
          ...settings,
          preset,
          label:
            preset === "Destructive"
              ? "Delete"
              : id === "inputs" || progress
                ? preset
                : "Continue",
          icon: false,
          value: [0, 25, 50, 100][i],
        },
        states[i],
      )
      cell.attachShadow({ mode: "open" }).innerHTML =
        "<style>" +
        part.preview +
        "</style><div inert>" +
        part.markup +
        "</div>"
    })
  }
  root.querySelectorAll("select").forEach(
    (el) => (
      (el.value = settings[el.name]),
      (el.onchange = () => {
        settings[el.name] = el.value
        render()
      })
    ),
  )
  render()
}
// Keep edits in memory for this page session, including while searching.
const drafts = new Map()
export function syncPlaygrounds() {
  const night = siteTheme() === "dark"
  for (const draft of drafts.values()) draft.night = night
  document.querySelector(".canvas")?.classList.toggle("night", night)
  document
    .querySelector(".workbar button")
    ?.setAttribute("aria-pressed", String(night))
}
export function playground(root, id, copy) {
  if (!drafts.has(id)) drafts.set(id, defaults(id))
  const config = drafts.get(id)
  if (!Object.values(colors).includes(config.color))
    config.color = libraryInk() || colors.Violet
  const data = id === "data",
    action = id === "actions" || id === "buttons"
  root.innerHTML = `<div class="play">
 <div class="presets"><h2>Presets</h2>${types[id].presets.map((name) => '<button type="button" data-preset="' + name + '">' + name + "</button>").join("")}</div>
 <div class="workspace"><div class="workbar"><strong>Preview</strong><button class="outline" aria-pressed="false">Dark surface</button></div>
 <div class="canvas"><div class="sample"></div></div>
 <div class="codebar"><select aria-label="Code format"><option>HTML</option><option>React</option><option>Vue</option><option>Blade</option></select><button class="outline">Copy code</button></div>
 <output></output><pre tabindex="0"><code></code></pre></div>
 <form class="adjust"><h2>Customize</h2><label>Label<input name="label" maxlength="70"></label>${sizes}${palette()}
 <label>Radius <span></span><input type="range" min="0" max="40" name="radius"></label>
 ${data ? '<label>Progress<input type="range" min="0" max="100" name="value"></label>' : '<label><input type="checkbox" name="disabled"> Disabled</label>'}
 ${action ? '<label><input type="checkbox" name="icon"> Leading icon</label>' : ""}
 <button type="reset" class="outline">Reset</button></form></div>
 <p class="hint">Standalone styling example. Connect actions to your app. Blade accepts the HTML directly.</p>`
  const find = (s) => root.querySelector(s)
  const form = find("form"),
    shadow = find(".sample").attachShadow({ mode: "open" })
  const code = find("code"),
    button = find(".codebar button"),
    status = find("output")
  function render() {
    const part = specimen(id, config)
    shadow.innerHTML = "<style>" + part.preview + "</style>" + part.markup
    root
      .querySelectorAll("[data-preset]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset.preset === config.preset),
      )
    if (action)
      form.elements.icon.disabled = ["Icon only", "Loading"].includes(
        config.preset,
      )
    if (!data) form.elements.disabled.disabled = config.preset === "Loading"
    find(".adjust span").textContent = config.radius + " px"
    code.textContent = snippet(part, find(".codebar select").value)
    status.textContent = ""
    button.textContent = "Copy code"
  }
  function set() {
    find(".canvas").classList.toggle("night", config.night)
    find(".workbar button").setAttribute("aria-pressed", String(config.night))
    find(".codebar select").value = config.format
    for (const input of form.querySelectorAll("[name]")) {
      if (input.type === "checkbox") input.checked = config[input.name]
      else input.value = config[input.name]
    }
    render()
  }
  form.oninput = (e) => {
    const el = e.target
    config[el.name] = el.type === "checkbox" ? el.checked : el.value
    render()
  }
  form.onsubmit = (e) => e.preventDefault()
  form.onreset = (e) => {
    e.preventDefault()
    Object.assign(config, defaults(id))
    set()
  }
  root.querySelectorAll("[data-preset]").forEach(
    (b) =>
      (b.onclick = () => {
        config.preset = b.dataset.preset
        render()
      }),
  )
  find(".workbar button").onclick = (e) => {
    config.night = find(".canvas").classList.toggle("night")
    e.currentTarget.setAttribute("aria-pressed", String(config.night))
  }
  find(".codebar select").onchange = (e) => {
    config.format = e.target.value
    render()
  }
  button.onclick = () => copy(button, code, status)
  set()
}
