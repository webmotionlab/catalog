import { editor } from "./editor.js"
import { discovery } from "./discovery.js"
import { matrix, playground, syncPlaygrounds } from "./designer.js"
import {
  siteTheme,
  supportsPreviewTheme,
  syncFrame,
  watchFrame,
} from "./preview-theme.js"
import { tile, specimen, copy, preview, motionPlayer } from "./previews.js"
import { sections } from "./sections.js"
import { records, variants, sorted, ensureTopic } from "./sources.js"
import { placementNote } from "./copy-source.js"
import { exportSource as sourceFor, copyHint } from "./formats.js"
import { designPanel, settings, supportsTiming } from "./design.js"
const $ = (id) => document.getElementById(id)
const paths = {
  desktop: "M2 4h20v13H2zM12 17v4M8 21h8",
  tablet: "M5 2h14v20H5zM11 19h2",
  phone: "M7 2h10v20H7zM11 19h2",
  expand: "M4 10V4h6m4 0h6v6M4 14v6h6m10-6v6h-6",
  link: "M10 14a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 10a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2",
  copy: "M9 8h11v13H9z M5 16H3V3h11v2",
  guide: "M4 4h16v16H4z M8 8h8 M8 12h8 M8 16h4",
  All: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  Components: "M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5m-9 5v10",
  Motion: "M4 5l8 7-8 7m9-14 8 7-8 7",
  Effects: "M9 4Q10 12 17 13Q10 14 9 22Q8 14 1 13Q8 12 9 4ZM19 2v7M15.5 5.5h7",
  Applications: "M3 4h18v16H3z M3 9h18 M9 9v11",
  Blocks: "M3 3h18v7H3zM3 14h6v7H3zM13 14h8v7h-8z",
  Wayfinding: "M3 11 21 3l-8 18-2-8z",
  Reports: "M3 4v16h18M7 16v-5m5 5V6m5 10V9",
  Commerce: "M4 8h16l1 13H3zM8 10V6a4 4 0 0 1 8 0v4",
  Forms: "M5 3h14v18H5zM8 8h8M8 12h8m-8 4h4",
  Landing: "M3 4h18v16H3zM3 9h18M7 14h6m-6 3h4",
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
$("savedLink").innerHTML = icon("Saved")
Array.from($("phone").children).forEach((el, i) =>
  el.insertAdjacentHTML(
    "afterbegin",
    icon(["All", "search", "Saved", "guide"][i]),
  ),
)
$("phone").children[1].onclick = () => {
  $("query").focus()
  window.scrollTo(0, 0)
}
$("phone").children[3].onclick = () => $("guide").click()
document.querySelector("kbd").textContent = /Mac|iPhone|iPad/.test(
  navigator.platform,
)
  ? "⌘ K"
  : "Ctrl K"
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
const discover = discovery(
  readPreference,
  persist,
  show,
  () => reduced || preference.matches,
)
const previous = readPreference("saved")
const saved = new Set(
  Array.isArray(previous)
    ? previous.filter((id) => records.some((r) => r.id === id))
    : [],
)
let theme = readPreference("theme")
const motionDefault = readPreference("motion-theme") !== "light"
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]')
  if (
    link &&
    !event.defaultPrevented &&
    link.hash === location.hash &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  ) {
    event.preventDefault()
    navigate()
  }
})
const stacks = [
  "HTML/CSS",
  "JavaScript",
  "TypeScript",
  "Tailwind",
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
let generation = 0,
  opening = 0
function current() {
  return (
    destinations.find((d) => d.id === location.hash.slice(1).split("/")[0]) ||
    destinations[0]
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
  const dest = current()
  const anchor = location.hash.split("/")[1]
  const target =
    anchor && sorted.find((r) => r.topic === dest && r.id === anchor)
  if (dest.id === "library" || (target && !matchesFilters(target)))
    clearFilters()
  engineFilter = filter = project = kind = ""
  tab = "Gallery"
  showEvery = false
  $("query").value = ""
  $("filters").hidden = true
  if ($("modal").open) $("modal").close()
  draw()
  if (document.activeElement !== $("jump"))
    $("heading").focus({ preventScroll: true })
  window.scrollTo(0, 0)
  followExample()
  revealCurrent()
}
function revealCurrent() {
  const active = $("cats").querySelector("[aria-current]")
  if (active?.offsetWidth) {
    const rail = active.closest("aside")
    const pos = active.getBoundingClientRect(),
      bounds = rail.getBoundingClientRect()
    if (pos.bottom > bounds.bottom || pos.top < bounds.top)
      rail.scrollTop += pos.top - bounds.top - 80
  }
}
function followExample() {
  const anchor = location.hash.split("/")[1]
  if (!anchor) return
  const row = Array.from(document.querySelectorAll(".example, .card")).find(
    (el) => el.dataset.id === anchor,
  )
  if (!row) return
  if (row.classList.contains("card")) {
    row.querySelector(".meta button").focus({ preventScroll: true })
    row.scrollIntoView({ block: "center" })
    return
  }
  const jump = () => {
    if (!row.isConnected || location.hash.split("/")[1] !== anchor) return
    row.querySelector("h2").focus({ preventScroll: true })
    row.scrollIntoView({ block: "start" })
    trackSection?.()
  }
  jump()
  const frames = Array.from(
    document.querySelectorAll(".example iframe"),
  ).filter((el) => !el.dataset.ready)
  if (frames.length)
    Promise.all(
      frames.map(
        (f) =>
          new Promise((resolve) =>
            f.addEventListener("load", resolve, { once: true }),
          ),
      ),
    ).then(() => {
      if (document.activeElement === row.querySelector("h2")) jump()
    })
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
  Technology: [
    ...new Set([
      r.tech,
      "TypeScript",
      "React",
      "Vue",
      "Tailwind",
      ...r.formats,
    ]),
  ],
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
    ...(r.timing === "Static" || r.timing === "Local interaction"
      ? []
      : ["Reduced motion"]),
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
function matchesFilters(r) {
  return Object.entries(selected).every(
    ([k, v]) => !v.length || v.some((x) => specs(r)[k].includes(x)),
  )
}
function clearFilters() {
  selected = {}
  document
    .querySelectorAll("#filters input[type=checkbox]")
    .forEach((i) => (i.checked = false))
  document
    .querySelectorAll("#filters select")
    .forEach((i) => (i.selectedIndex = 0))
}
function reset(all = false) {
  engineFilter = filter = project = kind = ""
  clearFilters()
  if (all) location.hash = "all"
  $("query").value = ""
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
$("query").oninput = () => {
  window.scrollTo(0, 0)
  kind = ""
  draw()
}
document.onkeydown = (e) => {
  if (
    e.key.toLowerCase() === "k" &&
    (e.ctrlKey || e.metaKey) &&
    !e.shiftKey &&
    !e.altKey &&
    !e.isComposing &&
    !$("modal").open &&
    !$("discover").open &&
    document.activeElement !== $("query")
  ) {
    e.preventDefault()
    $("query").focus()
  }
}
let tab = "Gallery",
  engineFilter = "",
  filter = "",
  project = "",
  kind = "",
  reduced = false
const preference = matchMedia("(prefers-reduced-motion: reduce)")
const titles = { library: "UI library", motion: "Motion library" }
const descriptions = {
  wayfinding:
    "Explore site headers, workspace menus, guide navigation and step-by-step flows.",
  reports:
    "Read trends, plan capacity and compare periods with interactive reports and sample data.",
  forms:
    "Try field groups, validation and live summaries. All edits stay in the preview.",
  storefronts:
    "Explore product choices, basket totals and delivery estimates. No orders are placed.",
  landing:
    "Browse 24 complete landing pages and 96 individual sections for products, events, studios and places.",
  ...Object.fromEntries(
    sections
      .filter((s) =>
        ["wayfinding", "reports", "forms", "storefronts", "landing"].includes(
          s.id,
        ),
      )
      .flatMap((s) =>
        s.topics.map((t) => [
          t.id,
          "Compare five patterns in six projects. Select a pattern or explore one project at a time.",
        ]),
      ),
  ),
  cards: "Browse profiles, files and activity at a glance.",
  tables: "Read, compare and summarize data in compact reports.",
  feedback:
    "Explain changes, guide recovery and give empty screens a next step.",
  pickers: "Choose one option or combine multiple selections.",
  plans: "Compare tiers, billing options and feature limits.",
  stories: "Show customer outcomes through quotes and evidence.",
  features: "Explain a product through its capabilities and workflows.",
  faqs: "Answer common questions and guide readers to support.",
  library:
    "Browse components, page sections, motion and visual effects. Preview an example and copy its source.",
  components:
    "Interactive controls, form fields and data displays for application interfaces.",
  blocks:
    "Complete sections for landing pages, stores and application layouts.",
  applications:
    "Explore navigation, shopping, sign-in and reporting with local examples and sample data.",
  navigation:
    "Guide visitors through sites, workspaces, long pages and multi-step tasks.",
  ecommerce:
    "Compare products, configure a purchase and preview checkout or returns. No orders are placed.",
  authentication:
    "Explore sign-in and recovery screens with sample data. These UI demos do not authenticate users or send messages.",
  dashboards:
    "Explore sales, operations, project status and usage with sample datasets.",
  effects:
    "Lighting, textures, media treatments and backgrounds made with CSS and SVG.",
  motion: "Replay a sequence or drag a CSS timeline to inspect a single frame.",
  buttons:
    "Compare button styles, sizes and interactions, or customize a button in the playground.",
  inputs: "Explore labels, validation, selection controls and input feedback.",
  actions:
    "Try confirmation dialogs, toggles and actions with keyboard or pointer input.",
  data: "Compare ways to communicate activity, progress and details.",
  heroes:
    "Explore responsive introductions for editorial, product and marketing pages.",
}
let trackSection
window.addEventListener("scroll", () => trackSection?.(), { passive: true })
window.addEventListener("resize", () => trackSection?.())
// Category pages open with a small, deliberately varied selection per collection.
const picks = {
  buttons: ["primary", "format-bar", "follow"],
  inputs: ["prefix", "plan-choice", "budget-range"],
  actions: ["review", "export-format", "preview-theme"],
  data: ["chart", "donut", "tree"],
  heroes: ["ridge", "conference"],
  marketing: ["seat-price", "pass"],
  workspaces: ["asset-list", "ship"],
  footers: ["portfolio-footer", "support-footer"],
  navigation: ["studio-nav", "rail-nav"],
  ecommerce: ["lamp-color", "shipping-meter"],
  authentication: ["demo-login", "device-prompt"],
  dashboards: ["sales-view", "support-board"],
  loading: ["orbit", "ring-fill", "complete"],
  reveals: ["tracking", "underline", "trace"],
  gestures: ["send-fly", "bell-ring", "bounce"],
  transitions: ["wipe", "slide-over", "iris-open"],
  lighting: ["portal", "neon", "broadcast"],
  surfaces: ["stamp", "tape", "brushed"],
  media: ["cassette", "polaroid", "equalizer"],
  patterns: ["blueprint", "facets", "mist"],
}
for (const section of sections)
  for (const topic of section.topics)
    picks[topic.id] ??= Object.values(topic.groups)
      .slice(0, section.wide ? 2 : 3)
      .map(
        (items, i) =>
          items[
            topic.categoryName
              ? (section.topics.indexOf(topic) + i * 2) % items.length
              : 0
          ],
      )
const related = [
  ["navigation", "wayfinding"],
  ["forms", "brief-fields", "booking-fields"],
  ["reports", "dashboards"],
  ["ecommerce", "storefronts"],
  ["landing", "blocks"],
  ["cards", "workspaces"],
  ["feedback", "actions"],
  ["tables", "data"],
  ["pickers", "inputs"],
  ["plans", "marketing"],
  ["stories", "features", "heroes", "faqs"],
]
let showEvery = false
const previewWindow = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const scene = entry.target
      if (!scene.isConnected) continue
      scene.inView = entry.isIntersecting
      if (!scene.inView) {
        scene.querySelector("iframe")?.remove()
        continue
      }
      const r = scene.recipe
      const render = () => {
        if (scene.inView && scene.isConnected && !scene.querySelector("iframe"))
          scene.prepend(specimen(r))
      }
      if (r.source) render()
      else
        ensureTopic(r.topic)
          .then(render)
          .catch(() => {
            if (scene.isConnected)
              scene.title = "Open to retry loading this example."
          })
    }
  },
  { rootMargin: "550px 0px" },
)
function choices(root, options, active, select) {
  const row = document.createElement("div")
  row.className = "choices"
  for (const text of options) {
    const button = document.createElement("button")
    button.textContent = text
    button.setAttribute("aria-pressed", String(text === active))
    button.onclick = () => {
      if (text === active) return
      select(text)
      draw()
      Array.from(root.querySelectorAll("button"))
        .find((el) => el.textContent === text)
        ?.focus({ preventScroll: true })
    }
    row.append(button)
  }
  root.append(row)
}
function bar(dest, parent) {
  const root = $("tabs")
  if (parent?.id === "components" && !dest.standard) {
    choices(root, ["Gallery", "Grid", "States", "Playground"], tab, (v) => {
      tab = v
    })
  }
  if (parent?.wide || (parent?.id === "components" && dest.standard)) {
    choices(root, ["Gallery", "Grid"], tab, (v) => {
      tab = v
    })
  }
  if (dest.category) {
    const family = parent || dest
    root.innerHTML = [{ id: family.id, title: "All" }, ...family.topics]
      .map(
        (t) =>
          '<a href="#' +
          t.id +
          '" ' +
          (t.id === dest.id ? 'aria-current="page"' : "") +
          ">" +
          t.title +
          "</a>",
      )
      .join("")
  }
}
function loadError() {
  $("load-error").textContent = "Could not load examples. "
  const reload = document.createElement("button")
  reload.textContent = "Reload library"
  reload.onclick = () => location.reload()
  $("load-error").append(reload)
}
async function draw() {
  $("load-error").replaceChildren()
  const request = ++generation
  opening++
  trackSection = undefined
  previewWindow.disconnect()
  const dest = current()
  const parent = sections.find((s) => s.topics.includes(dest))
  const query = $("query").value.trim().toLowerCase()
  const active = Object.values(selected).flat().length
  const globalSearch = Boolean(query)
  const directory = dest.id === "library" && !query && !active
  const family = parent || dest
  const motion = family.id === "motion" && !query
  const still = reduced || preference.matches
  const designing =
    !query &&
    parent?.id === "components" &&
    !dest.standard &&
    ["States", "Playground"].includes(tab)
  const appearance = theme ? theme === "dark" : motion && motionDefault
  document.documentElement.classList.toggle("dark", appearance)
  Array.from($("phone").children).forEach((el, i) => {
    if (i === (query ? 1 : dest.id === "saved" ? 2 : 0))
      el.setAttribute("aria-current", "page")
    else el.removeAttribute("aria-current")
  })
  document.documentElement.classList.toggle("cinema", motion)
  $("theme").setAttribute("aria-pressed", String(appearance))
  $("library").className =
    "wrap " + (directory ? "directory " : "") + (query ? "results" : family.id)
  $("library").dataset.topic = parent ? dest.id : ""
  $("allLink").hidden = !directory
  $("design").hidden = designing
  $("toggle").hidden = designing
  if (designing) $("filters").hidden = true
  $("toggle").setAttribute("aria-expanded", String(!$("filters").hidden))
  $("toggle").innerHTML =
    icon("filter") + "Filters" + (active ? " (" + active + ")" : "")
  updateCounts()
  const root = $("grid"),
    tabs = $("tabs"),
    options = $("options")
  root.replaceChildren()
  tabs.replaceChildren()
  options.replaceChildren()
  $("trail").innerHTML =
    (!directory ? '<a href="#library">Library</a>' : "") +
    (parent && !query
      ? ' / <a href="#' + parent.id + '">' + parent.title + "</a>"
      : "") +
    (active || query
      ? '<button id="clearSearch">Clear search and filters</button>'
      : "")
  if ($("clearSearch")) $("clearSearch").onclick = () => reset(false)
  $("heading").textContent = query
    ? "Search results"
    : titles[dest.id] || dest.title
  document.title = $("heading").textContent + " · WebMotionLab"
  $("intro").hidden = query !== "" || designing || !descriptions[dest.id]
  $("intro").textContent = descriptions[dest.id] || ""
  const links = related.find((ids) => ids.includes(dest.id))
  $("related").hidden = Boolean(query || designing || !links)
  $("related").innerHTML = links
    ? "Related " +
      destinations
        .filter((d) => links.includes(d.id) && d !== dest)
        .map((d) => '<a href="#' + d.id + '">' + d.title + "</a>")
        .join(" ")
    : ""
  if (directory)
    $("intro").textContent =
      records.length.toLocaleString("en-US") +
      " examples across " +
      sections.flatMap((s) => s.topics).length +
      " collections. Preview, customize and copy the source."
  $("count").hidden = designing || directory
  if (!query) bar(dest, parent)
  if (designing) {
    if (tab === "States") matrix(root, dest.id)
    else playground(root, dest.id, copy)
    return
  }
  const facets = sorted.filter(matchesFilters)
  const words = query.split(/\s+/)
  let results = facets.filter((r) => {
    if (!globalSearch) return matches(r, dest)
    const haystack = [
      r.title,
      r.description,
      r.category,
      r.section.title,
      r.topic.title,
      r.intent,
      r.group,
      r.id.replaceAll("-", " "),
      r.engine,
      ...specs(r).Technology,
    ]
      .join(" ")
      .toLowerCase()
    return words.every((word) => haystack.includes(word))
  })
  if (query) {
    choices(
      tabs,
      ["All results", "Collections", "Examples"],
      kind || "All results",
      (v) => (kind = v),
    )
    const topics = sections
      .flatMap((s) => s.topics)
      .filter((t) => results.some((r) => r.topic === t))
    if (kind !== "Examples" && topics.length) {
      const row = document.createElement("div")
      row.className = "found"
      for (const topic of topics) {
        const a = document.createElement("a")
        a.href = "#" + topic.id
        a.innerHTML = topic.title + " <span>→</span>"

        row.append(a)
      }
      root.innerHTML = "<h2>Collections</h2>"
      root.append(row)
    }
    if (kind === "Collections" && topics.length) {
      $("count").textContent = topics.length
      return
    }
    if (results.length)
      root.insertAdjacentHTML("beforeend", "<h2>Examples</h2>")
  }
  const engine = (r) =>
    r.engine || (r.tech === "JavaScript" ? "Web Animations" : "CSS")
  if (motion && engineFilter)
    results = results.filter((r) => engine(r) === engineFilter)
  const curated = !query && dest.category && !engineFilter && !active
  if (curated)
    choices(
      options,
      ["Highlights", "All examples"],
      showEvery ? "All examples" : "Highlights",
      (value) => (showEvery = value === "All examples"),
    )
  if (!query && dest.groups) {
    if (dest.categoryName) {
      const label = document.createElement("label")
      label.className = "project-choice"
      label.textContent = "Project"
      const field = document.createElement("select")
      field.add(new Option("All projects", ""))
      const allProjects = [
        ...new Set(
          sorted.filter((r) => r.topic === dest).map((r) => r.project),
        ),
      ]
      for (const name of allProjects) field.add(new Option(name, name))
      field.value = project
      field.onchange = () => {
        project = field.value
        draw()
        document
          .querySelector(".project-choice select")
          ?.focus({ preventScroll: true })
      }
      label.append(field)
      options.append(label)
      if (project) results = results.filter((r) => r.project === project)
    }
    const choicesById = dest.groups
    choices(
      options,
      ["All", ...Object.keys(choicesById)],
      filter || "All",
      (v) => (filter = v === "All" ? "" : v),
    )
    const groupRow = options.lastChild
    groupRow.classList.add("groupFilters")
    for (const button of groupRow.children) {
      const name = button.textContent
      const count = results.filter(
        (r) => name === "All" || r.group === name,
      ).length
      button.dataset.count = count
      button.setAttribute("aria-label", name + " (" + count + ")")
    }
    if (filter) results = results.filter((r) => r.group === filter)
  }
  if (motion) {
    choices(
      options,
      [
        "All engines",
        ...new Set(sorted.filter((r) => matches(r, dest)).map(engine)),
      ],
      engineFilter || "All engines",
      (v) => (engineFilter = v === "All engines" ? "" : v),
    )
    const label = document.createElement("label")
    label.innerHTML = '<input type="checkbox"> Reduced motion'
    const box = label.firstChild
    box.checked = still
    box.disabled = preference.matches
    box.onchange = () => {
      reduced = box.checked
      draw()
      options.querySelector("input").focus()
    }
    const replay = document.createElement("button")
    replay.textContent = "↻ Replay all"
    replay.className = "outline"
    replay.disabled = still || !results.length
    replay.onclick = () =>
      root.querySelectorAll(".transport button").forEach((b) => b.click())
    options.append(label, replay)
  }
  const total = results.length
  if (curated && !showEvery) {
    results = dest.topics.flatMap((t) =>
      picks[t.id].map((id) => sorted.find((r) => r.id === id && r.topic === t)),
    )
  }
  $("count").textContent =
    results.length === total ? total : `${results.length} of ${total}`
  if (directory) {
    const links = document.createElement("nav")
    links.className = "section-index"
    links.setAttribute("aria-label", "Browse by category")
    for (const section of sections) {
      const link = document.createElement("a")
      link.href = "#" + section.id
      link.innerHTML = icon(section.category) + section.title
      links.append(link)
    }
    root.append(links)
    for (const section of sections) {
      const shelf = document.createElement("section")
      shelf.className = "shelf"
      shelf.innerHTML =
        '<h2><a href="#' +
        section.id +
        '">' +
        section.title +
        '</a><a class="view" aria-label="View all ' +
        section.title +
        '" href="#' +
        section.id +
        '">View all →</a></h2><div class="tiles"></div>'
      for (const topic of section.topics) {
        const first = sorted.find(
          (r) => r.id === (picks[topic.id]?.[0] || topic.items[0]),
        )
        const link = tile(topic, first, topic.items.length)
        if (first.group === "Complete page") link.classList.add("page-card")
        shelf.lastChild.append(link)
        if (link.firstChild.recipe) previewWindow.observe(link.firstChild)
      }
      root.append(shelf)
    }
    return
  }
  if (!results.length) {
    root.innerHTML =
      '<div class="empty">' +
      (!query && dest.id === "saved" && !saved.size
        ? "Use the bookmark icon on any example to save it here."
        : "No matches.") +
      " <button>Show all examples</button></div>"
    root.querySelector("button").onclick = () => reset(true)
    return
  }
  const live =
    !query && tab === "Gallery" && (parent?.id === "components" || parent?.wide)
  const deferred = (live || motion) && results.some((r) => !r.source)
  if (deferred) {
    root.innerHTML = '<p role="status">Loading examples…</p>'
    try {
      await Promise.all(
        [...new Set(results.map((r) => r.topic))].map(ensureTopic),
      )
    } catch {
      if (request === generation) {
        root.replaceChildren()
        loadError()
      }
      return
    }
    // Only resume this render. Rebuilding the toolbar would discard focus
    // and invalidate any modal requested while the gallery was loading.
    if (request !== generation) return
    root.replaceChildren()
  }
  const cards = document.createElement("div")
  cards.className = live ? "gallery" : "cards"
  if (!query && family.wide) cards.classList.add("large")
  if (live) {
    const index = document.createElement("div")
    index.className = "anchors"
    index.innerHTML = "<strong>On this page</strong>"
    const picker = document.createElement("select")
    picker.setAttribute("aria-label", "Jump to example")
    picker.add(new Option("On this page…", ""))
    picker.onchange = () => {
      if (!picker.value) return
      const id = picker.value
      picker.selectedIndex = 0
      jumpTo(id)
    }
    index.append(picker)
    function jumpTo(id) {
      const hash = "#" + dest.id + "/" + id
      if (location.hash !== hash) history.pushState(null, "", hash)
      followExample()
    }
    let lastGroup, groupOptions
    results.forEach((r) => {
      if (lastGroup !== r.group) {
        lastGroup = r.group
        groupOptions = document.createElement("optgroup")
        groupOptions.label = lastGroup
        picker.append(groupOptions)
        const caption = document.createElement("small")
        caption.textContent = lastGroup
        index.append(caption)
      }
      groupOptions.append(new Option(r.title, r.id))
      const button = document.createElement("button")
      button.textContent = r.title
      button.dataset.target = r.id
      button.onclick = () => jumpTo(r.id)
      index.append(button)
    })
    cards.append(index)
  }
  const list = live ? document.createElement("div") : cards
  if (live) {
    list.className = "examples"
    cards.append(list)
  }
  let lastTopic, previousGroup
  for (const r of results) {
    if (
      !query &&
      (dest.category || dest.id === "all" || dest.id === "saved") &&
      r.topic !== lastTopic
    ) {
      lastTopic = r.topic
      const title = document.createElement("h2")
      title.className = "subheading"
      title.innerHTML =
        '<a href="#' +
        r.topic.id +
        '">' +
        r.topic.title +
        " <span>" +
        (curated && !showEvery
          ? "View all " + r.topic.items.length + " "
          : "") +
        "→</span></a>"
      cards.append(title)
    }
    if (!query && dest.groups && !filter && previousGroup !== r.group) {
      previousGroup = r.group
      const label = document.createElement("div")
      label.className = "groupLabel"
      label.textContent = r.group
      list.append(label)
    }
    const el = live ? example(r) : card(r, motion)
    if (motion) motionPlayer(el, r, still)
    list.append(el)
  }
  root.append(cards)
  if (live) {
    const anchors = cards.querySelectorAll(".anchors button")
    const mark = (id) =>
      anchors.forEach((el) => {
        if (el.dataset.target === id)
          el.setAttribute("aria-current", "location")
        else el.removeAttribute("aria-current")
      })
    const rows = [...cards.querySelectorAll(".example")]
    let active
    trackSection = () => {
      if (!anchors[0]?.offsetWidth) return
      const end =
        scrollY + innerHeight >= document.documentElement.scrollHeight - 2
      const focus = cards.querySelector(".exampleTitle h2:focus")
      const bounds = focus?.getBoundingClientRect()
      const focused = bounds && bounds.top >= 65 && bounds.bottom <= innerHeight
      const row = focused
        ? focus.closest(".example")
        : end && scrollY > 0
          ? rows.at(-1)
          : rows.find((el) => el.getBoundingClientRect().bottom > 100) ||
            rows[0]
      if (active !== row) {
        active = row
        mark(row.dataset.id)
        const button = cards.querySelector(".anchors [aria-current]")
        const parent = button.parentElement
        const rect = button.getBoundingClientRect(),
          box = parent.getBoundingClientRect()
        if (rect.top < box.top || rect.bottom > box.bottom)
          parent.scrollTop += rect.top - box.top - 48
      }
    }
    trackSection()
  }
  if (
    deferred &&
    [document.body, $("heading")].includes(document.activeElement)
  )
    followExample()
}
function formatsFor(r) {
  return [
    r.tech,
    "Tailwind",
    "React",
    "Vue",
    "TypeScript",
    "Full page",
    ...r.formats.map((v) =>
      ["Vue", "React"].includes(v) ? v + " binding" : v,
    ),
  ]
}
function example(r) {
  const row = document.createElement("article")
  row.dataset.id = r.id
  row.className = "example"
  const find = (s) => row.querySelector(s)
  const block = r.section.wide
  const sizes = [
    ["desktop", "Full width", "100%"],
    ["tablet", "Tablet", "640px"],
    ["phone", "Phone", "375px"],
  ]
  const formats = formatsFor(r)
  row.innerHTML = `
 <div class="exampleTitle"><h2 tabindex="-1">${r.title}</h2><a class="permalink" href="#${r.topic.id}/${r.id}" title="Link to ${r.title}" aria-label="Link to ${r.title}">${icon("link")}</a></div>
 <p>${r.description}</p>
 <div class="exampleFrame">
 <div class="exampleBar">
  <button class="inlinePreview" aria-pressed="true">Preview</button>
  <button class="inlineCode" aria-pressed="false">Code</button>
  <button class="inlineTune" aria-label="Customize ${r.title}" title="Customize">${icon("filter")}<span>Customize</span></button>
  <span class="grow"></span>
  <div class="sizes" role="group" aria-label="Preview width">
    ${sizes.map(([pic, name, width], i) => '<button class="icon" data-size="' + width + '" aria-label="' + name + '" title="' + name + '" aria-pressed="' + (i === 0) + '">' + icon(pic) + "</button>").join("")}
  </div>
  <select hidden aria-label="Code format">${formats.map((v) => "<option>" + v + "</option>").join("")}</select>
  <button class="icon open" title="Preview and installation" aria-label="Open ${r.title} and installation details">${icon("expand")}</button>
  <button class="icon save" title="Save example" aria-label="Save ${r.title}">${icon("Saved")}</button>
  <button class="quickcopy" title="Copy code" aria-label="Copy ${r.title}">${icon("copy")}<span>Copy</span></button>
 </div>
 <div class="demo"></div><p class="hint" hidden></p><pre hidden tabindex="0"><code></code></pre>
 <output></output>
 </div>`
  row.setAttribute("aria-label", r.title)
  const frame = specimen(r, true)
  frame.onload = () => {
    const doc = frame.contentDocument
    if (!doc?.body) return
    const minimum = block
      ? r.topic.id === "heroes"
        ? 360
        : 248
      : doc.querySelector("dialog")
        ? 230
        : 152
    const resize = () => {
      frame.style.height = Math.max(minimum, doc.body.scrollHeight) + "px"
    }
    doc.body.style.minHeight = minimum + "px"
    if (!block) {
      doc.body.style.paddingBlock = "18px"
      if (supportsPreviewTheme() && !frame.dataset.design)
        doc.body.style.background = "transparent"
    }
    // Resolve viewport-height heroes against a stable height while the iframe grows.
    if (r.topic.id === "heroes")
      doc
        .querySelector("body > header")
        ?.style.setProperty("min-height", minimum + "px")
    const observer = new frame.contentWindow.ResizeObserver(resize)
    observer.observe(doc.body)
    frame.contentWindow.addEventListener(
      "pagehide",
      () => observer.disconnect(),
      { once: true },
    )
    resize()
    frame.dataset.ready = "true"
  }
  find(".demo").append(frame)
  const format = find("select"),
    source = find("code"),
    output = find("output")
  function updateSource() {
    source.textContent = sourceFor(r, format.value, variants, settings(r.id))
    find(".hint").textContent = [
      placementNote(r, format.value),
      copyHint(format.value, settings(r.id)),
    ]
      .filter(Boolean)
      .join(" ")
    output.textContent = ""
  }
  row.refreshSource = updateSource
  find(".inlineTune").onclick = () => show(r, false, format.value, true)
  format.onchange = updateSource
  updateSource()
  const modes = [find(".inlinePreview"), find(".inlineCode")]
  function view(code) {
    find("pre").hidden = !code
    find(".hint").hidden = !code
    format.hidden = !code
    find(".demo").hidden = code
    find(".sizes").hidden = code
    modes.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(Boolean(i) === code)),
    )
    output.textContent = ""
    if (!code) {
      format.selectedIndex = 0
      updateSource()
    }
  }
  modes.forEach(
    (b, i) =>
      (b.onclick = () => {
        if (b.getAttribute("aria-pressed") === "false") view(Boolean(i))
      }),
  )
  const devices = row.querySelectorAll("[data-size]")
  for (const button of devices)
    button.onclick = () => {
      frame.style.width = button.dataset.size
      find(".demo").classList.toggle("inset", button !== devices[0])
      for (const other of devices)
        other.setAttribute("aria-pressed", String(other === button))
    }
  find(".quickcopy").onclick = async () => {
    await copy(find(".quickcopy"), source, output)
    if (!find("pre").hidden && !find(".demo").hidden) {
      const message = output.textContent
      view(true)
      output.textContent = message
    }
  }
  find(".open").onclick = () =>
    show(r, !format.hidden, format.hidden ? undefined : format.value)
  connectSave(find(".save"), r)
  return row
}
function connectSave(save, r) {
  save.setAttribute("aria-pressed", String(saved.has(r.id)))
  save.onclick = () => {
    saved.has(r.id) ? saved.delete(r.id) : saved.add(r.id)
    persist("saved", [...saved])
    if (current().id === "saved" && !$("query").value.trim()) {
      draw()
      $("heading").focus()
    } else {
      save.setAttribute("aria-pressed", String(saved.has(r.id)))
      updateCounts()
    }
  }
}
function card(r, motion) {
  let a = document.createElement("article")
  a.className = "card"
  a.dataset.id = r.id
  a.dataset.topic = r.topic.id
  if (r.group === "Complete page") a.classList.add("page-card")
  if (r.section.id === "applications" || r.topic.standard)
    a.classList.add("application")
  a.innerHTML =
    '<div class="scene" style="--scene:' +
    r.color +
    '"><button class="cover" tabindex="-1" aria-label="Preview ' +
    r.title +
    '"></button></div><div class="meta"><button>' +
    r.title +
    "<small>" +
    (current().items && !$("query").value.trim() ? r.group : r.topic.title) +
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
  const scene = a.querySelector(".scene")
  if (motion) scene.prepend(specimen(r))
  else {
    scene.recipe = r
    previewWindow.observe(scene)
  }
  let [cover, open, code, save] = a.querySelectorAll("button")
  cover.onclick = open.onclick = () => show(r)
  code.onclick = () => show(r, true)
  connectSave(save, r)
  return a
}
preference.addEventListener("change", () => {
  if (document.documentElement.classList.contains("cinema")) draw()
})
$("theme").onclick = () => {
  theme = siteTheme() === "dark" ? "light" : "dark"
  persist("theme", theme)
  document.documentElement.classList.toggle("dark", theme === "dark")
  $("theme").setAttribute("aria-pressed", String(theme === "dark"))
  document.querySelectorAll("iframe").forEach(syncFrame)
  syncPlaygrounds()
}
$("close").onclick = () => $("modal").close()
$("modal").onclose = () => {
  if (!$("modal").open) $("detail").replaceChildren()
}
const git = "https://github.com/webmotionlab/"
const versions = { motion: "12.43.0", gsap: "3.15.1", animejs: "4.5.0" }
$("design").onclick = () =>
  show(
    sorted.find((r) => r.id === "primary"),
    false,
    undefined,
    true,
    true,
  )
