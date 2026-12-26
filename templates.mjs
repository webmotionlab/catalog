import { items, get, snippet } from "./catalog-api.mjs"
import { mkdir, writeFile } from "node:fs/promises"
const pages = []
function page(type, name, rows, layout) {
  if (!rows.every(Boolean) || rows.length < 2) throw Error(name)
  pages.push({ type, name, rows, layout })
}
function projects(type, topic, orders, layout, count = 6) {
  const rows = items.filter((r) => r.topic.id === topic)
  const projects = [...new Set(rows.map((r) => r.project))]
  for (const [label, order] of orders) {
    for (const project of projects.slice(0, count)) {
      const choices = rows.filter((r) => r.project === project)
      page(
        type,
        project + " · " + label,
        order.map((i) => choices[i]),
        layout,
      )
    }
  }
}
for (const t of ["software", "event", "place"])
  projects("Landing", t + "-pages", [["Overview", [1, 2, 4]]], "story")
for (const t of ["software", "event"])
  projects("Landing", t + "-pages", [["Interactive tour", [1, 3, 4]]], "story")
for (const t of ["activity", "capacity", "finance", "team"])
  projects(
    "Dashboards",
    t + "-reports",
    [["Operations", [0, 2, 3, 4]]],
    "grid",
    5,
  )
for (const t of ["product", "bundle", "basket", "order"])
  projects(
    "Commerce",
    t + "-views",
    [
      [
        "Customer desk",
        t === "order"
          ? [1, 3, 4]
          : t === "basket"
            ? [0, 1, 2]
            : t === "product"
              ? [1, 2, 4]
              : [0, 2, 3],
      ],
    ],
    "grid",
    5,
  )
projects(
  "Portfolios",
  "studio-pages",
  [
    ["Work", [1, 2, 4]],
    ["Project finder", [1, 3, 4]],
  ],
  "story",
)
projects(
  "Portfolios",
  "studio-pages",
  [["Selected work", [2, 3, 4]]],
  "grid",
  3,
)
for (const t of ["workspace-nav", "settings-fields", "brief-fields"])
  projects("Admin", t, [["Workspace", [0, 2, 3, 4]]], "grid", 5)
projects(
  "Documentation",
  "guide-nav",
  [
    ["Guide", [0, 2, 3]],
    ["Reference", [1, 3, 4]],
  ],
  "guide",
  5,
)
for (const t of ["booking-fields", "profile-fields", "step-nav"])
  projects("Mobile", t, [["Pocket view", [0, 1, 4]]], "mobile", 5)
