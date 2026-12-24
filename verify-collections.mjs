import assert from "node:assert/strict"
import { sections } from "./sections.js"

export async function verifyCollections(browser, url, records) {
  const topics = sections.flatMap((s) => s.topics)
  assert.equal(records.length, 1000)
  assert.equal(topics.length, 48)
  assert.equal(records.filter((r) => r.group === "Complete page").length, 24)
  const projects = topics.filter((t) => t.categoryName)
  assert.equal(projects.length, 20)
  for (const topic of projects) {
    assert.equal(Object.keys(topic.groups).length, 5, topic.id)
    for (const ids of Object.values(topic.groups)) {
      assert.equal(ids.length, 6, topic.id)
      assert.equal(
        new Set(records.filter((r) => ids.includes(r.id)).map((r) => r.project))
          .size,
        6,
        topic.id,
      )
    }
  }
  const p = await browser.newPage({
    viewport: { width: 375, height: 852 },
    permissions: ["clipboard-read", "clipboard-write"],
  })
  const errors = []
  p.on("pageerror", (err) => errors.push(err.message))
  p.on("request", (req) => {
    if (req.method() !== "GET") errors.push(req.method())
  })
  try {
    await p.goto(url)
    await p.waitForSelector(".tile")
    assert.equal(await p.locator(".section-index a").count(), sections.length)
    assert(
      await p.evaluate(
        () =>
          document
            .querySelector(".section-index a:last-child")
            .getBoundingClientRect().bottom <=
          document.querySelector(".shelf").getBoundingClientRect().top,
      ),
    )
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    // Directory tiles load only nearby topics. All sources must rehydrate exactly.
    const docs = await p.evaluate(async () => {
      const { sorted, ensureTopic } = await import("/sources.js")
      if (sorted.every((r) => r.source))
        throw Error("All examples loaded up front")
      await Promise.all(
        [...new Set(sorted.map((r) => r.topic))].map(ensureTopic),
      )
      return Object.fromEntries(sorted.map((r) => [r.id, [r.source, r.still]]))
    })
    for (const r of records)
      assert(docs[r.id]?.[0] === r.source && docs[r.id][1] === r.still, r.id)
    // Check customized charts outside the preview wrapper at a phone width.
    const charts = await p.evaluate(
      async (samples) => {
        const { exportSource } = await import("/formats.js")
        const host = document.createElement("div")
        host.style.width = "320px"
        document.body.append(host)
        const failures = []
        for (const r of samples) {
          host.innerHTML = exportSource(
            r,
            r.tech,
            {},
            {
              size: "Large",
              font: "Mono",
              spacing: "Airy",
              primary: "#116252",
            },
          ).replaceAll("light-dark(", "unsupported-color(")
          const bounds = (el) => el.getBoundingClientRect()
          const heading = bounds(host.querySelector("h2"))
          const values = [
            ...host.querySelectorAll(".kit-plot span:first-child"),
          ]
          const bars = [...host.querySelectorAll(".kit-plot i")]
          if (
            !values.length ||
            getComputedStyle(bars[0]).backgroundColor !== "rgb(17, 98, 82)" ||
            values.some((el) => bounds(el).top < heading.bottom) ||
            bars.some((el) => bounds(el).bottom !== bounds(bars[0]).bottom) ||
            host.scrollWidth > 320
          )
            failures.push(r.id)
        }
        host.remove()
        return failures
      },
      records.filter((r) => r.source.includes('class="kit-plot"')),
    )
    assert.deepEqual(charts, [])
    // Package consumers embed documents outside the catalog's frame helpers.
    for (const id of [
      "software-pages-relay-notes-complete-page",
      records.find((r) => r.group === "Masthead").id,
    ]) {
      const target = await p.evaluate(async (source) => {
        const iframe = document.createElement("iframe")
        iframe.id = "embed"
        const loaded = new Promise(
          (resolve) => (iframe.onload = () => resolve()),
        )
        iframe.srcdoc = source
        document.body.append(iframe)
        await loaded
        const link = iframe.contentDocument.querySelector("nav a")
        link.click()
        return link.hash.slice(1)
      }, docs[id][0])
      await p
        .frameLocator("#embed")
        .locator("#" + target + ":focus")
        .waitFor()
      await p.locator("#embed").evaluate((el) => el.remove())
    }
    // Filtering invoices must leave the header alone and keep amounts aligned.
    await p.setContent(docs["invoice-totals"][0])
    for (const [status, total, rows] of [
      ["Unpaid", "€420", 2],
      ["Paid", "€180", 1],
      ["All", "€600", 3],
    ]) {
      await p.selectOption("select", status)
      assert.equal(await p.textContent("output"), "Total · " + total)
      assert.equal(await p.locator("[data-paid]:visible").count(), rows)
      assert(await p.locator(".intro strong").isVisible(), status)
    }
    // Stacked and inline links need a 24px target or equivalent spacing.
    for (const r of records.filter((r) =>
      ["Contents", "Complete page"].includes(r.group),
    )) {
      await p.setContent(docs[r.id][0])
      const small = await p
        .locator("nav a")
        .evaluateAll((links) =>
          links
            .map((el) => el.getBoundingClientRect().height)
            .filter((height) => height < 24),
        )
      assert.deepEqual(small, [], r.id)
    }
    await p.goto(url)
    await p.setViewportSize({ width: 1440, height: 940 })
    for (const [id, example] of [
      ["software-pages", "software-pages-relay-notes-complete-page"],
      ["activity-reports", "activity-reports-reading-room-monthly-volume"],
      ["product-views", "product-views-dawn-mug-color-picker"],
      ["booking-fields", "booking-fields-pottery-class-cost-estimate"],
      ["workspace-nav", "workspace-nav-studio-desk-side-rail"],
    ]) {
      await p.goto(url + "#" + id)
      await p.waitForSelector('[data-id="' + example + '"] iframe[data-ready]')
      assert.equal(await p.locator(".example").count(), 30)

      await p.selectOption(".project-choice select", { index: 1 })
      await p.waitForFunction(
        () => document.querySelectorAll(".example").length === 5,
      )
      await p.locator(".groupFilters button").nth(1).click()
      assert.equal(await p.locator(".example").count(), 1)
      await p.waitForSelector(".demo iframe[data-ready]")
      const f = p.frameLocator(".demo iframe")
      if (id === "software-pages") {
        await f.locator("nav a").last().click()
        assert.equal(await f.locator(":focus").getAttribute("id"), "about")
        await f.locator("summary").click()
        assert.equal(await f.locator("details[open]").count(), 1)
      } else if (id === "activity-reports") {
        const bars = f.locator(".kit-plot i")
        assert.equal(await bars.count(), 6)
        const paint = () =>
          bars.first().evaluate((el) => getComputedStyle(el).backgroundColor)
        const original = await paint()
        await p.click(".inlineTune")
        await p.click("[data-pair=Forest]")
        await p.click("#close")
        await p.waitForFunction(() => {
          const bar = document
            .querySelector(".demo iframe")
            ?.contentDocument?.querySelector(".kit-plot i")
          return (
            bar && getComputedStyle(bar).backgroundColor === "rgb(17, 98, 82)"
          )
        })
        assert.notEqual(await paint(), original)
        await p.click("#theme")
        assert.notEqual(await paint(), "rgb(17, 98, 82)")
        await p.click("#theme")
      } else if (id === "booking-fields") {
        await f.locator("input").press("ArrowRight")
        assert.match(await f.locator("output").textContent(), /44/)
      } else if (id === "workspace-nav" || id === "product-views") {
        if (id === "product-views") {
          await p.click("#theme")
          const finish = () =>
            f.locator("svg").evaluate((el) => getComputedStyle(el).color)
          const first = await finish()
          await f.locator("button").first().click()
          assert.equal(await finish(), first)
          await p.click("#theme")
          assert.equal(await finish(), first)
        }
        await f.locator("button").nth(1).click()
        assert.match(
          await f.locator("output").textContent(),
          id === "workspace-nav" ? /active projects/ : /Moss/,
        )
      }
      await p.click(".inlineCode")
      for (const format of ["Tailwind", "Vue", "React"]) {
        await p.selectOption(".exampleBar select", format)
        await p.click(".quickcopy")
        await p.waitForFunction(
          async () =>
            (await navigator.clipboard.readText()) ===
            document.querySelector(".example code").textContent,
        )
      }
    }

    // A failed chunk and a delayed deep link must not affect other controls.
    const slow = await browser.newPage()
    try {
      await slow.route("**/topics/software-pages.js*", (route) => route.abort())
      await slow.goto(url)
      await slow.evaluate(
        () =>
          (document.querySelector("#storage").textContent =
            "Storage unavailable"),
      )
      await slow.goto(url + "#software-pages")
      await slow.waitForSelector("#load-error button")
      let resume
      const hold = new Promise((resolve) => (resume = resolve))
      await slow.route("**/topics/booking-fields.js*", async (route) => {
        await hold
        await route.continue()
      })
      await slow.goto(
        url + "#booking-fields/booking-fields-pottery-class-cost-estimate",
      )
      await slow.waitForSelector("#grid [role=status]")
      await slow.focus("#query")
      resume()
      await slow.waitForSelector(".demo iframe[data-ready]")
      assert.equal(await slow.textContent("#storage"), "Storage unavailable")
      assert.equal(await slow.textContent("#load-error"), "")
      assert.equal(
        await slow.evaluate(() => document.activeElement.id),
        "query",
      )
    } finally {
      await slow.close()
    }
    // A completing gallery request must not reset newer user actions.
    const cold = await browser.newPage()
    try {
      const gates = {}
      for (const name of ["booking-fields", "buttons"]) {
        const hold = new Promise((resolve) => (gates[name] = resolve))
        await cold.route("**/topics/" + name + ".js*", async (route) => {
          await hold
          await route.continue()
        })
      }
      await cold.goto(url + "#booking-fields")
      await cold.waitForSelector("#grid [role=status]")
      const project = cold.locator(".project-choice select")
      await project.selectOption({ index: 1 })
      const pending = cold.waitForRequest("**/topics/buttons.js*")
      await cold.click("#design")
      await pending
      await project.focus()
      gates["booking-fields"]()
      await cold.waitForSelector(".demo iframe[data-ready]")
      assert.equal(await cold.locator(".example").count(), 5)
      assert(await project.evaluate((el) => document.activeElement === el))
      gates.buttons()
      await cold.waitForSelector("#modal[open] #tune")
    } finally {
      await cold.close()
    }
    assert.deepEqual(errors, [])
  } finally {
    await p.close()
  }
}
