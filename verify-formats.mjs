import assert from "node:assert/strict"
import { build, transformSync } from "esbuild"
import { parse, compileScript, compileTemplate } from "vue/compiler-sfc"
import { compile } from "tailwindcss"
import { createServer } from "vite"
import { chromium } from "playwright"
import { readFile } from "node:fs/promises"
const { records } = JSON.parse(await readFile("library.json"))
const server = await createServer({ server: { host: "127.0.0.1", port: 5194 } })
await server.listen()
const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
})
const page = await browser.newPage({ viewport: { width: 375, height: 780 } })
const errors = []
page.on("pageerror", (error) => errors.push(error.message))
try {
  await page.goto(server.resolvedUrls.local[0] + "#buttons/primary")
  await page.click("[data-id=primary] .inlineTune")
  await page.click("[data-pair=Forest]")
  await page.selectOption("#tune [name=radius]", "18")
  // Only spaces would leave the button without an accessible name.
  await page.fill("#tune [name=label]", "   ")
  await page.waitForFunction(() =>
    document
      .querySelector("#preview")
      .contentDocument?.querySelector("button")
      ?.textContent.includes("Save changes"),
  )
  assert.match(await page.textContent("#source"), /Save changes/)
  await page.fill("#tune [name=label]", "Start <here> {{x}} & more")
  await page.selectOption("#tune [name=icon]", "★")
  const first = page.frameLocator("#preview").locator("button").first()
  await first.getByText("★").waitFor()
  assert.match(await first.textContent(), /Start <here> {{x}}/)
  assert.equal(
    await first.evaluate((e) => getComputedStyle(e).borderRadius),
    "18px",
  )
  assert(
    await page
      .locator("#modal")
      .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
  )
  for (const format of [
    "Tailwind",
    "React",
    "Vue",
    "Full page",
    "TypeScript",
  ]) {
    await page.selectOption("#format", format)
    const source = await page.textContent("#source")
    assert(
      source.includes("Start") &&
        source.includes("#116252") &&
        source.includes("18px"),
      format,
    )
  }
  await page.click(".saveDesign")
  await page.click("#close")
  await page.reload()
  await page.waitForSelector("[data-id=primary] iframe[data-ready]")
  const saved = await page.textContent("[data-id=primary] code")
  assert(saved.includes("#116252") && !saved.includes("Start"))
  await page.click("#design")
  await page.click(".clearDesign")
  await page.click("#close")
  await page.waitForFunction(
    () =>
      !document
        .querySelector("[data-id=primary] code")
        .textContent.includes("#116252"),
  )
  await page.click("#design")
  await page.locator("#tune [name=primary]").evaluate((el) => {
    el.value = "#ffffff"
    el.dispatchEvent(new Event("input", { bubbles: true }))
  })
  await page.click(".saveDesign")
  await page.click("#close")
  for (const [tab, selector] of [
    ["States", ".specimen button"],
    ["Playground", ".sample button"],
  ]) {
    await page.click("#tabs button:text-is('" + tab + "')")
    assert(
      await page
        .locator(selector)
        .first()
        .evaluate((el) => {
          const css = getComputedStyle(el)
          return (
            css.backgroundColor !== "rgb(255, 255, 255)" &&
            css.color === "rgb(255, 255, 255)"
          )
        }),
    )
  }
  await page.click("#tabs button:text-is('Gallery')")
  await page.click("#design")
  await page.click(".clearDesign")
  await page.click("#close")
  await page.goto(server.resolvedUrls.local[0] + "#inputs/tabs")
  await page.click("[data-id=tabs] .inlineTune")
  assert.equal(await page.locator("#tune [name=label]").count(), 0)
  await page.click("#close")
  await page.goto(server.resolvedUrls.local[0] + "#inputs/email")
  for (const mode of ["dark", "light"]) {
    await page.click("[data-id=email] .inlineTune")
    await page.selectOption("#tune [name=scheme]", mode)
    await page.click("#close")
    const opaque = (mode) => {
      const body = document.querySelector("[data-id=email] iframe")
        .contentDocument?.body
      return (
        body &&
        getComputedStyle(body).colorScheme === mode &&
        getComputedStyle(body).backgroundColor !== "rgba(0, 0, 0, 0)"
      )
    }
    await page.waitForFunction(opaque, mode)
    await page.click("#theme")
    assert(await page.evaluate(opaque, mode))
  }
  await page.click("[data-id=validation] .inlineTune")
  await page.click("[data-pair=Forest]")
  await page.waitForFunction(() =>
    document
      .querySelector("#preview")
      .contentDocument?.querySelector("[data-design]"),
  )
  const edges = await page
    .frameLocator("#preview")
    .locator("input")
    .evaluateAll((nodes) =>
      nodes.map((el) => getComputedStyle(el).borderTopColor),
    )
  assert.equal(new Set(edges).size, 2)
  await page.click("#close")
  await page.goto(server.resolvedUrls.local[0] + "#lighting")
  await page.click("[data-id=portal] .meta>button:first-child")
  await page.click("#customize")
  assert.equal(
    await page
      .locator(
        "#tune :is([name=primary],[name=secondary],[name=radius],[name=shadow])",
      )
      .count(),
    0,
  )
  await page.click("#close")
  await page.click("[data-id=spot] .meta>button:first-child")
  await page.click("#customize")
  assert.equal(await page.locator("#tune [name=duration]").count(), 0)
  await page.click("#close")
  await page.goto(server.resolvedUrls.local[0] + "#marketing/pass")
  await page.click("[data-id=pass] .inlineTune")
  await page.click("[data-pair=Forest]")
  await page.waitForFunction(() =>
    document
      .querySelector("#preview")
      .contentDocument?.querySelector("[data-design]"),
  )
  const pass = page.frameLocator("#preview")
  assert.equal(
    await pass
      .locator("label")
      .first()
      .evaluate((el) => getComputedStyle(el).color),
    "rgb(24, 62, 57)",
  )
  await page.click("#close")
  await page.goto(server.resolvedUrls.local[0] + "#buttons/press")
  await page.click("[data-id=press] .inlineTune")
  await page.click("[data-pair=Forest]")
  await page.waitForFunction(() =>
    document
      .querySelector("#preview")
      .contentDocument?.querySelector("[data-design]"),
  )
  const toggle = page.frameLocator("#preview")
  await toggle.locator("button").click()
  assert.deepEqual(
    await toggle.locator("button span").evaluate((el) => {
      const css = getComputedStyle(el)
      return [css.color, css.backgroundColor]
    }),
    ["rgb(0, 0, 0)", "rgb(229, 153, 40)"],
  )
  await page.click("#close")
  await page.goto(server.resolvedUrls.local[0] + "#gestures")
  await page.click("[data-id=refresh-spin] .meta>button:first-child")
  await page.click("#customize")
  await page.selectOption("#tune [name=duration]", "800")
  await page.selectOption("#tune [name=easing]", "ease-in")
  await page.waitForFunction(() =>
    document
      .querySelector("#preview")
      .contentDocument?.querySelector("script")
      ?.textContent.includes('easing:"ease-in"'),
  )
  await page.frameLocator("#preview").locator("button").click()
  assert.equal(
    await page
      .frameLocator("#preview")
      .locator("body")
      .evaluate(
        (el) =>
          el.getAnimations({ subtree: true })[0].effect.getTiming().duration,
      ),
    800,
  )
  await page.selectOption("#format", "Vue")
  assert.match(await page.textContent("#source"), /duration:800/)
  await page.click("#close")
  // Nested surfaces can be the opposite of the surrounding page.
  const nested = records.filter((r) =>
    ["summit", "ridge", "price-toggle", "key-action", "settings"].includes(
      r.id,
    ),
  )
  const checks = await page.evaluate(async (records) => {
    const { exportSource } = await import("/formats.js")
    const { placementNote } = await import("/copy-source.js")
    const form = records.find((r) => r.id === "settings")
    if (
      !["Vue", "React", "Tailwind"].every((f) =>
        placementNote(form, f).includes("outside"),
      )
    )
      throw Error("Form placement")
    const host = document.createElement("section")
    document.body.append(host)
    const result = []
    const forest = { primary: "#116252", secondary: "#e59928" }
    for (const mode of ["light", "dark"]) {
      host.dataset.theme = mode
      for (const r of records.filter((r) => r !== form)) {
        const selector =
          { "price-toggle": "strong", "key-action": "kbd" }[r.id] || "summary"
        function ink(tokens) {
          host.innerHTML = exportSource(r, r.tech, {}, tokens)
          return getComputedStyle(host.querySelector(selector)).color
        }
        const original = ink({})
        const customized = ink(forest)
        if (r.id === "key-action") {
          if (
            customized !==
            (mode === "light" ? "rgb(36, 36, 66)" : "rgb(255, 255, 255)")
          )
            result.push(mode + r.id)
        } else if (customized !== original) result.push(mode + r.id)
      }
    }
    host.remove()
    return result
  }, nested)
  assert.deepEqual(checks, [])
  await page.evaluate(async (records) => {
    const { exportSource } = await import("/formats.js")
    const { sections } = await import("/sections.js")
    const ids = sections
      .flatMap((s) => s.topics)
      .find((t) => t.id === "pickers").items
    const host = document.createElement("form")
    document.body.append(host)
    function mount(id) {
      const r = records.find((r) => r.id === id)
      host.innerHTML = exportSource(
        r,
        r.tech,
        {},
        {
          label: "Welcome!",
          primary: "#116252",
          secondary: "#e59928",
          duration: "800",
          spacing: "Comfortable",
        },
      )
    }
    for (const id of ids) {
      mount(id)
      const values = new Set()
      const inputs = host.querySelectorAll("input")
      for (const el of inputs) {
        for (const input of inputs) input.checked = false
        el.checked = true
        const value = new FormData(host).get(el.name)
        if (!value || value === "on" || values.has(value))
          throw Error(id + " values")
        values.add(value)
      }
      if (values.size < 2) throw Error(id)
    }
    const render = (id, t) => {
      const r = records.find((r) => r.id === id)
      return exportSource(r, r.tech, {}, t)
    }
    // Leave room for the default body margins on a 320px phone.
    const narrow = document.createElement("div")
    narrow.style.width = "304px"
    document.body.append(narrow)
    for (const id of [
      "pricing",
      "settings",
      "fog-dots",
      "slide-over",
      "drop-down",
      "grid-paper",
      "dots-paper",
    ]) {
      const label = "W".repeat(80)
      narrow.innerHTML = render(id, { label })
      for (const animation of narrow.getAnimations({ subtree: true }))
        animation.finish()
      const target = [...narrow.querySelectorAll("h2,span,strong")].find((el) =>
        el.textContent.includes(label),
      )
      if (!target) throw Error(id + " missing custom label")
      for (
        let box = target;
        box !== narrow.parentElement;
        box = box.parentElement
      ) {
        if (
          box.scrollWidth > box.clientWidth + 1 ||
          box.scrollHeight > box.clientHeight + 1
        )
          throw Error(id + " clipped custom label on " + box.tagName)
      }
    }
    narrow.remove()
    host.innerHTML =
      render("primary", { primary: "#116252" }) +
      render("primary", { primary: "#7436aa" })
    const variants = [...host.querySelectorAll(":scope > div")].map(
      (el) => getComputedStyle(el.querySelector("button")).backgroundColor,
    )
    if (variants.join("|") !== "rgb(17, 98, 82)|rgb(116, 54, 170)")
      throw Error("Cross-variant style leakage")
    host.innerHTML = render("studio-nav", { label: "visit #work for info" })
    if (
      !host.querySelector("strong").textContent.includes("#work") ||
      !host.querySelector(host.querySelector("a").hash)
    )
      throw Error("Literal hashtag")
    host.innerHTML = render("countdown-dial", { duration: "300" })
    if (!host.querySelector("b").textContent.includes("0.3s"))
      throw Error("Countdown interval")
    for (const id of ["tabs", "grouped", "rating"]) {
      mount(id)
      const selected = host.querySelector(
        id === "grouped" ? "input:checked + span" : "label:has(input:checked)",
      )
      if (getComputedStyle(selected).backgroundColor !== "rgb(17, 98, 82)")
        throw Error(id + " radio appearance")
    }
    mount("disclosure")
    if (
      getComputedStyle(host.querySelector("summary"), "::marker").color !==
      "rgb(17, 98, 82)"
    )
      throw Error("Disclosure marker")
    for (const id of ["arc", "typewriter"]) {
      host.innerHTML = render(id, { size: "Compact" })
      if (
        getComputedStyle(
          host.querySelector(id === "arc" ? "wml-content" : "wml-content div"),
        ).fontSize !== "12px"
      )
        throw Error(id + " text size")
    }
    if (
      render("busy", { duration: "2000" }).includes(
        "animation-duration: 2000ms",
      )
    )
      throw Error("Busy timing")
    for (const primary of ["#ffffff", "#000000"]) {
      host.innerHTML = render("email", { primary })
      const input = host.querySelector("input")
      input.focus()
      const css = getComputedStyle(input)
      if (
        css.outlineStyle === "none" ||
        css.outlineColor === "rgb(255, 255, 255)"
      )
        throw Error("Focus ring")
    }
    host.innerHTML = render("press", { radius: "24" })
    if (
      getComputedStyle(host.querySelector("button span")).borderRadius !==
      "24px"
    )
      throw Error("Button face radius")
    for (const id of [
      "sessions",
      "bio",
      "timezone",
      "view-order",
      "return-guide",
      "role-table",
      "cart",
      "billing-log",
      "space-picker",
      "coffee-plan",
      "sales-view",
      "activity-filter",
      "invoice-totals",
    ]) {
      host.innerHTML = render(id, { primary: "#116252", secondary: "#e59928" })
      const control = host.querySelector("textarea,select")
      if (
        !control ||
        getComputedStyle(control).borderInlineStartColor !== "rgb(17, 98, 82)"
      )
        throw Error(id + " primary accent")
    }
    mount("password")
    if (
      host.querySelector("input").getBoundingClientRect().right >
      host.querySelector("button").getBoundingClientRect().left
    )
      throw Error("Password control overlap")
    mount("typewriter")
    const typed = host.querySelector("wml-content div")
    if (
      typed.scrollWidth > typed.clientWidth + 1 ||
      !getComputedStyle(typed).animationTimingFunction.includes("8")
    )
      throw Error("Typewriter label")
    for (const r of records.filter((r) => r.source.includes("@keyframes"))) {
      host.innerHTML = render(r.id, { duration: "2000" })
      for (const effect of host.getAnimations({ subtree: true })) {
        if (effect.effect.getComputedTiming().endTime > 5000)
          throw Error(r.id + " playback exceeds five seconds")
      }
    }
    host.innerHTML = render("wave", { duration: "150" })
    for (const bar of host.querySelectorAll(".wave i")) {
      if (parseFloat(getComputedStyle(bar).animationDelay) <= -0.15)
        throw Error("Waveform delay exceeds playback")
    }
    mount("swing")
    if (
      getComputedStyle(host.querySelector("button")).transitionDuration !== "0s"
    )
      throw Error("Engine timing")
    mount("pager")
    const [prev, current, next] = host.querySelectorAll("button")
    prev.disabled = true
    current.setAttribute("aria-current", "page")
    if (
      getComputedStyle(prev).backgroundColor ===
        getComputedStyle(next).backgroundColor ||
      !getComputedStyle(current).textDecorationLine.includes("underline")
    )
      throw Error("Pager states")
    host.remove()
  }, records)
  const samples = await page.evaluate(async (records) => {
    const { exportSource } = await import("/formats.js")
    return records.map((r) => {
      const t = {
        primary: "#116252",
        secondary: "#e59928",
        label: "Not following & mute 60 maximum <this> {here} {{x}}",
        icon: "★",
        radius: "18",
        duration: "300",
        easing: "ease-in-out",
      }
      const show = (format) => exportSource(r, format, {}, t)
      const tailwind = show("Tailwind")
      const template = document.createElement("template")
      template.innerHTML = tailwind
      const classes = [...template.content.querySelectorAll("[class]")].flatMap(
        (e) => [...e.classList],
      )
      return {
        id: r.id,
        react: show("React"),
        vue: show("Vue"),
        tailwind,
        web: show(r.tech),
        classes,
      }
    })
  }, records)
  const modules = {}
  const utilities = new Set()
  for (const { id, react, vue, classes } of samples) {
    try {
      transformSync(react, { loader: "jsx", jsx: "automatic" })
      const { descriptor, errors } = parse(vue, { filename: id + ".vue" })
      assert.deepEqual(errors, [])
      let sfc
      if (descriptor.scriptSetup)
        sfc = compileScript(descriptor, { id, inlineTemplate: true }).content
      else {
        const result = compileTemplate({
          id,
          source: descriptor.template.content,
          filename: id + ".vue",
        })
        assert.deepEqual(result.errors, [])
        sfc = result.code + "\nexport default {render}"
      }
      transformSync(sfc, { loader: "js" })
      assert(
        classes.includes("flex") &&
          classes.includes("items-center") &&
          classes.includes("justify-center"),
        id + " utilities",
      )
      for (const c of classes) utilities.add(c)
      modules["react/" + id] = react
      modules["vue/" + id] = sfc
    } catch (e) {
      console.error(id)
      throw e
    }
  }
  const tw = await compile("@layer utilities { @tailwind utilities; }")
  const styles = tw.build([...utilities])
  assert(styles.includes(".items-center") && styles.includes(".flex-col"))
  await page.goto("about:blank")
  const mismatches = await page.evaluate(
    ({ pairs, styles }) => {
      const box = document.createElement("div")
      document.body.append(box)
      const properties = [
        "display",
        "width",
        "height",
        "justifyContent",
        "alignItems",
        "position",
        "overflow",
        "padding",
        "gap",
        "margin",
        "borderRadius",
        "flexDirection",
        "flexWrap",
        "textAlign",
      ]
      function layout(html, css) {
        box.innerHTML =
          "<style>" +
          css +
          " *{animation:none!important;transition:none!important}</style>" +
          html
        return [...box.querySelectorAll("div,div *")]
          .map((e) => {
            const style = getComputedStyle(e)
            return properties.map((k) => style[k]).join("|")
          })
          .join("\n")
      }
      const issues = []
      for (const [id, src, tw] of pairs) {
        if (layout(src, "") !== layout(tw, styles)) issues.push(id)
      }
      box.remove()
      return issues
    },
    { pairs: samples.map((s) => [s.id, s.web, s.tailwind]), styles },
  )
  assert.deepEqual(mismatches, [])
  await page.setContent(
    "<style>" +
      styles +
      "</style>" +
      samples.find((s) => s.id === "primary").tailwind,
  )
  assert.equal(
    await page
      .locator('[class^="wml-primary--"]')
      .evaluate((el) => getComputedStyle(el).display),
    "flex",
  )
  assert.equal(
    await page
      .locator("button")
      .first()
      .evaluate((el) => getComputedStyle(el).backgroundColor),
    "rgb(17, 98, 82)",
  )
  for (const framework of ["react", "vue"]) {
    const react = framework === "react"
    const code =
      (react
        ? 'import {createRoot} from "react-dom/client"\nimport {flushSync} from "react-dom"\n'
        : 'import {createApp} from "vue"\n') +
      samples
        .map(
          ({ id }, i) =>
            "import C" + i + ' from "demo:' + framework + "/" + id + '"',
        )
        .join("\n") +
      "\nconst demos=[" +
      samples.map((_, i) => "C" + i).join(",") +
      ']\nwindow.mount=i=>{const el=document.querySelector("#host"); const Demo=demos[i]; ' +
      (react
        ? "const app=createRoot(el);flushSync(()=>app.render(<Demo/>))"
        : "const app=createApp(Demo);app.mount(el)") +
      ";return ()=>app.unmount()}"
    const bundle = await build({
      stdin: { contents: code, loader: "jsx", resolveDir: process.cwd() },
      jsx: "automatic",
      bundle: true,
      write: false,
      define: { "process.env.NODE_ENV": '"production"' },
      plugins: [
        {
          name: "samples",
          setup(b) {
            b.onResolve({ filter: /^demo:/ }, (args) => ({
              path: args.path.slice(5),
              namespace: "demo",
            }))
            b.onLoad({ filter: /.*/, namespace: "demo" }, (args) => ({
              contents: modules[args.path],
              loader: react ? "jsx" : "js",
              resolveDir: process.cwd(),
            }))
          },
        },
      ],
    })
    await page.goto("about:blank")
    await page.setContent('<div id="host"></div>')
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    await page.evaluate(
      async (ids) => {
        for (const [i, id] of ids.entries()) {
          const dispose = window.mount(i)
          const el = document.querySelector(
            '#host > div[class^="wml-' + id + '"]',
          )
          if (!el?.firstElementChild) throw Error("Missing " + id)
          if (id === "format-bar" && el.querySelector("b").textContent !== "B")
            throw Error("Changed Bold button")
          if (
            id === "chart" &&
            !el
              .querySelector("figcaption")
              .textContent.includes("Not following")
          )
            throw Error("Caption")
          if (id.endsWith("-optional-notes")) {
            const field = el.querySelector("textarea")
            const hint = document.getElementById(
              field.getAttribute("aria-describedby"),
            )
            if (
              !hint ||
              !el.contains(hint) ||
              hint.textContent !== "140 characters left"
            )
              throw Error(id + " missing counter description")
          }
          if (id === "progress") {
            const label = el
              .querySelector("[role=progressbar]")
              .getAttribute("aria-labelledby")
            if (
              !document
                .getElementById(label)
                ?.textContent.includes("Not following")
            )
              throw Error("Progress label")
          }
          if (
            [
              "follow",
              "press",
              "lock-field",
              "key-action",
              "busy",
              "refresh-spin",
              "bounce",
              "lift",
              "pulse",
              "swing",
            ].includes(id)
          ) {
            el.querySelector("button").click()
            await new Promise((resolve) => requestAnimationFrame(resolve))
            if (
              id === "follow" &&
              el.querySelector("output").textContent !== "Following"
            )
              throw Error("Follow")
            if (id === "lock-field" && !el.querySelector("input").readOnly)
              throw Error("Lock")
            if (
              id === "press" &&
              el.querySelector("button").ariaPressed !== "true"
            )
              throw Error("Press")
          }
          if (["dismiss", "undo"].includes(id)) {
            const button = el.querySelector("button")
            const original = button.textContent
            button.click()
            if (
              button.textContent !==
              (id === "dismiss" ? "Restore notice" : "Undo")
            )
              throw Error(id)
            button.click()
            if (button.textContent !== original) throw Error(id + " restore")
          }
          dispose()
        }
      },
      samples.map((s) => s.id),
    )
    assert.deepEqual(errors, [])
  }
  console.log(
    samples.length +
      " JSX and Vue exports compiled, mounted and unmounted. Tailwind utilities, customization and persistence passed.",
  )
} finally {
  await browser.close()
  await server.close()
}
