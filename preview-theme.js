// Shared palette for trusted recipe styles and generated snippets.
const solid =
  /(^|[;{])(\s*)(background(?:-color)?|color|accent-color|outline-color|border(?:-(?:top|right|bottom|left|inline-start|inline-end))?(?:-color)?)\s*:\s*((?:\d+px solid )?)(#[\da-f]{3}(?:[\da-f]{3})?|white|black|var\(--ink\))(?=\s*[;}])/gi

function brightness(color) {
  if (color === "white") return 255
  if (color === "black" || color.startsWith("var")) return 0
  const hex =
    color.length === 4 ? color.slice(1).replace(/./g, "$&$&") : color.slice(1)
  const [red, green, blue] = hex.match(/../g).map((pair) => parseInt(pair, 16))
  return (red * 299 + green * 587 + blue * 114) / 1000
}

export function supportsPreviewTheme() {
  return CSS.supports("color", "light-dark(white, black)")
}

export function adaptiveCss(css, fallback = false) {
  // Restrict changes to solid surfaces and ink. Keep SVGs, gradients,
  // transparency and button fills intact, including their hover states.
  return css.replace(solid, (rule, prefix, space, property, stroke, color) => {
    const tone = brightness(color.toLowerCase())
    let night
    if (property.startsWith("border")) {
      // Preserve the hue of validation borders, controls and chart edges.
      if (tone >= 145) return rule
      night = "color-mix(in srgb, " + color + " 50%, white)"
    } else if (property.startsWith("background")) {
      if (tone < 145) return rule
      night =
        tone > 249
          ? "#252633"
          : "color-mix(in srgb, " + color + " 11%, #090a14)"
    } else {
      if (tone > 160) return rule
      night = "color-mix(in srgb, " + color + " 16%, #f5f5ff)"
    }
    return (
      (fallback ? rule + ";" : prefix) +
      space +
      property +
      ":" +
      stroke +
      "light-dark(" +
      color +
      ", " +
      night +
      ")"
    )
  })
}

export function previewCss(css) {
  return supportsPreviewTheme() ? adaptiveCss(css) : css
}

export function siteTheme() {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

// Setting color-scheme on the host alone doesn't update srcdoc documents.
// Apply it in place so live controls, focus and animation clocks survive.
export function syncFrame(frame) {
  const root = frame.contentDocument?.documentElement
  if (!root || !supportsPreviewTheme()) return
  const scheme = frame.dataset.design || frame.dataset.scheme || siteTheme()
  root.style.colorScheme = scheme
  root.toggleAttribute("data-night", scheme === "dark")
}

export function watchFrame(frame) {
  frame.addEventListener("load", () => {
    syncFrame(frame)
    // Fragment links in srcdoc otherwise resolve against the catalog URL.
    const doc = frame.contentDocument
    doc?.addEventListener("click", (event) => {
      const link = event.target.closest('a[href^="#"]')
      if (!link || event.defaultPrevented) return
      const target = doc.getElementById(link.getAttribute("href").slice(1))
      if (!target) return
      event.preventDefault()
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: "center" })
    })
  })
}

// Preserve color-coded artwork and data marks. Text over light artwork
// needs dark ink even when the canvas itself switches to dark.
export const artwork = {
  arc: "main i",
  "sales-view": ".bars i",
  "pin-action": "button::after",
  "spend-plan": "main div",
  progress: "[role=progressbar]",
  "countdown-dial": "main div",
  chase: "main div",
  "lamp-color": ".product svg",
  ticket: "article",
  dots: "i",
  "signal-bars": "i",
  "sync-files": "div",
  scan: "div::after",
  wave: "i",
  "dawn-line": "div",
  led: "div::before",
}
const radioFocus =
  "label:focus-within{outline-color:#c9caff}" +
  "html[data-night] label:has(:checked){box-shadow:inset 0 0 0 2px #c9caff;text-decoration:underline}"
const details = {
  orbit:
    ".orbit i:not(:nth-child(2))::after{background:#ad99ff}html[data-night] .orbit::before{background:#927aff}",
  chart: "span:nth-child(6)::before{background:#bcc7ff}",
  "storage-report": "main{--video-color:#54dabb}",
  tabs: radioFocus,
  rating: radioFocus,
  grouped: "input:focus-visible+span{outline-color:#c9caff}",
  "outline-text": "main div{-webkit-text-stroke-color:#dbe4ff}",
  "lamp-color": ".product svg{background:#f8eee5;border-radius:8px}",
  "asset-list": "section{color:#19233b}",
  "ticket-cut": "main{color-scheme:only light;color:#35200d}",
  tape: "main div{color-scheme:only light;color:#312500}",
  offset: "main div{color-scheme:only light;color:#192034}",
  desaturate: "main div{color-scheme:only light;color:#291904}",
  spark: "svg path{stroke:#70dcbd}html[data-night] svg circle{fill:#70dcbd}",
  "ring-fill": "circle{stroke:#a8b2ff}",
  "preview-theme":
    'button[aria-pressed="false"] + section{background:white;color:#192034}',
  cassette: "main div{color:#171825}",
  peel: "main div{color:#171825}",
  donut: "main div{color:#192034}",
  mark: "main div{background-image:linear-gradient(#855000,#855000)}",
  "sun-title":
    "main div{background-image:radial-gradient(circle,#9c4220 48%,transparent 49%)}",
}

function stylesFor(css, id) {
  // Use one color for the storage bar gradient and its matching legend dot.
  if (id === "storage-report")
    css = css.replaceAll("#1e497c", "var(--video-color,#1e497c)")
  const selector = artwork[id]
  const art = selector ? selector + "{color-scheme:only light}" : ""
  const detail = details[id] ? "html[data-night] " + details[id] : ""
  return (
    previewCss(css) +
    "\n" +
    art +
    "\n" +
    detail +
    "\nhtml[data-night] ::placeholder{color:#afb3c5;opacity:1}" +
    // A selected button needs a persistent cue separate from keyboard focus.
    '\nhtml[data-night] button:is([aria-pressed="true"],[aria-current]:not([aria-current="false"])){text-decoration:underline;box-shadow:inset 0 0 0 2px #c9caff}'
  )
}

export function themedDocument(html, id) {
  if (!supportsPreviewTheme()) return html
  return html
    .replace(
      '<html lang="en">',
      '<html lang="en" style="color-scheme:' +
        siteTheme() +
        '"' +
        (siteTheme() === "dark" ? " data-night" : "") +
        ">",
    )
    .replace(
      /<style>([\s\S]*?)<\/style>/,
      (_, css) => "<style>" + stylesFor(css, id) + "</style>",
    )
}
