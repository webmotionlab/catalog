import { canvasColors } from "./copy-source.js"
import { settings, editedDocument, designCss } from "./design.js"
import { themedDocument, watchFrame } from "./preview-theme.js"

// Trusted package documents only. Each demo owns its iframe lifecycle.
export function preview(r, still = false, t = settings(r.id)) {
  let html = still ? r.still : r.source
  if (r.engine)
    html = html.replace(
      'from "' + r.engine + '"',
      'from "/engines/' + r.engine + '.js"',
    )
  const doc = themedDocument(editedDocument(html, t), r.id)
  const styles = designCss(t, r)
  const css = styles ? canvasColors(r) + styles : ""
  return css
    ? doc.replace(
        "</style>",
        () => "</style><style data-design>" + css + "</style>",
      )
    : doc
}

export function specimen(r, live = false) {
  const frame = document.createElement("iframe")
  watchFrame(frame)
  frame.recipe = r
  frame.live = live
  frame.dataset.design = settings(r.id).scheme || ""
  frame.title = r.title
  if (!live) {
    frame.inert = true
    frame.setAttribute("aria-hidden", "true")
    frame.tabIndex = -1
    frame.loading = "lazy"
  }
  frame.srcdoc = preview(r, !live)
  return frame
}

const thumbs = {
  buttons:
    "<b>Create project &nbsp; →</b><b>↗ &nbsp; Share link</b><b>Cancel</b>",
  inputs:
    "<strong>Email address</strong><span>✉ &nbsp; alex@example.com</span>",
  actions:
    "<section><strong>Confirm action</strong><p>Keep these edits?</p><span>Cancel</span> <b>Save</b></section>",
  data:
    "<section><strong>Weekly activity</strong><div>" +
    [38, 66, 33, 76, 45, 95, 59]
      .map((n) => '<i style="height:' + n + '%"></i>')
      .join("") +
    "</div></section>",
  marketing:
    "<section><strong>Free</strong><b>$0</b><span>Get started</span></section><section><strong>Pro</strong><b>$19</b><span>Upgrade</span></section>",
  workspaces:
    "<section><strong>To do</strong><b>Wireframe</b><b>Review</b></section><section><strong>Done</strong><b>Brief</b></section>",
  footers:
    "<strong>/// &nbsp;Forma</strong><div>Studio<br>About<br>Contact</div><div>Work<br>Branding<br>Motion</div>",
}
export function tile(topic, record, count) {
  const a = document.createElement("a")
  a.className = "tile"
  a.href = "#" + topic.id
  const image = document.createElement("div")
  image.setAttribute("aria-hidden", "true")
  image.className = "thumb thumb-" + topic.id
  if (record.section.id === "applications" || topic.standard)
    image.classList.add("application-thumb")
  if (thumbs[topic.id] && !designCss(settings(record.id)))
    image.innerHTML = thumbs[topic.id]
  else image.append(specimen(record))
  const name = document.createElement("strong")
  name.textContent = topic.title
  const number = document.createElement("small")
  number.textContent = count + " examples"
  const summary = document.createElement("span")
  summary.className = "summary"
  summary.textContent = Object.keys(topic.groups).join(" · ")
  a.append(image, name, number, summary)
  return a
}

// CSS keyframes are seekable. Engine-backed buttons replay their own click handler.
export function motionPlayer(article, r, still) {
  const frame = article.querySelector("iframe")
  const bar = document.createElement("div")
  bar.className = "transport"
  const replay = document.createElement("button")
  replay.setAttribute("aria-label", "Replay " + r.title)
  replay.textContent = "↻"
  const timeline = document.createElement("input")
  timeline.type = "range"
  timeline.value = "0"
  timeline.setAttribute("aria-label", "Seek " + r.title)
  const time = document.createElement("small")
  const interactive = r.tech === "JavaScript"
  bar.append(replay)
  if (!interactive) bar.append(timeline)
  bar.append(time)
  article.append(bar)
  let tracks = [],
    duration = 0,
    raf,
    run = 0
  function position(now) {
    timeline.value = String((100 * now) / duration)
    time.textContent =
      (now / 1000).toFixed(1) + " / " + (duration / 1000).toFixed(1) + "s"
  }
  function tick() {
    if (!frame.isConnected) return
    const t = Math.min(
      duration,
      Math.max(...tracks.map((a) => a.currentTime || 0)),
    )
    position(t)
    if (t < duration && tracks.some((a) => a.playState === "running"))
      raf = requestAnimationFrame(tick)
  }
  function start() {
    if (still) return
    cancelAnimationFrame(raf)
    const generation = ++run
    frame.loading = "eager"
    frame.onload = () => {
      if (!frame.isConnected || run !== generation) return
      const doc = frame.contentDocument
      if (interactive) {
        doc.querySelector("button")?.click()
        return
      }
      tracks = doc.getAnimations()
      if (!tracks.length) return
      duration = Math.max(
        ...tracks.map((t) => t.effect.getComputedTiming().endTime),
      )
      timeline.disabled = false
      tick()
    }
    frame.srcdoc = preview(r)
  }
  replay.disabled = timeline.disabled = true
  time.textContent = still
    ? "Static"
    : interactive
      ? "Press · " + Number(settings(r.id).duration || 480) / 1000 + "s"
      : "Ready"
  if (!still) {
    replay.disabled = false
    timeline.oninput = () => {
      cancelAnimationFrame(raf)
      const t = (Number(timeline.value) * duration) / 100
      for (const a of tracks) {
        a.pause()
        a.currentTime = Math.min(t, a.effect.getComputedTiming().endTime)
      }
      position(t)
    }
    replay.onclick = start
    if (!interactive) start()
  }
}

export async function copy(button, code, status) {
  const text = code.textContent
  const valid = () => button.isConnected && code.textContent === text
  button.disabled = true
  try {
    await navigator.clipboard.writeText(text)
    if (valid()) status.textContent = "Copied"
  } catch {
    if (!valid()) return
    status.textContent = "Clipboard unavailable. Copy the selected text."
    code.closest("pre").hidden = false
    code.closest("pre").focus()
    window.getSelection()?.selectAllChildren(code)
  } finally {
    button.disabled = false
  }
}
