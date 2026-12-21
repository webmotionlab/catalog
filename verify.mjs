import { verifyCollections } from "./verify-collections.mjs"
import { verifyCopies } from "./verify-copy.mjs"
import { sourceFor } from "./copy-source.js"
import { indexLibrary, sections } from "./sections.js"
import { chromium } from "playwright"
import AxeBuilder from "@axe-core/playwright"
import { readFile, mkdir } from "node:fs/promises"
import assert from "node:assert/strict"
import { createServer } from "vite"
const { records, variants } = JSON.parse(await readFile("library.json"))
function copied(id) {
  const r = records.find((r) => r.id === id)
  return sourceFor(r, r.tech, variants)
}
assert.equal(indexLibrary(records).length, records.length)
assert.equal(
  new Set(sections.flatMap((s) => [s.id, ...s.topics.map((t) => t.id)])).size,
  sections.length + sections.flatMap((s) => s.topics).length,
)
const server = await createServer({
  server: { host: "127.0.0.1", port: 5192, watch: null },
})
await server.listen()
const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
})
try {
  await verifyCollections(browser, server.resolvedUrls.local[0], records)
  await verifyCopies(browser, records, variants)
  const context = await browser.newContext({
    permissions: ["clipboard-read", "clipboard-write"],
  })
  const page = await context.newPage()
  const errors = []
  page.on(
    "pageerror",
    (err) => console.error(err.message) || errors.push(err.message),
  )
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector(".tile")
  const topics = sections.flatMap((s) => s.topics)
  const ids = (id) => topics.find((t) => t.id === id).items
  const checkDirectory = async () => {
    await page.waitForSelector(".tile")
    assert.deepEqual(
      await page
        .locator(".tile")
        .evaluateAll((tiles) => tiles.map((el) => el.hash.slice(1))),
      topics.map((t) => t.id),
    )
    assert.equal(await page.locator(".shelf").count(), sections.length)
  }
  await checkDirectory()
  await mkdir("evidence", { recursive: true })
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 920 })
    for (const id of ["rental", "service-menu", "dispatch", "preferences"]) {
      await page.fill(
        "#query",
        id === "preferences"
          ? "notification settings"
          : id.replaceAll("-", " "),
      )
      const frame = page.frameLocator('[data-id="' + id + '"] iframe')
      await frame.locator("body > :first-child").waitFor({ state: "attached" })
      assert(
        await frame
          .locator("body")
          .evaluate(
            (el) =>
              el.scrollHeight <= el.ownerDocument.defaultView.innerHeight + 1,
          ),
        id + " thumbnail clipped at " + width,
      )
    }
    await page.fill("#query", "")
    await checkDirectory()
    await page.screenshot({
      path: "evidence/" + width + ".png",
      animations: "disabled",
    })
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
  }
  await page.click("#phone button:first-of-type")
  assert.equal(await page.evaluate(() => document.activeElement.id), "query")
  await page.selectOption("#jump", "inputs")
  await page.selectOption(".anchors select", "password")
  assert.equal(
    await page.evaluate(
      () => document.activeElement.closest("article").dataset.id,
    ),
    "password",
  )
  await page.click("#tabs button:text-is('States')")
  const paint = (locator) =>
    locator.evaluate((el) => getComputedStyle(el).backgroundColor)
  const fieldState = page.locator(".specimen input").first()
  const dayField = await paint(fieldState)
  await page.click("#theme")
  assert.notEqual(await paint(fieldState), dayField)
  assert.equal(
    await page
      .locator(".specimen label")
      .first()
      .evaluate((el) => getComputedStyle(el).color),
    "rgb(255, 255, 255)",
  )
  await page.click("#theme")
  await page.selectOption("#jump", "actions")
  const review = page.frameLocator("[data-id=review] iframe")
  await review.locator("body>button").press("Enter")
  assert(
    await review
      .locator("dialog")
      .evaluate((el) => el.clientHeight >= el.scrollHeight),
  )
  await review.locator("[value=keep]").press("Enter")
  await review.getByText("Kept edits").waitFor()
  await page.click("#phone a[href='#saved']")
  await page.waitForSelector(".empty")
  await page.click("#phone a[href='#library']")
  await checkDirectory()
  await page.click("#allLink")
  await page.locator(".meta>button:first-child").first().click()
  for (const width of [320, 600]) {
    await page.selectOption("#width", width + "px")
    assert.equal(
      await page.locator("#preview").evaluate((el) => el.clientWidth),
      width,
    )
  }
  await page.click("#close")
  const blocked = await context.newPage()
  await blocked.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("Storage disabled")
      },
    }),
  )
  await blocked.addInitScript(() => {
    const original = CSS.supports.bind(CSS)
    CSS.supports = (...args) =>
      !args.join(" ").includes("light-dark(") && original(...args)
  })
  await blocked.goto(server.resolvedUrls.local[0] + "#all")
  await blocked.click("#theme")
  await blocked.locator(".meta button:last-child").first().click()
  assert.equal(
    await blocked
      .locator(".meta button:last-child")
      .first()
      .getAttribute("aria-pressed"),
    "true",
  )
  await blocked.click("#cats [href='#inputs']")
  const originalStyles = await blocked
    .frameLocator("[data-id=email] iframe")
    .locator("style")
    .textContent()
  assert.doesNotMatch(originalStyles, /data-night|light-dark\(/)
  const fallback = blocked.frameLocator("[data-id=email] iframe")
  assert.equal(await paint(fallback.locator("body")), "rgb(251, 251, 255)")
  assert.equal(
    await fallback
      .locator("label")
      .evaluate((el) => getComputedStyle(el).color),
    "rgb(30, 28, 47)",
  )
  await blocked.click("[data-id=email] .open")
  assert.deepEqual(await blocked.locator("#palette option").allTextContents(), [
    "Original",
    "Inverted",
  ])
  await blocked.selectOption("#palette", "inverted")
  assert.match(
    await blocked.locator("#preview").evaluate((el) => el.style.filter),
    /invert/,
  )
  await blocked.click("#close")
  await blocked.click("#cats [href='#buttons']")
  await blocked.click("#tabs button:text-is('Playground')")
  await blocked.click('[data-preset="Soft"]')
  assert.doesNotMatch(
    await blocked.locator(".sample style").textContent(),
    /light-dark\(/,
  )
  await blocked.close()
  const expectItems = async (ids) => {
    await page.waitForFunction(
      (expected) =>
        Array.from(
          document.querySelectorAll(".card, .example"),
          (c) => c.dataset.id,
        ).join() === expected.join(),
      ids,
    )
    assert.deepEqual(
      await page
        .locator(".card, .example")
        .evaluateAll((cards) => cards.map((c) => c.dataset.id)),
      ids,
    )
  }
  await page.selectOption("#jump", "library")
  await checkDirectory()
  const direct = await context.newPage()
  await direct.goto(server.resolvedUrls.local[0] + "#heroes")
  await direct.waitForSelector(".example")
  await direct.keyboard.press("Tab")
  await direct.keyboard.press("Enter")
  assert.equal(await direct.evaluate(() => location.hash), "#heroes")
  assert.equal(
    await direct.evaluate(() => document.activeElement.id),
    "heading",
  )
  assert.equal(await direct.locator(".example").count(), ids("heroes").length)
  await direct.click("#tabs button:text-is('Grid')")
  assert.equal(await direct.locator(".card").count(), ids("heroes").length)
  await direct.goto(server.resolvedUrls.local[0] + "#heroes/vinyl")
  await direct.waitForSelector("[data-id=vinyl] h2:focus")
  await direct.click('[data-id=vinyl] [data-size="375px"]')
  assert.equal(
    await direct
      .locator("[data-id=vinyl] iframe")
      .evaluate((f) => f.clientWidth),
    375,
  )
  await direct.click('[data-id=vinyl] [data-size="640px"]')
  assert.equal(
    await direct
      .locator("[data-id=vinyl] iframe")
      .evaluate((f) => f.clientWidth),
    640,
  )
  await direct.click("[data-id=vinyl] .inlineCode")
  await direct.selectOption("[data-id=vinyl] select", "TypeScript")
  assert.match(
    await direct.textContent("[data-id=vinyl] code"),
    /documentFor\("vinyl"\)/,
  )
  await direct.click("[data-id=vinyl] .inlinePreview")
  assert.equal(
    await direct.textContent("[data-id=vinyl] code"),
    copied("vinyl"),
  )
  await direct.setViewportSize({ width: 1440, height: 920 })
  await direct.goto(server.resolvedUrls.local[0] + "#buttons/press")
  await direct.waitForSelector("[data-id=press] h2:focus")
  await direct.waitForSelector("[data-target=press][aria-current=location]")
  await direct.goto(server.resolvedUrls.local[0] + "#buttons/grouped")
  await direct.waitForSelector("[data-id=grouped] h2:focus")
  await direct.click("#cats [href='#all']")
  await direct.waitForSelector(".card")
  await direct.click("#toggle")
  await direct.check("#tech input[value='Blade']")
  await direct.goBack()
  await direct.waitForSelector("[data-id=grouped] h2:focus")
  assert.equal(
    await direct.locator("#filters :checked[type=checkbox]").count(),
    0,
  )
  await direct.click("#toggle")
  await direct.check("#tech input[value='Blade']")
  await direct.click("a.brand")
  await direct.waitForSelector(".tile")
  assert.equal(await direct.locator(".tile").count(), topics.length)
  await direct.goto(server.resolvedUrls.local[0] + "#actions/save")
  await direct.click("[data-id=save] .inlineCode")
  for (const name of ["Vue", "React"]) {
    await direct.selectOption("[data-id=save] select", name)
    await direct.click("[data-id=save] .open")
    assert.equal(await direct.inputValue("#format"), name)
    assert.match(await direct.textContent("#note"), new RegExp(name))
    assert.equal(
      await direct.textContent("#source"),
      await direct.textContent("[data-id=save] code"),
    )
    await direct.click("#close")
  }
  await direct.close()
  await page.focus("#jump")
  await page.keyboard.type("actions", { delay: 55 })
  await page.waitForURL("**/#actions", { timeout: 3500 })
  await expectItems(ids("actions"))
  assert.equal(await page.evaluate(() => document.activeElement.id), "jump")
  await page.goBack()
  await checkDirectory()
  await page.selectOption("#jump", "heroes")
  await expectItems(ids("heroes"))
  await page.click("#toggle")
  await page.check("#tech input[value='HTML/CSS']")
  assert.equal(await page.locator(".example").count(), ids("heroes").length)
  await page.click("#reset")
  await page.click("#toggle")
  await page.selectOption("#jump", "library")
  await page.waitForSelector(".view")
  await page.setViewportSize({ width: 1366, height: 900 })
  const axe = async () => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze()
    for (const v of violations)
      console.log(
        v.id,
        v.nodes.slice(0, 3).map((n) => n.target),
      )
    return violations.length
  }
  let issues = await axe()
  const tileField = page.locator(".thumb-inputs span")
  const tileDemo = page
    .frameLocator(".thumb-authentication iframe")
    .locator("main")
  const tileDay = await paint(tileField)
  const demoDay = await paint(tileDemo)
  await page.click("#theme")
  assert.notEqual(await paint(tileField), tileDay)
  assert.notEqual(await paint(tileDemo), demoDay)
  const bars = page.frameLocator(".thumb-dashboards iframe").locator(".bars i")
  assert.equal(await paint(bars.first()), "rgb(166, 200, 255)")
  await page.screenshot({ path: "evidence/dark.png", animations: "disabled" })
  issues += await axe()
  await page.reload()
  await checkDirectory()
  assert.notEqual(await paint(tileDemo), demoDay)
  await page.click(".tile[href='#inputs']")
  const email = page.frameLocator("[data-id=email] iframe").locator("input")
  const checkEdge = async (control) => {
    const { ratio, rgb } = await control.evaluate((el) => {
      const css = getComputedStyle(el)
      const context = document.createElement("canvas").getContext("2d")
      function sample(color) {
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
        return Array.from(context.getImageData(0, 0, 1, 1).data).slice(0, 3)
      }
      function luminance(rgb) {
        const [r, g, b] = rgb
          .map((v) => v / 255)
          .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const rgb = sample(css.borderTopColor)
      return {
        rgb,
        ratio:
          (luminance(rgb) + 0.05) /
          (luminance(sample(css.backgroundColor)) + 0.05),
      }
    })
    assert(ratio >= 3, "Dark field edge contrast " + ratio)
    return rgb
  }
  const validation = page.frameLocator("[data-id=validation] iframe")
  const valid = await checkEdge(validation.locator("input[aria-invalid=false]"))
  const invalid = await checkEdge(
    validation.locator("input[aria-invalid=true]"),
  )
  assert(valid[1] > valid[0] && invalid[0] > invalid[1])
  const nightField = await paint(email)
  await email.fill("demo@example.com")
  await page.click("#theme")
  assert.notEqual(await paint(email), nightField)
  assert.equal(await email.inputValue(), "demo@example.com")
  await page.click("#theme")
  await page.click("[data-id=email] .open")
  const expanded = page.frameLocator("#preview").locator("input")
  assert.equal(await paint(expanded), nightField)
  await page.selectOption("#palette", "light")
  assert.notEqual(await paint(expanded), nightField)
  const reloadFrame = async (selector, action) => {
    await page.locator(selector).evaluate((el) => {
      el.dataset.reloaded = "false"
      el.addEventListener("load", () => (el.dataset.reloaded = "true"), {
        once: true,
      })
    })
    await action()
    await page.waitForSelector(selector + '[data-reloaded="true"]')
  }
  await reloadFrame("#preview", () => page.selectOption("#mode", "Static"))
  assert.notEqual(await paint(expanded), nightField)
  await page.selectOption("#palette", "")
  assert.equal(await paint(expanded), nightField)
  assert.equal(await page.textContent("#source"), copied("email"))
  await page.click("#close")
  await page.click("#tabs button:text-is('Grid')")
  assert.equal(await paint(email), nightField)
  for (const [view, scope] of [
    ["States", ".specimen"],
    ["Playground", ".sample"],
  ]) {
    await page.click("#tabs button:text-is('" + view + "')")
    for (const label of ["Ink", "Violet"]) {
      await page.selectOption("#grid [name=color]", { label })
      await checkEdge(page.locator(scope + " input").first())
    }
  }
  assert.equal(await page.locator(".canvas.night").count(), 1)
  await page.click("#cats [href='#actions']")
  const reading = page.frameLocator("[data-id=preview-theme] iframe")
  const passage = reading.locator("section")
  const toggleReading = reading.getByRole("button", { name: "Night reading" })
  assert.equal(await paint(passage), "rgb(255, 255, 255)")
  await toggleReading.click()
  assert.equal(await paint(passage), "rgb(25, 32, 52)")
  await toggleReading.click()
  assert.equal(await paint(passage), "rgb(255, 255, 255)")
  await page.click("#cats [href='#buttons']")
  const pin = page.frameLocator("[data-id=pin-action] iframe").locator("button")
  await pin.click()
  for (let i = 0; i < 2; i++) {
    assert.equal(
      await pin.evaluate(
        (el) => getComputedStyle(el, "::after").backgroundColor,
      ),
      "rgb(255, 255, 255)",
    )
    await page.click("#theme")
  }
  const grouped = page.frameLocator("[data-id=grouped] iframe")
  for (const expected of ["rgb(201, 202, 255)", "rgb(20, 17, 45)"]) {
    await grouped.locator("input:checked").press("ArrowRight")
    assert.equal(
      await grouped
        .locator("input:focus-visible+span")
        .evaluate((el) => getComputedStyle(el).outlineColor),
      expected,
    )
    await page.click("#theme")
  }
  await page.click("#cats [href='#reveals']")
  const word = page
    .frameLocator("[data-id=outline-text] iframe")
    .locator("main div")
  for (const expected of ["rgb(219, 228, 255)", "rgb(22, 35, 55)"]) {
    await page
      .locator("[data-id=outline-text] .transport input:enabled")
      .evaluate((el) => {
        el.value = 0
        el.dispatchEvent(new Event("input"))
      })
    assert.equal(
      await word.evaluate((el) => getComputedStyle(el).webkitTextStrokeColor),
      expected,
    )
    await page.click("#theme")
  }
  await page.click("#cats [href='#dashboards']")
  const budget = page.frameLocator("[data-id=spend-plan] iframe")
  for (let i = 0; i < 2; i++) {
    assert.equal(await paint(budget.locator("main div")), "rgb(232, 188, 120)")
    assert.equal(await paint(budget.locator("main i")), "rgb(35, 72, 134)")
    await page.click("#theme")
  }
  const storage = page.frameLocator("[data-id=storage-report] iframe")
  for (const color of ["rgb(84, 218, 187)", "rgb(30, 73, 124)"]) {
    assert.equal(
      await storage
        .locator("span")
        .first()
        .evaluate((el) => getComputedStyle(el, "::before").backgroundColor),
      color,
    )
    assert(
      (
        await storage
          .locator(".bar")
          .evaluate((el) => getComputedStyle(el).backgroundImage)
      ).includes(color),
    )
    await page.click("#theme")
  }
  await page.click("#cats [href='#inputs']")
  for (const decoration of ["underline", "none"]) {
    for (const id of ["tabs", "rating"]) {
      const selected = page
        .frameLocator("[data-id=" + id + "] iframe")
        .locator("label:has(:checked)")
      assert.equal(
        await selected.evaluate(
          (el) => getComputedStyle(el).textDecorationLine,
        ),
        decoration,
      )
    }
    await page.click("#theme")
  }
  await page.click("#cats [href='#data']")
  const peak = page
    .frameLocator("[data-id=chart] iframe")
    .locator("span:nth-child(6)")
  for (const color of ["rgb(188, 199, 255)", "rgb(37, 56, 191)"]) {
    assert.equal(
      await peak.evaluate(
        (el) => getComputedStyle(el, "::before").backgroundColor,
      ),
      color,
    )
    await page.click("#theme")
  }
  for (const [section, id] of [
    ["navigation", "rail-nav"],
    ["authentication", "account-chooser"],
  ]) {
    await page.click("#cats [href='#" + section + "']")
    const choices = page
      .frameLocator("[data-id=" + id + "] iframe")
      .locator("button")
    await choices.first().click()
    await choices.nth(1).click()
    await choices.nth(1).blur()
    const decoration = (el) => getComputedStyle(el).textDecorationLine
    assert.equal(await choices.nth(1).evaluate(decoration), "underline")
    assert.equal(await choices.first().evaluate(decoration), "none")
    await page.click("#theme")
    assert.equal(await choices.nth(1).evaluate(decoration), "none")
    await page.click("#theme")
    assert.equal(await choices.nth(1).evaluate(decoration), "underline")
  }
  await page.click("#cats [href='#surfaces']")
  const ticket = page
    .frameLocator("[data-id=ticket-cut] iframe")
    .locator("main")
  assert.equal(await paint(ticket), "rgb(255, 191, 98)")
  await page.click("#cats [href='#data']")
  for (const [view, scope] of [
    ["States", ".specimen"],
    ["Playground", ".sample"],
  ]) {
    await page.click("#tabs button:text-is('" + view + "')")
    await page.selectOption("#grid [name=color]", { label: "Ink" })
    const meter = page.locator(scope + " progress").first()
    assert.equal(await paint(meter), "rgb(230, 229, 240)")
    assert.equal(
      await meter.evaluate(
        (el) => getComputedStyle(el.parentElement).backgroundColor,
      ),
      "rgb(37, 38, 51)",
    )
  }
  await page.click("#theme")
  assert.equal(await page.locator(".canvas.night").count(), 0)
  await page.click("a.brand")
  await checkDirectory()
  assert.equal(await paint(tileDemo), demoDay)
  assert.equal(await paint(tileField), tileDay)
  await page.click("#guide")
  await page.keyboard.press("Escape")
  await page.waitForSelector("#modal", { state: "hidden" })
  assert.equal(await page.evaluate(() => document.activeElement.id), "guide")
  await page.keyboard.press("/")
  assert.equal(await page.evaluate(() => document.activeElement.id), "guide")
  await page.keyboard.press("Control+k")
  await page.keyboard.type("orbital loader")
  assert.equal(await page.locator(".card").count(), 1)
  await page.fill("#query", "")
  for (const section of sections) {
    await page.click(".view[href='#" + section.id + "']")
    await page.waitForFunction(
      (id) => document.querySelector("#jump").value === id,
      section.id,
    )
    await page.waitForSelector(".subheading")
    assert.equal(
      await page.locator(".subheading").count(),
      section.topics.length,
    )
    assert.equal(
      await page.locator(".card").count(),
      section.topics.length * (section.wide ? 2 : 3),
    )
    await page.click("#options button:text-is('All examples')")
    await expectItems(section.topics.flatMap((t) => t.items))
    for (const topic of section.topics) {
      await page.click("#cats" + " [href='#" + topic.id + "']")
      await page.waitForFunction(
        (title) => document.querySelector("h1").textContent === title,
        topic.title,
      )
      await expectItems(topic.items)
      assert.equal(
        await page.locator(".groupLabel").count(),
        Object.keys(topic.groups).length,
      )
      const group = Object.keys(topic.groups)[1]
      await page
        .locator(".groupFilters button")
        .filter({ hasText: group })
        .first()
        .click()
      await expectItems(topic.groups[group])
      await page.click(".groupFilters button:text-is('All')")
      await expectItems(topic.items)
    }
    await page.click("#trail [href='#library']")
    await checkDirectory()
  }
  await page.click(".tile[href='#buttons']")
  await expectItems(ids("buttons"))
  await page.click('.anchors button[data-target="grouped"]')
  assert.equal(await page.evaluate(() => location.hash), "#buttons/grouped")
  await page.reload()
  await page.waitForSelector("[data-id=grouped] h2:focus")
  await page.fill("#query", "button")
  await page.waitForSelector(".found")
  assert.equal(await page.evaluate(() => scrollY), 0)
  await page.fill("#query", "")
  await page.click("#options button:text-is('Groups')")
  const groupedButtons = [
    "grouped",
    "split",
    "zoom-bar",
    "format-bar",
    "tag-row",
  ]
  await expectItems(groupedButtons)
  for (const view of ["Grid", "Gallery"]) {
    await page.click("#tabs button:text-is('" + view + "')")
    await expectItems(groupedButtons)
    assert.equal(
      await page.textContent(".groupFilters [aria-pressed=true]"),
      "Groups",
    )
  }
  await page.click('[data-id="split"] .inlineCode')
  await page.click('[data-id="split"] .quickcopy')
  await page.waitForSelector('[data-id="split"] output:not(:empty)')
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    copied("split"),
  )
  await page.click("#tabs button:text-is('States')")
  assert.equal(await page.locator(".specimen").count(), 25)
  await page.selectOption(".matrixControls [name=size]", "L")
  assert.equal(
    await page
      .locator(".specimen button")
      .first()
      .evaluate((el) => getComputedStyle(el).fontSize),
    "17px",
  )
  await page.click("#tabs button:text-is('Playground')")
  await page.click('[data-preset="Split"]')
  await page.fill(".adjust [name=label]", "class=4 Save & <publish>")
  await page.selectOption(".adjust [name=color]", { label: "Green" })
  await page.check(".adjust [name=disabled]")
  assert.equal(await page.locator(".sample button:disabled").count(), 2)
  for (const format of ["React", "Vue", "Blade", "HTML"]) {
    await page.selectOption(".codebar select", format)
    await page.click(".codebar button")
    await page.waitForSelector(".workspace output:not(:empty)")
    const code = await page.textContent(".workspace code")
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      code,
    )
    assert(
      code.includes("#087050") &&
        code.includes("class=4 Save &#38; &#60;publish&#62;"),
    )
    assert.match(code, /light-dark\(/)
    assert(code.includes("--wml-host-scheme"))
    if (format === "React") assert.equal(code.match(/className=/g)?.length, 3)
    if (format === "Vue") assert(code.includes("<style scoped>"))
  }
  await page.selectOption(".codebar select", "Vue")
  await page.click(".workbar button")
  await page.fill("#query", "button")
  await page.waitForSelector(".found")
  await page.fill("#query", "")
  assert.equal(
    await page.inputValue(".adjust [name=label]"),
    "class=4 Save & <publish>",
  )
  assert.equal(await page.inputValue(".codebar select"), "Vue")
  assert.equal(
    await page.locator(".canvas.night .sample button:disabled").count(),
    2,
  )
  await page.click(".adjust button")
  assert.equal(await page.inputValue(".codebar select"), "HTML")
  assert.equal(await page.inputValue(".adjust [name=label]"), "Create project")
  await page.click("#trail a[href='#library']")
  await checkDirectory()
  await page.click(".view[href='#motion']")
  await page.waitForSelector("[data-id=orbit] .transport input:enabled")
  await page.locator("[data-id=orbit] .transport input").evaluate((el) => {
    el.value = 50
    el.dispatchEvent(new Event("input"))
  })
  assert.equal(
    await page.textContent("[data-id=orbit] .transport small"),
    "2.4 / 4.8s",
  )
  await page
    .locator("[data-id=wipe] .transport input:enabled")
    .evaluate((el) => {
      el.value = 50
      el.dispatchEvent(new Event("input"))
    })
  const clip = await page
    .frameLocator("[data-id=wipe] iframe")
    .locator("main > div")
    .evaluate((el) => getComputedStyle(el).clipPath)
  const inset = Number(clip.match(/([\d.]+)%/)?.[1])
  assert(inset > 0 && inset < 100, "Expected a partial wipe, got " + clip)
  const orbitBody = page.frameLocator("[data-id=orbit] iframe").locator("body")
  const original = await paint(orbitBody)
  await page.click("#theme")
  const dot = page
    .frameLocator("[data-id=orbit] iframe")
    .locator(".orbit i")
    .first()
  assert.equal(
    await dot.evaluate((el) => getComputedStyle(el, "::after").backgroundColor),
    "rgb(173, 153, 255)",
  )
  assert.notEqual(await paint(orbitBody), original)
  assert.equal(await page.inputValue("[data-id=orbit] .transport input"), "50")
  await reloadFrame("[data-id=orbit] iframe", () =>
    page.click("#options .outline"),
  )
  assert.notEqual(await paint(orbitBody), original)
  await page.click("#options button:text-is('CSS')")
  const arc = page.frameLocator("[data-id=arc] iframe").locator("main i")
  assert.deepEqual(
    await arc.evaluate((el) => [
      getComputedStyle(el).borderTopColor,
      getComputedStyle(el).borderRightColor,
    ]),
    ["rgb(157, 242, 201)", "rgb(71, 73, 100)"],
  )
  await page.click("#theme")
  assert.equal(
    await page.locator(".transport").count(),
    records.filter((r) => r.category === "Motion" && r.tech === "HTML/CSS")
      .length,
  )
  await page.check("#options input")
  await page.waitForSelector("#options .outline:disabled")
  assert.equal(await page.locator(".transport :enabled").count(), 0)
  await page.uncheck("#options input")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.waitForSelector("#options input:disabled")
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.waitForSelector("#options input:enabled")
  await page.fill("#query", "light & glow")
  await page.click("#tabs button:text-is('Collections')")
  assert.equal(await page.locator(".found a").count(), 1)
  assert.equal(await page.locator(".card").count(), 0)
  await page.click("#tabs button:text-is('Examples')")
  assert.equal(await page.locator(".found a").count(), 0)
  await expectItems(ids("lighting"))
  await page.click("#trail a[href='#library']")
  await checkDirectory()
  await page.fill("#query", "light & glow")
  await expectItems(ids("lighting"))
  await page.click("#clearSearch")
  await page.click("#toggle")
  await page.check("#tech input[value='Vue']")
  await expectItems(indexLibrary(records).map((r) => r.id))
  await page.click("#reset")
  await page.click("#toggle")
  await page.click("#allLink")
  await page.click('[data-id="save"] .meta button:last-child')
  await page.click("#cats [href='#saved']")
  await expectItems(["save"])
  await page.reload()
  await expectItems(["save"])
  await page.fill("#query", "  ")
  await page.click('[data-id="save"] .meta button:last-child')
  await expectItems([])
  assert.equal(await page.textContent("#count"), "0")
  await page.fill("#query", "no-such-example")
  assert.match(await page.textContent(".empty"), /No matches/)
  await page.click("#cats [href='#all']")
  await expectItems(indexLibrary(records).map((r) => r.id))
  for (const r of records) {
    const open = page.locator(
      '[data-id="' + r.id + '"] .meta>button:first-child',
    )
    // Avoid scrolling through and mounting every intervening grid thumbnail.
    if (r.project) await open.evaluate((button) => button.click())
    else await open.click()
    const frame = page.frameLocator("#preview")
    await frame.locator("body > :first-child").waitFor({ state: "attached" })
    await page.click("#copy")
    await page.waitForSelector("#feedback:not(:empty)")
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      copied(r.id),
    )
    if (r.id === "display-density") {
      await page.selectOption("#width", "320px")
      const listHeight = () =>
        frame.locator("ul").evaluate((el) => el.offsetHeight)
      const before = await listHeight()
      await frame.getByLabel("Airy").check()
      assert((await listHeight()) > before)
      assert(
        await frame
          .locator("fieldset")
          .evaluate(
            (el) =>
              el.scrollWidth <= el.clientWidth &&
              [...el.querySelectorAll("label")].every(
                (l) => l.scrollWidth <= l.clientWidth,
              ),
          ),
      )
      await page.selectOption("#width", { index: 0 })
    }
    if (r.id === "slide-over") {
      await page.selectOption("#width", "320px")
      assert(
        await frame.locator("main").evaluate(async (panel) => {
          await Promise.all(
            panel.getAnimations({ subtree: true }).map((a) => a.finished),
          )
          const b = panel.getBoundingClientRect()
          return [...panel.querySelectorAll("h2,p")].every((el) => {
            const box = el.getBoundingClientRect()
            return (
              box.left >= b.left &&
              box.right <= b.right &&
              el.scrollWidth <= el.clientWidth
            )
          })
        }),
      )
      await page.selectOption("#width", { index: 0 })
    }
    if (r.id === "split-editor") {
      await frame.locator("input").fill("## Autumn")
      await frame.locator("textarea").fill("<b>Rain</b>")
      assert.equal(await frame.locator("h2").textContent(), "Autumn")
      assert.equal(await frame.locator("p").textContent(), "<b>Rain</b>")
    }
    if (r.group === "Optional notes") {
      const field = frame.locator("textarea")
      const box = frame.getByRole("checkbox")
      assert(await field.isDisabled())
      await box.check()
      await field.fill("test")
      assert.equal(
        await frame.locator("#remaining").textContent(),
        "136 characters left",
      )
      await box.uncheck()
      assert((await field.isDisabled()) && (await field.isHidden()))
    }
    if (r.group === "Spend target") {
      const slider = frame.getByRole("slider", {
        name: "Quantity",
        exact: true,
      })
      await slider.press("End")
      assert.equal(await slider.inputValue(), "5")
      const max = await frame.locator("progress").evaluate((el) => el.max)
      assert.equal(
        await frame.locator("strong").textContent(),
        "Subtotal €" + (max / 3) * 5,
      )
      assert.equal(
        await frame.locator("output").textContent(),
        "Free delivery unlocked",
      )
      await slider.press("Home")
      assert.equal(await slider.inputValue(), "1")
      assert.equal(
        await frame.locator("output").textContent(),
        "€" + (max / 3) * 2 + " to free delivery",
      )
    }
    if (r.group === "Command tiles" || r.group === "Breadcrumb") {
      const targets = await frame
        .locator("nav a")
        .evaluateAll(
          (links) =>
            links.filter(
              (a) => a.hash && document.getElementById(a.hash.slice(1)),
            ).length,
        )
      assert.equal(targets, r.group === "Command tiles" ? 3 : 2)
    }
    if (["Stage selector", "Step navigation"].includes(r.group)) {
      if (r.group === "Stage selector")
        await frame.locator("select").selectOption({ index: 1 })
      else await frame.locator("button").last().click()
      assert.deepEqual(
        await frame.locator(".route li").evaluateAll((items) =>
          items.map((item) => item.getAttribute("aria-current")),
        ),
        [null, "step", null],
        r.id,
      )
    }
    if (r.group === "Title check") {
      const field = frame.locator("input")
      await field.fill("A")
      assert.equal(await field.getAttribute("aria-invalid"), "true")
      await field.fill("ABC")
      assert.equal(await field.getAttribute("aria-invalid"), "false")
    }
    if (r.group === "Allocation model") {
      await frame.locator('input[type="range"]').press("End")
      assert.ok(
        await frame.locator("progress").evaluate((p) => p.value === p.max),
        r.id,
      )
    }
    if (r.project && !/@keyframes|transition:|\.animate\(/.test(r.source)) {
      // Static and live snapshots are checked for every collection above.
      assert.equal(await frame.locator("article").count(), 1, r.id)
      await page.click("#close")
      continue
    }
    if (r.id === "studio-nav") {
      const menu = frame.getByRole("button", { name: "Menu" })
      await page.selectOption("#width", "320px")
      await menu.press("Enter")
      assert.equal(await menu.getAttribute("aria-expanded"), "true")
      await frame.getByText("Work", { exact: true }).press("Escape")
      assert.equal(await menu.getAttribute("aria-expanded"), "false")
      await page.selectOption("#width", { index: 0 })
    }
    if (r.id === "pager") {
      await frame.getByText("Next").press("Enter")
      assert.equal(await frame.locator("output").textContent(), "Rain · Mist")
      await frame.getByText("3", { exact: true }).click()
      assert(await frame.getByText("Next").isDisabled())
    }
    if (r.id === "lamp-color") {
      await frame.getByLabel("Rust").press("ArrowRight")
      assert.equal(
        await frame.locator("svg").evaluate((el) => getComputedStyle(el).color),
        "rgb(23, 98, 85)",
      )
    }
    if (r.id === "shipping-meter") {
      await frame.locator("select").selectOption("4")
      assert.equal(
        await frame.locator("p").textContent(),
        "Free shipping unlocked",
      )
      await frame.locator("select").selectOption("1")
      assert.equal(await frame.locator("p").textContent(), "€45 to go")
    }
    if (r.id === "gift-wrap") {
      const field = frame.getByLabel("Gift note")
      const toggle = frame.getByLabel("Wrap as a gift")
      assert(await field.isHidden())
      await toggle.check()
      await field.fill("Enjoy")
      assert.equal(
        await frame.locator("output").textContent(),
        "75 characters left",
      )
      await toggle.uncheck()
      assert(await field.isHidden())
      assert(await field.isDisabled())
    }
    if (r.id === "code-confirm") {
      for (const [sample, result] of [
        ["123456", "Try 234567"],
        ["234567", "Sample matches"],
      ]) {
        await frame.locator("input").fill(sample)
        await frame.locator("input").press("Enter")
        await frame.getByText(result, { exact: true }).waitFor()
      }
    }
    if (r.id === "timeout-dialog") {
      await frame.getByText("Show timeout warning").click()
      await page.keyboard.press("Escape")
      await frame.getByText("Preview · Dismissed").waitFor()
      await frame.getByText("Show timeout warning").click()
      await frame.getByText("Stay signed in").click()
      await frame.getByText("Preview · Extended").waitFor()
    }
    if (r.id === "focus-day") {
      const agenda = frame.locator("output")
      const monday = await agenda.innerText()
      assert.equal(monday, "09:00 · Critique\n13:00 · Focus time")
      await frame.getByLabel("Tuesday").check()
      assert.match(await agenda.innerText(), /Planning\n/)
      await frame.getByLabel("Monday").check()
      assert.equal(await agenda.innerText(), monday)
    }
    if (r.id === "sales-view") {
      await frame.locator("select").selectOption("Month")
      assert.equal(await frame.locator("output").textContent(), "€3640")
      assert.equal(await frame.locator(".bars div").count(), 4)
    }
    if (r.id === "support-board") {
      await frame.getByLabel("Urgent only").check()
      await frame.getByRole("button", { name: "Resolve late parcel" }).click()
      assert.equal(
        await frame.locator("output").textContent(),
        "2 open · 1 shown",
      )
    }
    if (r.id === "seat-price") {
      await frame.locator("input").press("ArrowRight")
      assert.equal(
        await frame.locator("output").textContent(),
        "7 seats · €56/month",
      )
    }
    if (r.id === "undo") {
      await frame.locator("button").click()
      await frame.getByText("Proposal archived").waitFor()
      await frame.locator("button").click()
      await frame.getByText("Proposal · Inbox").waitFor()
    }
    if (r.id === "key-action") {
      const field = frame.locator("output")
      for (const [key, code] of [
        ["j", "KeyJ"],
        ["∆", "KeyJ"],
        ["j", "KeyY"],
      ]) {
        await field.evaluate((el) => {
          el.value = ""
        })
        await frame
          .locator("button")
          .dispatchEvent("keydown", { key, code, altKey: true, bubbles: true })
        assert((await field.textContent()).length > 0)
      }
    }
    if (r.id === "view-order") {
      const field = frame.locator("select")
      for (const [sort, name] of [
        ["title", "Atlas.svg"],
        ["size", "Studio.png"],
        ["recent", "Notes.pdf"],
      ]) {
        await field.selectOption(sort)
        assert(
          (await frame.locator("li").first().textContent()).startsWith(name),
        )
      }
    }
    if (r.id === "rental") {
      await frame.locator("select").selectOption("29")
      const days = frame.locator("input")
      await days.press("End")
      assert.equal(await frame.locator("output").textContent(), "7 days · €203")
      await days.press("Home")
      assert.equal(await frame.locator("output").textContent(), "1 day · €29")
    }
    if (r.id === "leave-edit") {
      const draft = frame.locator("input")
      await draft.fill("New draft")
      await frame.getByText("Leave editor").click()
      await page.keyboard.press("Escape")
      await frame.getByText("Kept edits").waitFor()
      assert.equal(await draft.inputValue(), "New draft")
      await frame.getByText("Leave editor").click()
      await frame.getByText("Discard").click()
      await frame.getByText("Original restored").waitFor()
      assert.equal(await draft.inputValue(), "Field notes")
    }
    if (r.id === "invoice") {
      const field = frame.locator("input")
      const result = frame.locator("output")
      for (const [amount, tax] of [
        ["0.06", "0.02"],
        ["0.10", "0.03"],
        ["100.02", "25.01"],
        ["0", "0.00"],
      ]) {
        await field.fill(amount)
        assert.equal(await result.textContent(), "VAT (25%) · €" + tax)
      }
      for (const invalid of ["", "-1", "1.001", "1000001"]) {
        await field.fill(invalid)
        assert.match(await result.textContent(), /^Enter/)
      }
    }
    if (r.id === "format-bar") {
      await frame.locator("button").first().click()
      assert.equal(
        await frame.locator("button").first().getAttribute("aria-pressed"),
        "true",
      )
    }
    if (r.id === "press") {
      const press = frame.locator("button")
      for (const mode of ["Static", "Live", "Reduced"]) {
        if (mode === "Reduced")
          await page.emulateMedia({ reducedMotion: "reduce" })
        else {
          await page.selectOption("#mode", mode)
          await page.waitForFunction((mode) => {
            const style = document
              .querySelector("#preview")
              .contentDocument.querySelector("style")
            return (
              style &&
              style.textContent.includes("@media all") === (mode === "Static")
            )
          }, mode)
        }
        await press.focus()
        const initial = await press.getAttribute("aria-pressed")
        await page.keyboard.down("Space")
        try {
          const transform = await press.locator("span").evaluate(async (el) => {
            await Promise.all(el.getAnimations().map((a) => a.finished))
            return getComputedStyle(el).transform
          })
          if (mode === "Live") assert.match(transform, /0\.94/)
          else assert.equal(transform, "none")
        } finally {
          await page.keyboard.up("Space")
        }
        assert.notEqual(await press.getAttribute("aria-pressed"), initial)
        const box = await press.boundingBox()
        await press.click({
          position: { x: 1, y: box.height / 2 },
          delay: 220,
        })
        assert.equal(await press.getAttribute("aria-pressed"), initial)
      }
      await page.emulateMedia({
        reducedMotion: "no-preference",
        forcedColors: "active",
      })
      await press.press("Space")
      const decoration = () =>
        press
          .locator("span")
          .evaluate((el) => getComputedStyle(el).textDecorationLine)
      assert.equal(await decoration(), "underline")
      await press.press("Space")
      assert.equal(await decoration(), "none")
      await page.emulateMedia({ forcedColors: "none" })
    }
    if (r.id === "board") {
      const task = frame.getByRole("button", { name: "Brief" })
      await task.press("Enter")
      assert.equal(
        await frame.locator("output").textContent(),
        "Brief moved to To do",
      )
    }
    if (r.id === "format-bar") {
      await frame.getByRole("button", { name: "Italic" }).press("Space")
      assert.equal(
        await frame
          .getByText("Field notes")
          .evaluate((el) => getComputedStyle(el).fontStyle),
        "italic",
      )
    }
    if (r.id === "seat-price") {
      await frame.locator("input").press("Home")
      assert.equal(
        await frame.locator("output").textContent(),
        "1 seat · €8/month",
      )
    }
    if (r.id === "cart") {
      await frame.locator("select").selectOption("3")
      assert.equal(
        await frame.locator("output").textContent(),
        "Subtotal · €72",
      )
    }
    if (r.id === "milestones") {
      await frame.getByLabel("Check mobile").check()
      assert.equal(await frame.locator("progress").getAttribute("value"), "2")
    }
    if (r.id === "quantity") {
      await frame.getByRole("button", { name: "Add one" }).click()
      assert.equal(await frame.locator("input").inputValue(), "3")
    }
    if (r.id === "sessions") {
      await frame.locator("select").selectOption({ index: 1 })
      await frame.getByText("Open studios").waitFor()
    }
    if (r.id === "receipt") {
      await frame.locator("input").check()
      assert.equal(await frame.locator("output").textContent(), "€30")
    }
    if (r.id === "mute") {
      await frame.locator("button").press("Enter")
      assert.equal(
        await frame.locator("button").getAttribute("aria-pressed"),
        "true",
      )
    }
    if (r.id === "rating") {
      await frame.locator("input:checked").press("ArrowLeft")
      assert.equal(await frame.locator("input:checked").inputValue(), "3")
    }
    if (r.id === "review") {
      await frame.locator("body>button").click()
      await frame.locator("[value=keep]").click()
      await frame.getByText("Kept edits").waitFor()
      await frame.locator("body>button").click()
      await page.keyboard.press("Escape")
      await frame.getByText("Canceled").waitFor()
    }
    if (r.id === "count") {
      await frame.locator("input").fill("Sketch")
      assert.equal(await frame.locator("output").textContent(), "54 remaining")
    }
    if (r.id === "files") {
      await frame.locator("input").fill("svg")
      assert.equal(await frame.locator("tbody tr:visible").count(), 1)
    }
    if (r.id === "save") {
      await frame.locator("button").click()
      assert.equal(
        await frame.locator("button").getAttribute("aria-pressed"),
        "true",
      )
      await page.screenshot({ path: "evidence/detail.png" })
      issues += await axe()
    }
    if (r.id === "disclosure") {
      await frame.locator("summary").press("Enter")
      assert(await frame.locator("details[open]").count())
    }
    const gesture = r.category === "Motion" && r.tech === "JavaScript"
    if (gesture) {
      await frame.locator("button").click()
      await page.waitForFunction(
        () =>
          document
            .querySelector("#preview")
            .contentDocument.querySelector("button").style.transform ||
          document.querySelector("#preview").contentDocument.getAnimations()
            .length,
        undefined,
        { timeout: 1600 },
      )
    }
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.waitForFunction(
      () =>
        !document.querySelector("#preview").contentDocument.getAnimations()
          .length,
    )
    if (gesture) {
      await frame.locator("button").click()
      await page.waitForTimeout(70)
      assert.equal(
        await frame
          .locator("body")
          .evaluate((el) => el.ownerDocument.getAnimations().length),
        0,
      )
      assert(
        await page.evaluate(
          () =>
            !document
              .querySelector("#preview")
              .contentDocument.querySelector("button").style.transform,
        ),
      )
    }
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await page.selectOption("#mode", "Static")
    if (gesture) await frame.locator("button:disabled").waitFor()
    await frame.locator("body").waitFor()
    await page.click("#close")
    await page.waitForSelector("#modal", { state: "hidden" })
    await page.emulateMedia({ reducedMotion: "no-preference" })
  }
  await page
    .locator(".meta>button:first-child")
    .filter({ hasText: "Bookmark button" })
    .click()
  await page.selectOption("#format", "React")
  await page.evaluate(() => {
    navigator.clipboard.writeText = () =>
      new Promise((resolve) => {
        window.finishCopy = resolve
      })
  })
  await page.click("#copy")
  await page.selectOption("#format", "Vue")
  await page.evaluate(() => window.finishCopy())
  assert.equal(await page.textContent("#feedback"), "")
  assert.equal(await page.textContent("#copy"), "Copy code")
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => {}
  })
  await page.click("#copy")
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => {
      throw Error("denied")
    }
  })
  await page.click("#copy")
  assert.equal(await page.textContent("#copy"), "Copy code")
  assert.match(await page.textContent("#feedback"), /unavailable/)
  assert.equal(
    await page.evaluate(() => window.getSelection().getRangeAt(0).toString()),
    await page.textContent("#source"),
  )
  assert.deepEqual(errors, [])
  assert.equal(issues, 0)
  console.log(records.length, "recipes checked")
} finally {
  await browser.close()
  await server.close()
}
