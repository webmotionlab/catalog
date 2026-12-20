import { indexLibrary, sections } from "./sections.js"
import { records, variants } from "./library.json"
const $ = (id) => document.getElementById(id)
const paths = {
  All: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  Components: "M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5m-9 5v10",
  Motion: "M4 5l8 7-8 7m9-14 8 7-8 7",
  Effects: "M9 4Q10 12 17 13Q10 14 9 22Q8 14 1 13Q8 12 9 4ZM19 2v7M15.5 5.5h7",
  Blocks: "M3 3h18v7H3zM3 14h6v7H3zM13 14h8v7h-8z",
  Saved: "M5 4Q5 3 7 3H17Q19 3 19 5V22L12 17L5 22Z",
  search: "M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6",
  filter:
    "M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0",
  moon: "M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z",
  code: "M7 6l-6 6 6 6M17 6l6 6-6 6M14 4l-4 16",
}
const icon = (k) =>
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  paths[k] +
  '"/></svg>'
$("lens").innerHTML = icon("search")
$("theme").innerHTML = icon("moon")
$("toggle").innerHTML = icon("filter") + "Filters"
function readPreference(key) {
  try {
    return JSON.parse(localStorage.getItem("webmotionlab." + key))
  } catch {
    return null
  }
}
function persist(key, value) {
  try {
    localStorage.setItem("webmotionlab." + key, JSON.stringify(value))
  } catch {
    $("storage").textContent = "Storage unavailable. Changes last until reload."
  }
}
const previous = readPreference("saved")
const saved = new Set(
  Array.isArray(previous)
    ? previous.filter((id) => records.some((r) => r.id === id))
    : [],
)
let dark = readPreference("theme") === "dark"
const stacks = [
  "HTML/CSS",
  "JavaScript",
  "TypeScript",
  "React",
  "Vue",
  "Blade",
  "Livewire",
]
const destinations = [
  { id: "library", title: "Overview", icon: "All" },
  { id: "all", title: "All examples", icon: "code" },
  { id: "saved", title: "Saved", icon: "Saved" },
  ...sections.flatMap((section) => [section, ...section.topics]),
]
const sorted = indexLibrary(records)
function current() {
  return (
    destinations.find((d) => d.id === location.hash.slice(1)) || destinations[0]
  )
}
function matches(r, d) {
  switch (d.id) {
    case "library":
    case "all":
      return true
    case "saved":
      return saved.has(r.id)
    default:
      return r.section === d || r.topic === d
  }
}
for (const d of destinations) {
  const link = document.createElement("a")
  link.href = "#" + d.id
  link.className = d.category ? "group" : d.items ? "topic" : "shortcut"
  link.innerHTML =
    (d.items ? "" : icon(d.category || d.icon)) + d.title + "<span></span>"
  $("cats").append(link)
  $("jump").add(new Option(d.title, d.id))
}
document.querySelector(".skip").onclick = (event) => {
  event.preventDefault()
  $("heading").focus({ preventScroll: true })
  $("heading").scrollIntoView({ block: "start" })
}
// A native select can fire several changes as a user types one topic.
const typeaheadInterval = 1100
let typingUntil = 0
let typing = false
const jump = $("jump")
jump.onkeydown = (e) => {
  typing = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey
  if (!typing) typingUntil = 0
  else if (performance.now() < typingUntil)
    typingUntil = performance.now() + typeaheadInterval
}
function endTyping() {
  typing = false
  typingUntil = 0
}
jump.onblur = jump.onpointerdown = endTyping
jump.onchange = () => {
  const next = "#" + jump.value
  if (next === location.hash) return
  if (typing && performance.now() < typingUntil)
    history.replaceState(null, "", next)
  else history.pushState(null, "", next)
  typingUntil = typing ? performance.now() + typeaheadInterval : 0
  navigate()
}
window.addEventListener("popstate", endTyping)
window.addEventListener("hashchange", navigate)
function navigate() {
  if ($("modal").open) $("modal").close()
  draw()
  if (document.activeElement !== $("jump"))
    $("heading").focus({ preventScroll: true })
  window.scrollTo(0, 0)
}
function updateCounts() {
  const dest = current()
  if ($("jump").value !== dest.id) $("jump").value = dest.id
  destinations.forEach((d, i) => {
    const link = $("cats").children[i]
    const count = sorted.filter((r) => matches(r, d)).length
    link.querySelector("span").textContent = d.id === "library" ? "" : count
    if (dest === d) link.setAttribute("aria-current", "page")
    else link.removeAttribute("aria-current")
    const label = d.title + (d.id === "library" ? "" : " (" + count + ")")
    if ($("jump").options[i].textContent !== label)
      $("jump").options[i].textContent = label
  })
}
const specs = (r) => ({
  Technology: [r.tech, "TypeScript", ...r.formats],
  Dependencies: [r.engine || "None"],
  Intent: [r.intent],
  Platform: [
    "Browser",
    ...(r.id === "count" ? ["Web Component"] : []),
    ...(r.formats.length ? ["Server rendering"] : []),
  ],
  Complexity: [
    r.engine ? "Advanced" : r.tech === "JavaScript" ? "Intermediate" : "Basic",
  ],
  Accessibility: [
    "Native semantics",
    ...(r.timing === "Static" ? [] : ["Reduced motion"]),
  ],
  Delivery: ["Copy source", "Package"],
  License: ["MIT"],
})
let selected = {}
for (const key of Object.keys(specs(records[0]))) {
  const values =
    key === "Technology"
      ? stacks
      : [...new Set(records.flatMap((r) => specs(r)[key]))]
  const destination =
    key === "Technology" ? "tech" : key === "Dependencies" ? "deps" : null
  if (destination) {
    $(destination).innerHTML = values
      .map(
        (v) =>
          '<label><input type="checkbox" value="' + v + '">' + v + "</label>",
      )
      .join("")
    $(destination).onchange = () => {
      selected[key] = [...$(destination).querySelectorAll(":checked")].map(
        (e) => e.value,
      )
      draw()
    }
  } else {
    $("filters").insertAdjacentHTML(
      "beforeend",
      "<label>" +
        key +
        '<select id="' +
        key +
        '"><option value="">All</option>' +
        values.map((v) => "<option>" + v + "</option>").join("") +
        "</select></label>",
    )
    $(key).onchange = (e) => {
      selected[key] = e.target.value ? [e.target.value] : []
      draw()
    }
  }
}
function reset(all = false) {
  selected = {}
  if (all) location.hash = "all"
  $("query").value = ""
  document
    .querySelectorAll("main input[type=checkbox]")
    .forEach((i) => (i.checked = false))
  document
    .querySelectorAll("#filters select")
    .forEach((i) => (i.selectedIndex = 0))
  draw()
}
$("filters").insertAdjacentHTML(
  "beforeend",
  '<button class="outline" id="reset">Reset</button>',
)
$("reset").onclick = () => reset(false)
$("toggle").onclick = () => {
  $("filters").hidden = !$("filters").hidden
  $("toggle").setAttribute("aria-expanded", String(!$("filters").hidden))
}
$("query").oninput = draw
document.onkeydown = (e) => {
  if (
    e.key.toLowerCase() === "k" &&
    (e.ctrlKey || e.metaKey) &&
    !e.shiftKey &&
    !e.altKey &&
    !e.isComposing &&
    !$("modal").open &&
    document.activeElement !== $("query")
  ) {
    e.preventDefault()
    $("query").focus()
  }
}
function preview(r, still = false) {
  let html = still ? r.still : r.source
  if (r.engine)
    html = html.replace(
      'from "' + r.engine + '"',
      'from "/engines/' + r.engine + '.js"',
    )
  return html
}
function draw() {
  const dest = current()
  document.documentElement.classList.toggle("dark", dark)
  $("theme").setAttribute("aria-pressed", String(dark))
  updateCounts()
  const query = $("query").value.trim().toLowerCase()
  const active = Object.values(selected).flat().length
  $("toggle").innerHTML =
    icon("filter") + "Filters" + (active ? " (" + active + ")" : "")
  const results = sorted.filter(
    (r) =>
      matches(r, dest) &&
      Object.entries(selected).every(
        ([k, v]) => !v.length || v.some((x) => specs(r)[k].includes(x)),
      ) &&
      [
        r.title,
        r.description,
        r.category,
        r.section.title,
        r.topic.title,
        r.intent,
        r.engine,
        ...specs(r).Technology,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query),
  )
  const overview = dest.id === "library" && !query && !active
  const parent = sections.find((s) => s.topics.includes(dest))
  $("trail").innerHTML =
    dest.id === "library"
      ? overview
        ? ""
        : '<button id="clearSearch">Clear search and filters</button>'
      : '<a href="#library">← Overview</a>' +
        (parent
          ? ' / <a href="#' + parent.id + '">' + parent.title + "</a>"
          : "") +
        (active || query
          ? '<button id="clearSearch">Clear search and filters</button>'
          : "")
  if ($("clearSearch")) $("clearSearch").onclick = () => reset(false)
  $("heading").textContent =
    dest.id === "library" ? "Explore library" : dest.title
  $("count").textContent = results.length
  document.title = $("heading").textContent + " · WebMotionLab"
  $("grid").replaceChildren()
  if (overview || dest.category) {
    for (const group of overview ? sections : dest.topics) {
      const entries = results.filter((r) => matches(r, group))
      if (!entries.length) continue
      const section = document.createElement("section")
      section.className = "shelf " + group.id
      const heading = document.createElement("h2")
      heading.innerHTML =
        '<a href="#' +
        group.id +
        '">' +
        (overview ? icon(group.category) : "") +
        group.title +
        "</a>" +
        (overview
          ? '<a class="view" aria-label="View all ' +
            entries.length +
            " " +
            group.title +
            '" href="#' +
            group.id +
            '">View all ' +
            entries.length +
            ' <span aria-hidden="true">→</span></a>'
          : "<small>" + entries.length + "</small>")
      section.append(heading)
      const cards = document.createElement("div")
      cards.className = "cards"
      const visible = overview
        ? group.topics.map((topic) => entries.find((r) => r.topic === topic))
        : entries
      for (const r of visible) cards.append(card(r))
      section.append(cards)
      $("grid").append(section)
    }
  } else {
    const cards = document.createElement("div")
    cards.className = "cards"
    for (const r of results) cards.append(card(r))
    $("grid").append(cards)
  }
  if (!results.length) {
    $("grid").innerHTML =
      '<div class="empty">' +
      (dest.id === "saved" && !saved.size
        ? "Use the bookmark icon on any example to save it here."
        : "No matches.") +
      " <button>Show all examples</button></div>"
    $("grid").querySelector("button").onclick = () => reset(true)
  }
}
function card(r) {
  let a = document.createElement("article")
  a.className = "card"
  a.dataset.id = r.id
  a.innerHTML =
    '<div class="scene" style="background:' +
    r.color +
    '"><iframe tabindex="-1" aria-hidden="true" inert loading="lazy" title="' +
    r.title +
    '"></iframe><button class="cover" tabindex="-1" aria-label="Preview ' +
    r.title +
    '"></button></div><div class="meta"><button>' +
    r.title +
    "<small>" +
    r.topic.title +
    " &nbsp;·&nbsp; " +
    (r.engine || r.tech) +
    '</small></button><button class="icon" aria-label="Code for ' +
    r.title +
    '">' +
    icon("code") +
    '</button><button class="icon" aria-label="Save ' +
    r.title +
    '" aria-pressed="' +
    saved.has(r.id) +
    '">' +
    icon("Saved") +
    "</button></div>"
  a.querySelector("iframe").srcdoc = preview(r, true)
  let [cover, open, code, save] = a.querySelectorAll("button")
  cover.onclick = open.onclick = () => show(r)
  code.onclick = () => show(r, true)
  save.onclick = () => {
    saved.has(r.id) ? saved.delete(r.id) : saved.add(r.id)
    persist("saved", [...saved])
    if (current().id === "saved") {
      draw()
      $("heading").focus()
    } else {
      save.setAttribute("aria-pressed", String(saved.has(r.id)))
      updateCounts()
    }
  }
  return a
}
$("theme").onclick = () => {
  dark = !dark
  persist("theme", dark ? "dark" : "light")
  draw()
}
$("close").onclick = () => $("modal").close()
$("modal").onclose = () => {
  if (!$("modal").open) $("detail").replaceChildren()
}
const git = "https://github.com/webmotionlab/"
const versions = { motion: "12.43.0", gsap: "3.15.1", animejs: "4.5.0" }
function show(r, focusCode = false) {
  $("modal-title").textContent = r.title
  const options = [r.tech, ...r.formats, "TypeScript"]
  $("detail").innerHTML = `<p>${r.description}</p>
 <div class="tools"><label>Preview width<select id="width"><option value="100%">Fluid</option><option value="320px">320 px</option><option value="600px">600 px</option></select></label>
 <label>Palette<select id="palette"><option>Original</option><option>Inverted</option></select></label>
 <label>Presentation<select id="mode"><option>Live</option><option>Static</option></select></label>
 <button class="outline" id="replay">Restart</button></div>
 <div class="stage"><iframe id="preview" title="${r.title} interactive preview"></iframe></div>
 <p>${r.timing}. Preview runs the web version. Static mode disables motion triggers. Use Tab to reach controls and the native activation keys. Decorative artwork needs no input.</p>
 <div class="bottom"><select id="format" aria-label="Source format">${options.map((x) => "<option>" + x + "</option>").join("")}</select>
 <button class="primary" id="copy">Copy code</button></div>
 <p id="note"></p><pre tabindex="0"><code id="source"></code></pre><output id="feedback"></output>
 <p>Original example · MIT · v0.1.0 · <a id="origin" target="_blank" rel="noopener">Source &amp; installation ↗</a></p>`
  $("palette").onchange = () =>
    ($("preview").style.filter = $("palette").selectedIndex
      ? "invert(1) hue-rotate(180deg)"
      : "none")
  $("width").onchange = () => ($("preview").style.width = $("width").value)
  $("mode").onchange = $("replay").onclick = () =>
    ($("preview").srcdoc = preview(r, $("mode").value === "Static"))
  $("replay").click()
  const lib = r.category === "Motion" ? "motion" : "elements"
  let revision = 0
  function format() {
    revision++
    $("copy").textContent = "Copy code"
    const v = $("format").value
    const fw = r.formats.includes(v)
    const repo = !fw
      ? lib
      : ["React", "Vue"].includes(v)
        ? "bindings"
        : "laravel"
    $("origin").href = git + repo
    $("source").textContent =
      variants[v] ||
      (v === "TypeScript"
        ? 'import { documentFor } from "@webmotionlab/' +
          lib +
          '"\nconst html: string = documentFor("' +
          r.id +
          '")'
        : r.source)
    $("note").textContent =
      {
        React:
          "TSX module · React 19 + Motion 12 · use " +
          (r.id === "save" ? "SaveButton" : "Disclosure"),
        Vue:
          "TS module · Vue 3 + motion-v 1 · use " +
          (r.id === "save" ? "SaveButton" : "Disclosure"),
        Blade: "Blade view · Laravel 13 · pass label and default slot.",
        Livewire:
          "Livewire 4 view · requires the Preferences class and provider in the Laravel repo.",
        TypeScript: "Document generator · install the local package first. ",
      }[v] || "Save as index.html. "
    if (v === "React" || v === "Vue")
      $("note").textContent +=
        " · Source tested with skipLibCheck enabled due to third-party declaration errors."
    if (r.engine)
      $("note").textContent +=
        " Use Vite with npm install " +
        r.engine +
        "@" +
        versions[r.engine] +
        (r.engine === "gsap" ? " · GSAP Standard License" : " · MIT dependency")
    $("feedback").textContent = ""
  }
  $("format").onchange = format
  $("format").value =
    selected.Technology?.find((x) => options.includes(x)) || r.tech
  format()
  $("copy").onclick = async () => {
    const out = $("feedback"),
      button = $("copy"),
      source = $("source")
    const current = revision
    const relevant = () =>
      current === revision && button.isConnected && $("modal").open
    button.disabled = true
    button.textContent = "Copy code"
    out.textContent = ""
    try {
      await navigator.clipboard.writeText(source.textContent)
      if (!relevant()) return
      out.textContent = "Copied"
      button.textContent = "Copied ✓"
    } catch {
      if (!relevant()) return
      out.textContent =
        "Clipboard unavailable. Copy the selected code manually."
      source.parentElement.focus()
      window.getSelection()?.selectAllChildren(source)
    } finally {
      button.disabled = false
    }
  }
  $("modal").showModal()
  if (focusCode) $("format").focus()
}
$("guide").onclick = () => {
  $("modal-title").textContent = "Using the library"
  $("detail").innerHTML =
    `<p>Browse the overview for highlights or select All examples for every item. Choose a section to share its link. Open a sample to play with it. Restart restores the initial state. Bookmark examples in this browser, or press Ctrl+K or ⌘K to search.</p>
 <h3>From preview to project</h3><ol><li>Choose HTML/CSS or JavaScript. Copy the full document and open it locally. Examples with a named engine use a module bundler.</li><li>For TypeScript, build a document with the recipe package. Render it in an isolated frame to keep the sample styles local.</li><li>Use the disclosure or bookmark for React and Vue. Blade provides disclosure. The digest form includes a Livewire implementation.</li></ol>
 <h3>Install, update and contribute</h3>${["elements", "motion", "bindings", "laravel", "catalog"].map((x) => '<p><a href="' + git + x + '">' + x + " ↗</a></p>").join("")}`
  $("modal").showModal()
}
draw()
