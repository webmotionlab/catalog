import { chromium } from "playwright"
import { createServer } from "vite"
import assert from "node:assert/strict"
const server = await createServer({
  server: { host: "127.0.0.1", port: 5194, watch: null },
})
await server.listen()
const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
})
try {
  for (const width of [1280, 360]) {
    const page = await browser.newPage({
      viewport: { width, height: 800 },
      colorScheme: width === 360 ? "dark" : "light",
    })
    page.setDefaultTimeout(4500)
    const errors = []
    page.on("pageerror", (e) => errors.push(e.message))
    const d = page.locator("#discover")
    const click = (name, root = d) =>
      root.getByRole("button", { name, exact: true }).first().click()
    await page.goto(server.resolvedUrls.local[0])
    await page.click("#discoverOpen")
    await d.locator("iframe").first().waitFor()
    assert(await d.evaluate((e) => e.scrollWidth <= e.clientWidth))
    await click("Recently added")
    assert.match(await d.textContent(), /Recently added · 600/)
    await click("Playful")
    for (const project of ["Night Circuit", "Prism Hall"])
      await click(
        "Compare",
        d.locator("section").filter({ hasText: project + " · Complete page" }),
      )
    await click("Compare (2/2)")
    await d.locator("iframe").nth(1).waitFor()
    assert.equal(await d.locator("iframe").count(), 2)
    assert(await d.evaluate((e) => e.scrollWidth <= e.clientWidth))
    const first = d.frameLocator("iframe").first()
    const second = d.frameLocator("iframe").last()
    await first.locator("summary").click()
    assert.equal(await second.locator("details[open]").count(), 0)
    await second.locator("summary").click()
    await first.locator("summary").click()
    assert.equal(await second.locator("details[open]").count(), 1)
    await click("Open")
    await click("Collect", page.locator("#modal"))
    await d.locator("input").fill("My <test>")
    await click("Create and add")
    assert.equal(await d.locator("section").count(), 1)
    await page.reload()
    await page.click("#discoverOpen")
    await click("My <test> (1)")
    await click("Remove")
    await click("Delete empty collection")
    await click("Recently viewed")
    assert.equal(await d.locator("section").count(), 1)
    await click("Clear history")
    assert.equal(await d.locator("section").count(), 0)
    await click("Compare (2/2)")
    await click("Remove comparison")
    await click("Close")
    await page.goto(server.resolvedUrls.local[0] + "#loading/sync-files")
    await page.reload()
    await page.waitForSelector("[data-id=sync-files] .meta button:focus")
    await page.getByRole("checkbox", { name: "Reduced motion" }).check()
    await page.click("[data-id=sync-files] .meta button:first-child")
    await click("Compare", page.locator("#modal"))
    await click("Compare (2/2)", page.locator("#modal"))
    const frame = d.locator("iframe").last()
    await frame.waitFor({ state: "attached" })
    await page.waitForFunction(() =>
      [...document.querySelectorAll("#discover iframe")].some(
        (el) => el.recipe?.id === "sync-files" && !el.live,
      ),
    )
    await click("Open")
    await page.waitForSelector("#close:focus")
    const modal = page.locator("#modal")
    const oldTitle = await modal.locator("#modal-title").textContent()
    await modal
      .locator(".discoverTabs")
      .last()
      .locator("button")
      .first()
      .click()
    assert.notEqual(await modal.locator("#modal-title").textContent(), oldTitle)
    await click("Collect", modal)
    await d.locator("input").fill("Second")
    await click("Create and add")
    await click("Close")
    await click("Collect", modal)
    await click("Remove from Second")
    await click("Add to Second")
    await click("Close")
    const link = modal.getByRole("link", { name: "Permalink" })
    const url = await link.getAttribute("href")
    await link.click()
    await page.waitForURL("**/" + url)
    assert.deepEqual(errors, [])
    await page.close()
    console.log(width, "passed")
  }
} finally {
  await browser.close()
  await server.close()
}
