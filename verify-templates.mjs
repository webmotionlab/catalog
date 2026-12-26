import { chromium } from "playwright"
import { readdirSync } from "node:fs"
import assert from "node:assert/strict"
const root = new URL("./public/templates/", import.meta.url)
const files = readdirSync(root).filter((name) => name !== "index.html")
assert.equal(files.length, 140)
const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
})
try {
  const failures = []
  for (const width of [360, 1280]) {
    const p = await browser.newPage({
      viewport: { width, height: 820 },
      colorScheme: width === 360 ? "dark" : "light",
    })
    p.setDefaultTimeout(2500)
    p.on("pageerror", (e) => failures.push([p.url(), e.message]))
    for (const file of files) {
      await p.goto(new URL(file, root).href)
      const problem = await p.evaluate(() => {
        const sections = [...document.querySelectorAll("body>main>section")]
        if (
          sections.length < 2 ||
          sections.some((s) => !s.querySelector("div"))
        )
          return "sections"
        if (document.documentElement.scrollWidth > innerWidth + 1)
          return "overflow"
        if (document.body.matches(".steps")) {
          document.querySelector("body>footer button:last-child").click()
          return
        }
        const detail = document.querySelector("details")
        if (detail) {
          const was = detail.open
          detail.querySelector("summary").click()
          if (detail.open === was) return "disclosure"
          return
        }
        const before = document.body.innerText
        const selects = [...document.querySelectorAll("select")]
        for (const field of selects) {
          field.selectedIndex = field.selectedIndex ? 0 : 1
          field.dispatchEvent(new Event("change", { bubbles: true }))
        }
        for (const field of document.querySelectorAll("input")) {
          if (field.type === "checkbox" || field.type === "radio") field.click()
          else {
            field.value =
              field.type === "range" || field.type === "number"
                ? field.max || "3"
                : "Testing"
            field.dispatchEvent(new Event("input", { bubbles: true }))
          }
        }
        if (document.body.innerText === before) {
          for (const button of document.querySelectorAll("main button"))
            button.click()
          if (document.body.innerText === before) return "No visible response"
        }
      })
      if (problem) failures.push([width, file, problem])
      if (file.startsWith("authentication-")) {
        const n = await p.locator("body>main>section").count()
        for (let i = 1; i <= n; i++) {
          await p.waitForSelector("#part-" + (i % n) + ":not([hidden])")
          if (i < n) await p.locator("body>footer button").last().click()
        }
      }
    }
    await p.close()
  }
  console.log(
    files.length,
    "templates at two widths",
    failures.length,
    "failures",
    failures.slice(0, 8),
  )
  assert.equal(failures.length, 0)
} finally {
  await browser.close()
}
