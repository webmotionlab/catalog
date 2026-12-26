import assert from "node:assert/strict"
import { transformSync } from "esbuild"
import { sourceFor } from "./copy-source.js"

export async function verifyCopies(browser, records, variants) {
  const page = await browser.newPage({ colorScheme: "dark" })
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  const copy = (id, format) => {
    const r = records.find((item) => item.id === id)
    return sourceFor(r, format || r.tech, variants)
  }
  const paint = (selector) =>
    page
      .locator(selector)
      .evaluate((el) => getComputedStyle(el).backgroundColor)
  async function mount(html) {
    await page.goto("about:blank")
    await page.setContent(html)
  }
  try {
    // Test the generated artifacts without the catalog, stylesheet or state.
    const fragments = records.map((r) => copy(r.id))
    for (const [i, snippet] of fragments.entries()) {
      const r = records[i]
      assert(snippet.includes("@scope (.wml-" + r.id + ")"), r.id)
      assert(!snippet.includes("data-night"), r.id)
      assert.doesNotMatch(snippet, /<\/?main\b/i, r.id)
      assert.doesNotMatch(
        snippet,
        /\b(?:summary|button|a): focus-visible/,
        r.id,
      )
      assert.doesNotMatch(
        snippet.replace(/<form\b[\s\S]*?<\/form>/g, ""),
        /<button\b(?![^>]*\btype=)/,
        r.id,
      )
      if (r.source.includes("<form"))
        assert(snippet.startsWith("<!-- This example contains a form."), r.id)
      const script = snippet.split('<script type="module">')[1]
      if (script) {
        transformSync(script.split("</script>")[0], {
          sourcefile: r.id + ".js",
        })
        assert.doesNotMatch(
          script
            .replace('document.addEventListener("keydown",', "")
            .replace(
              /for \(const root of document\.querySelectorAll\([^\n]+/,
              "",
            ),
          /\bdocument\s*\.\s*(?!createElement\b)\w+/,
          r.id,
        )
      }
      assert.equal(
        copy(r.id, "Full page").split("<body>")[1],
        r.source.split("<body>")[1],
      )
    }
    for (const format of ["React", "Vue", "Blade", "Livewire"]) {
      const code = copy(
        format === "Blade"
          ? "disclosure"
          : format === "Livewire"
            ? "settings"
            : "save",
        format,
      )
      assert(
        code.includes("data-theme=dark") && code.includes("light-dark("),
        format,
      )
      // A stylesheet selector alone does not attach a theme to a control.
      if (format === "Blade")
        assert.match(code, /<details\s+data-wml-control\b/)
      if (format === "Livewire")
        assert.match(code, /<form\s+data-wml-control\b/)
      if (format === "React") {
        assert.match(code, /<details\s+data-wml-control=/)
        assert.match(code, /<motion\.button\s+data-wml-control=/)
        assert.equal(code.match(/<style>\{theme\}<\/style>/g)?.length, 2)
      }
      if (format === "Vue") {
        assert.match(code, /h\(\s*"details",\s*\{\s*"data-wml-control":/)
        assert.match(code, /h\(\s*motion\.button,\s*\{\s*"data-wml-control":/)
        assert.equal(code.match(/h\("style", theme\)/g)?.length, 2)
        assert.equal(
          code.match(/return \(\) =>\s+h\(/g)?.length,
          2,
          "Vue exports need a single root for v-show",
        )
      }
      if (format === "React" || format === "Vue") {
        transformSync(code, { loader: format === "React" ? "tsx" : "ts" })
        assert(code.includes("SaveButton") && code.includes("Disclosure"))
      }
    }
    const missing = await page.evaluate(
      (sources) =>
        sources.flatMap((snippet, i) => {
          const sheet = new CSSStyleSheet()
          sheet.replaceSync(snippet.split("<style>")[1].split("</style>")[0])
          return [...sheet.cssRules].some(
            (rule) => rule instanceof CSSScopeRule && rule.cssRules.length,
          )
            ? []
            : [i]
        }),
      fragments,
    )
    assert.deepEqual(missing, [])

    await mount(
      '<button id="outside">Outside</button><main id="host">' +
        copy("email") +
        copy("save") +
        copy("orbit") +
        "</main>",
    )
    const input = ".wml-email input"
    const day = await paint(input)
    assert.equal(day, "rgb(255, 255, 255)")
    await page.fill(input, "me@example.com")
    await page.click(".wml-save button")
    const host = page.locator("#host")
    const html = page.locator("html")
    await html.evaluate((el) => (el.className = "dark"))
    const night = await paint(input)
    assert.notEqual(night, day)
    await host.evaluate((el) => (el.dataset.theme = "light"))
    assert.equal(await paint(input), day)
    await host.evaluate((el) => (el.dataset.theme = "dark"))
    assert.equal(await paint(input), night)
    await host.evaluate((el) => el.removeAttribute("data-theme"))
    await html.evaluate((el) => (el.className = ""))
    assert.equal(await paint(input), day)
    await host.evaluate((el) => (el.style.colorScheme = "dark"))
    assert.equal(await paint(input), night)
    await host.evaluate((el) => (el.style.colorScheme = "light"))
    assert.equal(await paint(input), day)
    await host.evaluate((el) => (el.dataset.bsTheme = "dark"))
    assert.equal(await paint(input), night)
    assert.equal(await page.inputValue(input), "me@example.com")
    assert.equal(
      await page.getAttribute(".wml-save button", "aria-pressed"),
      "true",
    )
    assert.equal(await page.getAttribute("#outside", "aria-pressed"), null)
    assert.equal(
      await page.locator("body").evaluate((el) => getComputedStyle(el).display),
      "block",
    )
    assert(
      await page
        .locator(".wml-orbit i")
        .first()
        .evaluate(
          (el) => getComputedStyle(el).animationName === "wml-orbit-spin",
        ),
    )
    await mount(
      '<button id="outside">Other action</button><input id="host-field">' +
        copy("follow") +
        copy("fit-picker"),
    )
    await page.click("#outside")
    assert.equal(await page.textContent(".wml-follow output"), "Not following")
    await page.click(".wml-follow button")
    assert.equal(await page.textContent(".wml-follow output"), "Following")
    assert.equal(
      await page.locator("#host-field").evaluate((el) => el.onchange === null),
      true,
    )
    await page.locator(".wml-fit-picker input").nth(2).check()
    assert.equal(
      await page.textContent(".wml-fit-picker output"),
      "L · 8 available",
    )
    await mount("<form>" + copy("crumb-trail") + copy("lock-field") + "</form>")
    await page.locator(".wml-lock-field button").click()
    assert(
      await page.locator(".wml-lock-field input").evaluate((el) => el.readOnly),
    )
    assert(
      await page
        .locator("form button")
        .evaluateAll(
          (els) => els.length > 2 && els.every((el) => el.type === "button"),
        ),
    )
    await mount(
      '<input type="radio" name="view" checked id="original">' +
        copy("tabs") +
        copy("grouped") +
        copy("split") +
        copy("join-path"),
    )
    assert.equal(await page.locator("input:checked").count(), 4)
    await page.click(".wml-split [popovertarget]")
    assert.equal(await page.locator(".wml-split :popover-open").count(), 1)
    await page.keyboard.press("Escape")
    await page.locator(".wml-join-path input[type=radio]").last().check()
    assert.match(await page.textContent(".wml-join-path output"), /Team space/)
    await mount(copy("key-action") + copy("key-action"))
    await page.keyboard.press("Alt+j")
    const dates = await page.locator("output").allTextContents()
    assert(dates[0] && !dates[1])
    const notes = records.filter((r) => r.group === "Optional notes")
    assert.equal(notes.length, 6)
    await mount(
      '<span id="remaining">Host</span>' +
        notes.map((r) => copy(r.id)).join(""),
    )
    for (const r of notes) {
      const widget = page.locator(".wml-" + r.id)
      await widget.getByRole("checkbox").check()
      const field = widget.locator("textarea")
      await field.fill("test")
      assert.equal(
        await field.evaluate(
          (el) =>
            document.getElementById(el.getAttribute("aria-describedby"))
              ?.textContent,
        ),
        "136 characters left",
      )
    }
    await mount(copy("avatar-file"))
    assert.equal(
      await page.getByLabel("Choose an image", { exact: true }).count(),
      1,
    )
    await mount(copy("review"))
    await page.click(".wml-review > button")
    await page.click('[value="cancel"]')
    await page.getByText("Canceled").waitFor()
    await mount(
      '<span id="note-0">Host</span><span id="wml-validation-note-0">Host</span>' +
        copy("validation") +
        copy("validation"),
    )
    await page.waitForSelector(".wml-validation input[aria-describedby]")
    assert(
      await page
        .locator(".wml-validation input")
        .evaluateAll(
          (els) =>
            els.length === 4 &&
            els.every(
              (el) =>
                document.getElementById(el.getAttribute("aria-describedby")) ===
                el.nextElementSibling,
            ),
        ),
    )
    await mount(
      '<main data-theme="light">' +
        copy("legal-footer") +
        copy("type-foundry") +
        "</main>",
    )
    for (const selector of [".wml-legal-footer", ".wml-type-foundry"]) {
      const palette = () =>
        page
          .locator(selector)
          .evaluate((el) => [
            getComputedStyle(el).backgroundColor,
            getComputedStyle(el).color,
          ])
      const [surface, ink] = await palette()
      await page.locator("main").evaluate((el) => (el.dataset.theme = "dark"))
      const [nightSurface, nightInk] = await palette()
      assert.equal(surface, "rgb(250, 249, 246)")
      assert.equal(ink, nightSurface)
      assert.notEqual(ink, nightInk)
      await page.locator("main").evaluate((el) => (el.dataset.theme = "light"))
    }
    for (const format of [undefined, "Full page"]) {
      await mount(copy("agency", format))
      for (const [mode, ink, title] of [
        ["light", "rgb(25, 25, 27)", "rgb(25, 25, 27)"],
        ["dark", "rgb(255, 255, 255)", "rgb(212, 255, 55)"],
      ]) {
        await html.evaluate((el, value) => (el.dataset.theme = value), mode)
        assert.deepEqual(
          await page
            .locator("nav,h1,p,details")
            .evaluateAll((els) => els.map((el) => getComputedStyle(el).color)),
          [ink, title, ink, ink],
        )
      }
    }
    await mount(copy("email", "Full page"))
    assert.equal(await paint("input"), night)
    await html.evaluate((el) => (el.className = "light"))
    assert.equal(await paint("input"), day)
    await page.emulateMedia({ colorScheme: "light" })
    await html.evaluate((el) => (el.className = "dark"))
    assert.equal(await paint("input"), night)
    await html.evaluate((el) => (el.className = ""))
    assert.equal(await paint("input"), day)
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}