for (const line of [
  "Email sign-in|demo-login factor-picker code-confirm",
  "Return to workspace|account-chooser demo-login device-prompt",
  "New account|join-path signup-terms onboarding-name",
  "Invitation|team-invite signup-terms onboarding-name",
  "Passwordless|provider-choice magic-mail verify-steps",
  "Recovery|expired-link access-help magic-mail",
  "Verify address|signup-terms magic-mail verify-steps",
  "Trusted device|demo-login device-prompt device-list",
  "Authenticator|factor-picker code-confirm device-list",
  "Session renewal|timeout-dialog account-chooser demo-login",
  "Provider setup|provider-choice signup-terms onboarding-name",
  "Team access|team-invite account-chooser factor-picker code-confirm",
  "Device fallback|device-prompt access-help code-confirm",
  "Profile setup|join-path onboarding-name verify-steps",
  "Security review|account-chooser factor-picker device-prompt device-list",
]) {
  const [name, ids] = line.split("|")
  page("Authentication", name, ids.split(" ").map(get), "steps")
}
if (pages.length !== 140) throw Error("Template count")
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-")
const out = "public/templates/"
await mkdir(out, { recursive: true })
const base =
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">'
const css = `<style>body{margin:0 auto;padding:clamp(12px,4vw,48px);max-width:1120px;background:light-dark(#f5f6fa,#101119);color:light-dark(#16172b,#edf0ff);font:16px/1.5 system-ui}a{color:inherit;text-underline-offset:4px}body>header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding-bottom:22px;border-bottom:1px solid #83869960}body>header strong{font-size:clamp(22px,3vw,34px);letter-spacing:-.04em}body>nav{display:flex;gap:16px;flex-wrap:wrap;margin:20px auto}body>main{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;margin-block:24px}body>main>section{min-width:0;scroll-margin:20px}body>main>section>div{border-radius:8px;overflow-wrap:anywhere}body.mobile{max-width:440px}body.steps{max-width:600px}body.steps nav [aria-current]{font-weight:bold;text-decoration-thickness:3px}body>footer{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}body>footer button{padding:10px 18px;font:inherit}body>main>section[hidden]{display:none}@media(min-width:900px){.grid>main{grid-template-columns:repeat(2,minmax(0,1fr))}.grid>main>section:last-child:nth-child(odd){grid-column:1/-1}.guide>main{grid-template-columns:minmax(260px,1fr) minmax(0,2fr)}.guide>main>section:first-child{grid-row:span 2}}@media print{body.steps>main>section[hidden]{display:block}}</style>`
const stepper = `<footer><button type="button">Back</button><button type="button">Next</button></footer><script type="module">
const panels=[...document.querySelectorAll("body>main>section")]
const links=[...document.querySelectorAll("body>nav>a")]
const [back,next]=document.querySelectorAll("body>footer>button")
function update(){
const i=Math.max(0,panels.findIndex(p=>"#"+p.id===location.hash))
panels.forEach((p,j)=>{p.hidden=i!==j;links[j].removeAttribute("aria-current")})
links[i].setAttribute("aria-current","step")
back.disabled=i===0
next.textContent=i===panels.length-1?"Start over":"Next"
back.onclick=()=>location.hash=panels[i-1].id
next.onclick=()=>location.hash=panels[(i+1)%panels.length].id
if(location.hash)panels[i].focus()
}
addEventListener("hashchange",update);update()
</script>`
const files = new Set()
for (const p of pages) {
  p.file = slug(p.type + "-" + p.name) + ".html"
  if (files.has(p.file)) throw Error(p.file)
  files.add(p.file)
  const links = p.rows
    .map(
      (r, i) =>
        '<a href="#part-' + i + '">' + (r.project ? r.group : r.title) + "</a>",
    )
    .join("")
  const body = p.rows
    .map(
      (r, i) =>
        '<section tabindex="-1" aria-label="' +
        r.title +
        '" id="part-' +
        i +
        '">' +
        snippet(r) +
        "</section>",
    )
    .join("\n")
  await writeFile(
    out + p.file,
    base +
      "<title>" +
      p.name +
      "</title>" +
      css +
      '<body class="' +
      p.layout +
      '"><header><strong>' +
      p.name +
      "</strong><span>" +
      p.type +
      " / Demo</span></header>" +
      (p.layout === "steps"
        ? "<p>Interface walkthrough only. No account is created. Use sample values.</p>"
        : "") +
      '<nav aria-label="Sections">' +
      links +
      "</nav><main>" +
      body +
      "</main>" +
      (p.layout === "steps" ? stepper : "") +
      "</body></html>",
  )
}
const categories = [...new Set(pages.map((p) => p.type))]
const gallery = `<style>
body>nav a{text-decoration:none;border-bottom:2px solid transparent;padding:8px 0}
body>nav a[aria-current]{color:light-dark(#5432ca,#bcabff);border-color:currentColor}
#gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:26px 18px}
#gallery article{min-width:0}#gallery h3{margin:12px 0 4px;font-size:17px}
#gallery p{font-size:14px;margin:6px 0 14px}
#gallery h3 a{text-decoration:none}
#gallery article>a{font-size:14px}
#gallery .window{display:block;position:relative;overflow:hidden;border:1px solid #83869960;border-radius:8px;aspect-ratio:1.55;background:Canvas}
.window iframe{border:0;width:300%;height:300%;transform:scale(.33333);transform-origin:top left;pointer-events:none}
#search{padding:10px 12px;width:min(400px,100%);box-sizing:border-box;background:Canvas;color:inherit;border:1px solid #838699;border-radius:6px;font:inherit}
</style>`
const data = pages.map((p) => ({
  name: p.name,
  type: p.type,
  file: p.file,
  parts: p.rows.map((r) => (r.project ? r.group : r.title)).join(" · "),
}))
await writeFile(
  out + "index.html",
  base +
    "<title>Templates · WebMotionLab</title>" +
    css +
    gallery +
    `
<body><header><strong>Templates</strong><a href="/">WebMotionLab</a></header>
<p>140 standalone HTML templates. Try each section with independent sample data, then download the page to connect your own application.</p>
<input id="search" type="search" placeholder="Find a template or section" aria-label="Find a template or section">
<nav>${categories.map((t) => '<a href="#' + t + '">' + t + "</a>").join("")}</nav>
<h2 id="count" aria-live="polite"></h2><div id="gallery"></div>
<script type="module">
const pages=${JSON.stringify(data)}
const links=[...document.querySelectorAll("nav a")]
const root=document.querySelector("#gallery"),field=document.querySelector("#search")
let limit=9
function draw(){
 const chosen=links.find(a=>a.hash===location.hash)||links[0]
 for(const a of links)a.removeAttribute("aria-current")
 const query=field.value.trim().toLowerCase()
 if(!query)chosen.setAttribute("aria-current","page")
 const rows=pages.filter(p=>query?(p.name+" "+p.parts+" "+p.type).toLowerCase().includes(query):p.type===chosen.textContent)
 document.querySelector("#count").textContent=(query?"Search results":chosen.textContent)+" · "+rows.length
 root.replaceChildren()
 for(const p of rows.slice(0,limit)){
 const card=document.createElement("article")
 card.innerHTML='<a class="window" tabindex="-1" aria-hidden="true"><iframe inert tabindex="-1" loading="lazy"></iframe></a><h3><a></a></h3><p></p><a download>Download HTML</a>'
 const f=card.querySelector("iframe")
 f.title=p.name;f.src="./"+p.file
 for(const a of card.querySelectorAll("a"))a.href=f.src
 card.querySelector("h3 a").textContent=p.name
 card.querySelector("p").textContent=p.parts
 root.append(card)
 }
 document.querySelector("#more").hidden=rows.length<=limit
}
field.oninput=()=>{limit=9;draw()}
for(const a of links)a.onclick=()=>{field.value="";limit=9;if(location.hash===a.hash)draw()}
addEventListener("hashchange",()=>{field.value="";limit=9;draw()})
document.querySelector("#more").onclick=()=>{const n=limit;limit+=9;draw();root.children[n]?.querySelector("h3 a").focus()}
draw()
</script><button id="more" type="button">Show more</button></body></html>`,
)
