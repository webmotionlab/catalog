import { indexLibrary, sections } from "./sections.js"
import { chromium } from "playwright"
import AxeBuilder from "@axe-core/playwright"
import { readFile, mkdir } from "node:fs/promises"
import assert from "node:assert/strict"
import { createServer } from "vite"
const { records } = JSON.parse(await readFile("library.json"))
assert.equal(indexLibrary(records).length, records.length)
assert.equal(
  new Set(sections.flatMap((s) => [s.id, ...s.topics.map((t) => t.id)])).size,
  sections.length + sections.flatMap((s) => s.topics).length,
)
const server = await createServer({ server: { host: "127.0.0.1", port: 5192 } })
await server.listen()
const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
})
try {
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
  await page.waitForSelector(".card")
  await mkdir("evidence", { recursive: true })
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 920 })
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
  await blocked.goto(server.resolvedUrls.local[0])
  await blocked.click("#theme")
  await blocked.locator(".meta button:last-child").first().click()
  assert.equal(
    await blocked
      .locator(".meta button:last-child")
      .first()
      .getAttribute("aria-pressed"),
    "true",
  )
  await blocked.close()
  const expectItems = async (ids) => {
    await page.waitForFunction(
      (expected) =>
        Array.from(
          document.querySelectorAll(".card"),
          (c) => c.dataset.id,
        ).join() === expected.join(),
      ids,
    )
    assert.deepEqual(
      await page
        .locator(".card")
        .evaluateAll((cards) => cards.map((c) => c.dataset.id)),
      ids,
    )
  }
  await expectItems(sections.flatMap((s) => s.topics.map((t) => t.items[0])))
  const direct = await context.newPage()
  await direct.goto(server.resolvedUrls.local[0] + "#heroes")
  await direct.waitForSelector(".card")
  await direct.keyboard.press("Tab")
  await direct.keyboard.press("Enter")
  assert.equal(await direct.evaluate(() => location.hash), "#heroes")
  assert.equal(
    await direct.evaluate(() => document.activeElement.id),
    "heading",
  )
  assert.equal(await direct.locator(".card").count(), 4)
  await direct.close()
  await page.focus("#jump")
  await page.keyboard.type("actions", { delay: 55 })
  await page.waitForURL("**/#actions", { timeout: 3500 })
  await expectItems(sections[3].topics[0].items)
  assert.equal(await page.evaluate(() => document.activeElement.id), "jump")
  await page.goBack()
  await expectItems(sections.flatMap((s) => s.topics.map((t) => t.items[0])))
  await page.selectOption("#jump", "heroes")
  await expectItems(sections[0].topics[0].items)
  await page.click("#toggle")
  await page.check("#tech input[value='HTML/CSS']")
  assert.equal(await page.locator(".card").count(), 4)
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
  await page.click("#theme")
  await page.screenshot({ path: "evidence/dark.png", animations: "disabled" })
  issues += await axe()
  await page.click("#theme")
  await page.click("#guide")
  await page.keyboard.press("Escape")
  await page.waitForSelector("#modal", { state: "hidden" })
  assert.equal(await page.evaluate(() => document.activeElement.id), "guide")
  await page.keyboard.press("/")
  assert.equal(await page.evaluate(() => document.activeElement.id), "guide")
  await page.keyboard.press("Control+k")
  await page.keyboard.type("orbital")
  assert.equal(await page.locator(".card").count(), 1)
  await page.fill("#query", "")
  for (const section of sections) {
    await page.click(".view[href='#" + section.id + "']")
    await expectItems(section.topics.flatMap((t) => t.items))
    for (const topic of section.topics) {
      await page.click("#cats [href='#" + topic.id + "']")
      await page.waitForFunction(
        (title) => document.querySelector("h1").textContent === title,
        topic.title,
      )
      await expectItems(topic.items)
    }
    await page.click("#cats [href='#library']")
  }
  await page.fill("#query", "light & glow")
  await expectItems(sections[1].topics[0].items)
  await page.click("#clearSearch")
  await page.click("#toggle")
  await page.check("#tech input[value='Vue']")
  await expectItems(["save", "disclosure"])
  await page.click("#reset")
  await page.click("#toggle")
  await page.click('[data-id="save"] .meta button:last-child')
  await page.click("#cats [href='#saved']")
  await expectItems(["save"])
  await page.reload()
  await expectItems(["save"])
  await page.click('[data-id="save"] .meta button:last-child')
  await expectItems([])
  await page.click("#cats [href='#all']")
  await expectItems(indexLibrary(records).map((r) => r.id))
  for (const r of records) {
    await page
      .locator(".meta>button:first-child")
      .filter({ hasText: r.title })
      .click()
    const frame = page.frameLocator("#preview")
    await frame.locator("body > :first-child").waitFor({ state: "attached" })
    await page.click("#copy")
    await page.waitForSelector("#feedback:not(:empty)")
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      r.source,
    )
    if (r.id === "board") {
      const task = frame.getByRole("button", { name: "Brief" })
      await task.press("Enter")
      assert.equal(
        await frame.locator("output").textContent(),
        "Brief moved to To do",
      )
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
    if (r.engine || r.id === "bounce") {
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
    if (r.engine || r.id === "bounce") {
      await frame.locator("button").click()
      await page.waitForTimeout(70)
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
    if (r.engine || r.id === "bounce")
      await frame.locator("button:disabled").waitFor()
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