function show(
  r,
  focusCode = false,
  inlineFormat,
  customize = false,
  globalOnly = false,
) {
  $("load-error").replaceChildren()
  const ticket = ++opening
  if (!r.source) {
    ensureTopic(r.topic)
      .then(() => {
        if (ticket === opening)
          show(r, focusCode, inlineFormat, customize, globalOnly)
      })
      .catch(() => {
        if (ticket === opening) loadError()
      })
    return
  }
  $("modal-title").textContent = r.title
  const options = formatsFor(r)
  $("detail").innerHTML = `<p>${r.description}</p>
 <div class="design-layout">
 <div class="viewer">
 <div class="tools"><label>Preview width<select id="width"><option value="100%">Fluid</option><option value="320px">320 px</option><option value="600px">600 px</option></select></label>
 <label>Palette<select id="palette"><option value="">Site theme</option><option value="light">Light (original)</option><option value="dark">Dark</option><option value="inverted">Inverted</option></select></label>
 <label>Presentation<select id="mode"><option>Live</option><option>Static</option></select></label>
 <button class="outline" id="replay">Restart</button>
 <button class="outline" id="customize" aria-controls="tune" aria-expanded="${customize}">Customize</button></div>
 <div class="stage"><iframe id="preview" title="${r.title} interactive preview"></iframe></div>
 </div>
 <div id="tune" class="tune" ${customize ? "" : "hidden"}></div>
 <div class="export">
 <p><span id="timing">${r.timing}</span>. Preview runs the web version. Static mode disables motion triggers. Use Tab to reach controls and the native activation keys. Decorative artwork needs no input.</p>
 <div class="bottom"><select id="format" aria-label="Source format">${options.map((x) => "<option>" + x + "</option>").join("")}</select>
 <button class="primary" id="copy">Copy code</button></div>
 <p id="note"></p><pre tabindex="0"><code id="source"></code></pre><output id="feedback"></output>
 <p>Original example · MIT · v0.1.0 · <a id="origin" target="_blank" rel="noopener">Source &amp; installation ↗</a></p></div></div>`
  if (!globalOnly) discover(r, $("detail"))
  if (!globalOnly)
    editor($("detail").querySelector(".export"), r, variants, () => getStyle())
  const frame = $("preview")
  watchFrame(frame)
  if (!supportsPreviewTheme()) {
    $("palette").querySelector('[value="dark"]').remove()
    $("palette").querySelector('[value="light"]').remove()
    $("palette").options[0].text = "Original"
  }
  $("palette").onchange = () => {
    const palette = $("palette").value
    frame.dataset.scheme = palette === "inverted" ? "light" : palette
    frame.style.filter =
      palette === "inverted" ? "invert(1) hue-rotate(180deg)" : ""
    syncFrame(frame)
  }
  $("width").onchange = () => ($("preview").style.width = $("width").value)
  if (r.section.wide || r.topic.standard) frame.classList.add("large-demo")
  if (r.group === "Complete page") frame.classList.add("page-demo")
  $("customize").hidden = globalOnly
  $("customize").onclick = () => {
    $("tune").hidden = !$("tune").hidden
    $("customize").setAttribute("aria-expanded", String(!$("tune").hidden))
    if (!$("tune").hidden && matchMedia("(max-width:800px)").matches)
      $("tune").scrollIntoView({ block: "nearest" })
  }
  let refreshAll = false,
    edited = false
  const getStyle = designPanel(
    $("tune"),
    r,
    (_, saved) => {
      refreshAll ||= saved
      edited ||= !globalOnly
      $("replay").click()
      format()
    },
    globalOnly,
  )
  $("modal").addEventListener(
    "close",
    () => {
      if (refreshAll || (edited && r.category === "Motion")) draw()
      else if (edited) {
        for (const f of document.querySelectorAll("#grid iframe")) {
          if (f.recipe?.id !== r.id) continue
          f.dataset.design = settings(r.id).scheme || ""
          f.srcdoc = preview(r, !f.live)
        }
        document
          .querySelector('[data-id="' + r.id + '"].example')
          ?.refreshSource()
      }
    },
    { once: true },
  )
  $("mode").onchange = $("replay").onclick = () => {
    frame.dataset.design = getStyle().scheme || ""
    $("palette").disabled = Boolean(frame.dataset.design)
    if (frame.dataset.design) {
      $("palette").value = ""
      $("palette").onchange()
    }
    frame.srcdoc = preview(r, $("mode").value === "Static", getStyle())
  }
  if (reduced && r.category === "Motion") $("mode").value = "Static"
  $("replay").click()
  const lib = r.category === "Motion" ? "motion" : "elements"
  let revision = 0
  function format() {
    revision++
    $("timing").textContent =
      supportsTiming(r) && (getStyle().duration || getStyle().easing)
        ? [
            getStyle().duration
              ? getStyle().duration + " ms"
              : "Original duration",
            getStyle().easing,
          ]
            .filter(Boolean)
            .join(" · ")
        : r.timing
    $("copy").textContent = "Copy code"
    const v = $("format").value
    const fw =
      (r.formats.includes(v) && !["React", "Vue"].includes(v)) ||
      v.endsWith(" binding")
    const repo = !fw ? lib : v.endsWith(" binding") ? "bindings" : "laravel"
    $("origin").href = git + repo
    $("source").textContent = sourceFor(r, v, variants, getStyle())
    $("note").textContent =
      {
        "React binding":
          "TSX module · React 19 + Motion 12 · use " +
          (r.id === "save" ? "SaveButton" : "Disclosure"),
        "Vue binding":
          "TS module · Vue 3 + motion-v 1 · use " +
          (r.id === "save" ? "SaveButton" : "Disclosure"),
        Blade: "Blade view · Laravel 13 · pass label and default slot.",
        Livewire:
          "Livewire 4 view · requires the Preferences class and provider in the Laravel repo.",
        TypeScript: $("source").textContent.startsWith("import")
          ? "Document generator · install the local package first. "
          : "Standalone TypeScript document string.",
        "Full page": "Save as index.html.",
      }[v] ||
      (v === r.tech
        ? "Paste into an existing page with CSS @scope support. "
        : "")
    if (placementNote(r, v)) $("note").textContent += " " + placementNote(r, v)
    $("note").textContent += " " + copyHint(v, getStyle())
    if (v.endsWith(" binding"))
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
    inlineFormat ||
    selected.Technology?.find((x) => options.includes(x)) ||
    r.tech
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
  opening++
  $("modal-title").textContent = "Using the library"
  $("detail").innerHTML =
    `<p>Choose a collection in the sidebar or Browse menu. All examples opens the full grid. Use the link next to an example title to share it. Preview width buttons simulate narrower screens. Open the expanded preview for setup requirements. Filter the new collections by project and pattern, or open Landing pages for full sites and sections. Forms and store examples use local sample data. This library accepts no submissions. Components include live galleries, state comparisons and a playground. Search across the whole library from any page. Choose a section to share its link. Open a sample to play with it. Restart restores the initial state. Bookmark examples in this browser, or press Ctrl+K or ⌘K to search.</p>
 <h3>From preview to project</h3><ol><li>Paste HTML/CSS or JavaScript into your page. The snippet uses CSS @scope to keep styles local. Choose Full page for a standalone document. Named engines need a module bundler.</li><li>For TypeScript, build a document with the recipe package. Render it in an isolated frame to keep the sample styles local.</li><li>Choose Tailwind to combine v4 utilities with scoped styles, React for JSX or Vue for a single-file component. Customize changes this example. Save as library defaults reuses style choices on this device. The separate package bindings keep their own API and styling. Blade provides disclosure. The digest form includes a Livewire implementation.</li></ol>
 <h3>Matching your theme</h3><p>Copied components inherit CSS <code>color-scheme</code>. A nearby <code>.dark</code>, <code>.light</code>, <code>data-theme</code> or <code>data-bs-theme</code> set to light or dark takes priority. For a custom theme switch, set <code>color-scheme: dark</code> or <code>color-scheme: light</code> on the component’s parent. Full pages follow your device by default. Frames have their own document, so set the theme inside the frame.</p>
 <h3>Installation and updates</h3>${["elements", "motion", "bindings", "laravel", "catalog"].map((x) => '<p><a href="' + git + x + '">' + x + " ↗</a></p>").join("")}`
  $("modal").showModal()
}
draw()
revealCurrent()
followExample()
