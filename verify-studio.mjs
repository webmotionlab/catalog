import { createServer } from "vite"
import { build } from "esbuild"
import assert from "node:assert/strict"
import { chromium } from "playwright"
const s = await createServer({
  server: { host: "127.0.0.1", port: 5195, watch: null },
})
await s.listen()
const b = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
})
try {
  const p = await b.newPage({ viewport: { width: 360, height: 800 } })
  p.setDefaultTimeout(4000)
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  await p.goto(s.resolvedUrls.local[0] + "studio/index.html")
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  )
  await p.locator("#progress").press("Home")
  await p.locator("#progress").evaluate((el) => {
    el.value = 500
    el.dispatchEvent(new Event("input"))
  })
  assert.equal(
    await p.locator("#shape").evaluate((el) => el.style.transform),
    "translateX(0px)",
  )
  await p.click("#play")
  await p.waitForFunction(
    () => document.querySelector("#progress").value === "1000",
  )
  await p.selectOption("#mode", "Spring")
  await p.locator("#stiffness").press("End")
  await p.emulateMedia({ reducedMotion: "reduce" })
  await p.waitForSelector("#play:disabled")
  await p.emulateMedia({ reducedMotion: "no-preference" })
  for (const trigger of ["Playback", "Scroll"]) {
    await p.selectOption("#trigger", trigger)
    if (trigger === "Scroll") {
      for (const [top, expected] of [
        [-120, -88],
        [5000, 88],
      ]) {
        const transform = await p.locator("#scroll").evaluate((el, value) => {
          Object.defineProperty(el, "scrollTop", { value, configurable: true })
          el.dispatchEvent(new Event("scroll"))
          delete el.scrollTop
          return document.querySelector("#shape").style.transform
        }, top)
        assert.equal(transform, "translateX(" + expected + "px)")
      }
    }
    for (const format of ["CSS", "JavaScript", "GSAP", "Motion"]) {
      await p.selectOption("#format", format)
      const source = await p.inputValue("#code")
      const q = await b.newPage({ reducedMotion: "reduce" })
      q.on("pageerror", (e) => errors.push(e.message))
      await q.setContent(
        '<body style="height:300vh"><div class="sample">Test</div></body>',
      )
      if (format === "CSS") await q.addStyleTag({ content: source })
      else {
        const result = await build({
          stdin: {
            contents: source + "\nwindow.dispose=dispose",
            resolveDir: process.cwd(),
          },
          bundle: true,
          format: "iife",
          write: false,
        })
        await q.addScriptTag({ content: result.outputFiles[0].text })
      }
      const x = () =>
        q.evaluate(
          () =>
            new DOMMatrix(
              getComputedStyle(document.querySelector(".sample")).transform,
            ).m41,
        )
      await q.waitForTimeout(120)
      assert(
        Math.abs((await x()) - 88) < 1,
        format + " " + trigger + " " + (await x()) + errors,
      )
      await q.emulateMedia({ reducedMotion: "no-preference" })
      if (trigger === "Scroll")
        await q.evaluate(() =>
          scrollTo(
            0,
            (document.documentElement.scrollHeight - innerHeight) / 2,
          ),
        )
      await q.waitForTimeout(120)
      if (trigger === "Scroll")
        assert(Math.abs(await x()) < 1, format + " midpoint " + (await x()))
      else
        assert(Math.abs((await x()) - 88) > 0.1, format + trigger + (await x()))
      if (format !== "CSS") await q.evaluate(() => window.dispose())
      await q.close()
    }
  }
  assert.deepEqual(errors, [])
  console.log(
    "Studio playback, scroll, reduced motion and four export formats passed",
  )
} finally {
  await b.close()
  await s.close()
}
