import { sorted, ensureTopic } from "./sources.js"
import { specimen } from "./previews.js"
import "./discovery.css"
const byId = new Map(sorted.map((r) => [r.id, r]))
const styles = {
  Minimal: ["Still Hours", "Moss Office", "North Bench"],
  Editorial: ["Letter Days", "Orchard Books", "Paper Assembly"],
  SaaS: ["Relay Notes", "Frame Index", "Flow Map", "Patch Log"],
  Luxury: ["Kiln Partners", "Fern House", "Ochre Cafe"],
  Playful: ["Night Circuit", "Orbit Bureau", "Prism Hall"],
}
function node(tag, text, cls) {
  const el = document.createElement(tag)
  if (text) el.textContent = text
  if (cls) el.className = cls
  return el
}
function button(title, fn) {
  const b = node("button", title, "outline")
  b.type = "button"
  b.onclick = fn
  return b
}
export function discovery(read, write, show, reduce) {
  const valid = (a) =>
    Array.isArray(a) ? [...new Set(a.filter((id) => byId.has(id)))] : []
  let history = valid(read("recent")).slice(0, 40)
  const pairs = read("boards")
  const boards = new Map(
    (Array.isArray(pairs) ? pairs : [])
      .filter((p) => Array.isArray(p) && typeof p[0] === "string")
      .map(([name, ids]) => [name, valid(ids)]),
  )
  const save = () => write("boards", [...boards])
  const dialog = node("dialog")
  dialog.id = "discover"
  dialog.setAttribute("aria-label", "Discover examples")
  document.body.append(dialog)
  const trigger = document.querySelector("#discoverOpen")
  const selection = valid(read("comparison")).slice(0, 2)
  const compareLabel = () => "Compare (" + selection.length + "/2)"
  let serial = 0,
    refreshTools = () => {}
  function browse(key = "Minimal", board = false, target = null) {
    const ticket = ++serial
    dialog.replaceChildren()
    const bar = node("div", null, "discoverBar")
    const heading = node("h2", target ? "Organize " + target.title : "Discover")
    heading.tabIndex = -1
    bar.append(
      heading,
      button("Close", () => dialog.close()),
    )
    dialog.append(bar)
    const tabs = node("div", null, "discoverTabs")
    const list = node("div", null, "discoverList")
    const status = node("p")
    status.setAttribute("role", "status")
    function tab(label, active, fn) {
      const b = button(label, fn)
      b.setAttribute("aria-pressed", active)
      tabs.append(b)
    }
    const compare = key === "Compare" && !board
    for (const name of [
      ...Object.keys(styles),
      "Recently added",
      "Recently viewed",
      "Compare",
    ]) {
      tab(
        name === "Compare" ? compareLabel() : name,
        !board && key === name,
        () => browse(name),
      )
    }
    if (!target) dialog.append(tabs)
    const folders = node("div", null, "discoverTabs")
    for (const [name, ids] of boards) {
      const included = target && ids.includes(target.id)

      const b = button(
        target
          ? (included ? "Remove from " : "Add to ") + name
          : name + " (" + ids.length + ")",
        () => {
          if (!target) return browse(name, true)
          if (included) ids.splice(ids.indexOf(target.id), 1)
          else ids.push(target.id)
          save()
          browse("", false, target)
        },
      )
      b.setAttribute(
        "aria-pressed",
        Boolean(target ? included : board && key === name),
      )
      folders.append(b)
    }
    const form = node("form", null, "discoverTabs")
    const field = node("input")
    field.placeholder = "Collection name"
    field.maxLength = 48
    field.required = true
    field.setAttribute("aria-label", field.placeholder)
    const create = node(
      "button",
      target ? "Create and add" : "Create collection",
      "outline",
    )
    form.append(field, create)
    form.onsubmit = (e) => {
      e.preventDefault()
      const name = field.value.trim()
      if (!name || boards.has(name)) {
        status.textContent = "Enter a unique collection name."
        return
      }
      boards.set(name, target ? [target.id] : [])
      save()
      browse(name, true)
    }
    dialog.append(node("h3", "My collections"), folders, form, status)
    if (!target) {
      let items
      if (board) {
        const ids = boards.get(key)
        items = ids.map((id) => byId.get(id))
        if (!ids.length)
          dialog.append(
            button("Delete empty collection", () => {
              boards.delete(key)
              save()
              browse()
            }),
          )
      } else if (compare) items = selection.map((id) => byId.get(id))
      else if (key === "Recently viewed") {
        items = history.map((id) => byId.get(id))
        if (items.length)
          dialog.append(
            button("Clear history", () => {
              history = []
              write("recent", [])
              browse(key)
            }),
          )
      } else if (key === "Recently added")
        items = sorted.filter((r) => r.project)
      else items = sorted.filter((r) => styles[key].includes(r.project))
      list.classList.toggle("comparing", compare)
      dialog.append(node("h3", key + " · " + items.length), list)
      if (!items.length)
        status.textContent = compare
          ? "Choose Compare on two examples to see them together."
          : board
            ? "Open an example and choose Collect to add it here."
            : "Open an example to see it here."
      let offset = 0
      const more = button("Show more", () => {
        append()
        list.children[offset - 12]?.querySelector("button")?.focus()
      })
      function append() {
        for (const r of items.slice(offset, offset + 12)) {
          const box = node("section"),
            slot = node("div", null, "discoverPreview")
          const controls = node("div", null, "discoverTabs")
          box.append(
            node("h4", r.title),
            slot,
            node("p", r.description),
            controls,
          )
          controls.append(
            button("Open", () => {
              dialog.close()
              show(r)
              document.querySelector("#modal").scrollTop = 0
              document.querySelector("#close").focus()
            }),
          )
          if (board)
            controls.append(
              button("Remove", () => {
                boards.set(
                  key,
                  boards.get(key).filter((id) => id !== r.id),
                )
                save()
                browse(key, true)
              }),
            )
          controls.append(
            button(
              selection.includes(r.id) ? "Remove comparison" : "Compare",
              () => {
                if (!toggle(r, status)) {
                  status.scrollIntoView({ block: "nearest" })
                  return
                }
                if (compare) return browse("Compare")
                controls.lastElementChild.textContent = selection.includes(r.id)
                  ? "Remove comparison"
                  : "Compare"
                tabs.lastElementChild.textContent = compareLabel()
                status.textContent = ""
              },
            ),
          )
          list.append(box)
          ensureTopic(r.topic)
            .then(() => {
              if (ticket !== serial || !box.isConnected || !dialog.open) return
              const frame = specimen(
                r,
                compare && !(r.category === "Motion" && reduce()),
              )
              slot.replaceChildren(frame)
            })
            .catch(
              () =>
                (slot.textContent = "Preview unavailable. Reopen to retry."),
            )
        }
        offset += 12
        more.hidden = offset >= items.length
      }
      append()
      dialog.append(more)
    }
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    heading.focus()
  }
  function toggle(r, status) {
    const pos = selection.indexOf(r.id)
    if (pos >= 0) selection.splice(pos, 1)
    else if (selection.length === 2) {
      status.textContent = "Remove a comparison first."
      return false
    } else selection.push(r.id)
    write("comparison", selection)
    return true
  }
  trigger.onclick = () => browse()
  dialog.onclose = () => {
    refreshTools()
    if (!dialog.open) {
      serial++
      dialog.replaceChildren()
    }
  }
  window.addEventListener("hashchange", () => dialog.close())
  return (r, root) => {
    history = [r.id, ...history.filter((id) => id !== r.id)].slice(0, 40)
    write("recent", history)
    const tools = node("div", null, "discoverTabs")
    const status = node("span")
    status.setAttribute("role", "status")
    const link = node("a", "Permalink")
    link.onclick = () => document.querySelector("#modal").close()
    link.href = "#" + r.topic.id + "/" + r.id
    const compareBtn = button("", () => {
      if (toggle(r, status)) {
        refresh()
        status.textContent = ""
      }
    })
    const view = button("", () => browse("Compare"))
    function refresh() {
      compareBtn.textContent = selection.includes(r.id)
        ? "Remove comparison"
        : "Compare"
      view.textContent = compareLabel()
      view.hidden = !selection.length
    }
    refresh()
    refreshTools = refresh
    tools.append(
      link,
      button("Collect", () => browse("", false, r)),
      compareBtn,
      view,
      status,
    )
    const suggestions = sorted
      .filter((x) => x.topic === r.topic && x !== r)
      .sort((a, b) => Number(b.group === r.group) - Number(a.group === r.group))
      .slice(0, 3)
    const related = node("div", null, "discoverTabs")
    if (suggestions.length) related.append(node("strong", "Alternatives"))
    for (const other of suggestions)
      related.append(
        button(other.title, () => {
          show(other)
          document.querySelector("#modal").scrollTop = 0
          document.querySelector("#close").focus()
        }),
      )
    root.prepend(tools)
    root.append(related)
  }
}
