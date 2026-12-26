const $ = (id) => document.getElementById(id)
try {
  document.body.className =
    JSON.parse(localStorage.getItem("webmotionlab.theme")) === "dark"
      ? "dark"
      : "light"
} catch {}
const reduce = matchMedia("(prefers-reduced-motion: reduce)")
const controls = {}
function slider(root, id, name, min, max, value, step = 1) {
  const l = document.createElement("label")
  l.innerHTML = name + '<output></output><input type="range">'
  const input = l.querySelector("input")
  Object.assign(input, { min, max, step, value, id })
  controls[id] = input
  $(root).append(l)
}
slider("ease", "x1", "X₁", 0, 1, 0.25, 0.01)
slider("ease", "y1", "Y₁", -0.3, 1.3, 0.1, 0.01)
slider("ease", "x2", "X₂", 0, 1, 0.25, 0.01)
slider("ease", "y2", "Y₂", -0.3, 1.3, 1, 0.01)
slider("physics", "stiffness", "Stiffness", 60, 400, 170)
slider("physics", "damping", "Damping", 8, 40, 18)
slider("keys", "duration", "Duration (ms)", 300, 3000, 1200, 50)
slider("keys", "start", "Start (px)", -95, 95, -88)
slider("keys", "middle", "Halfway (px)", -95, 95, 0)
slider("keys", "end", "End (px)", -95, 95, 88)
let raf, values, positions, duration, scroll
function stop() {
  cancelAnimationFrame(raf)
  raf = 0
  $("play").textContent = "Play"
}
function sample(t) {
  const at = t * 100,
    i = Math.floor(at),
    f = at - i
  return positions[i] * (1 - f) + positions[Math.min(100, i + 1)] * f
}
function draw(t) {
  $("progress").value = t * 1000
  $("time").textContent = Math.round(t * duration) + " ms"
  $("shape").style.transform = "translateX(" + sample(t) + "px)"
  $("dot").setAttribute("cx", 300 * t)
  $("dot").setAttribute("cy", 130 - 90 * values[Math.round(t * 100)])
}
function update() {
  stop()
  const p = {}
  for (const [id, input] of Object.entries(controls)) {
    p[id] = Number(input.value)
    input.previousElementSibling.value = input.value
  }
  duration = p.duration
  const spring = $("mode").value === "Spring"
  scroll = $("trigger").value === "Scroll"
  $("physics").hidden = !spring
  $("ease").hidden = spring
  $("scroll").hidden = !scroll || reduce.matches
  $("play").disabled = scroll || reduce.matches
  $("notice").textContent = reduce.matches
    ? "Reduced motion · manual scrubbing only"
    : ""
  const cubic = (t, a, b) =>
    3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3
  let x = 0,
    v = 0
  values = Array.from({ length: 101 }, (_, i) => {
    if (spring) {
      if (i)
        for (let k = 0; k < 12; k++) {
          const dt = duration / 2400000
          v += dt * (p.stiffness * (1 - x) - p.damping * v)
          x += v * dt
        }
      return x
    }
    let a = 0,
      b = 1
    for (let k = 0; k < 22; k++) {
      const m = (a + b) / 2
      if (cubic(m, p.x1, p.x2) < i / 100) a = m
      else b = m
    }
    return cubic((a + b) / 2, p.y1, p.y2)
  })
  if (spring) {
    const residual = 1 - values[100]
    values = values.map((y, i) => y + residual * (i / 100) ** 3)
  }
  // Apply easing separately to each half, so the authored midpoint stays at 50% time.
  const leg = values
  values = leg.map((_, i) =>
    i <= 50 ? leg[i * 2] / 2 : (1 + leg[(i - 50) * 2]) / 2,
  )
  positions = values.map((y, i) =>
    Number(
      (i <= 50
        ? p.start + (p.middle - p.start) * 2 * y
        : p.middle + (p.end - p.middle) * (2 * y - 1)
      ).toFixed(2),
    ),
  )
  $("curve").setAttribute(
    "points",
    values.map((y, i) => [i * 3, 130 - 90 * y].join(",")).join(" "),
  )
  $("code").value = generate($("format").value)
  $("feedback").textContent = ""
  draw(reduce.matches ? 1 : scroll ? scrollFraction() : 0)
}
function generate(format) {
  const frames = positions.map((x) => "translateX(" + x + "px)")
  const last = frames.at(-1)
  if (format === "CSS")
    return (
      ".sample {transform:" +
      last +
      "}\n@media (prefers-reduced-motion:no-preference){\n@keyframes travel {\n" +
      frames.map((x, i) => i + "%{transform:" + x + "}").join("\n") +
      "\n}\n" +
      (scroll
        ? "@supports (animation-timeline:scroll()){.sample{animation:travel auto linear both;animation-timeline:scroll(root)}}"
        : ".sample{animation:travel " + duration + "ms linear both}") +
      "\n}"
    )
  const gsap = format === "GSAP",
    motion = format === "Motion"
  const header = gsap
    ? 'import { gsap } from "gsap"\n'
    : motion
      ? 'import { animate } from "motion"\n'
      : ""
  const create = gsap
    ? 'const player=gsap.timeline({paused:true}).set(el,{x:xs[0]}); for(const x of xs.slice(1))player.to(el,{x,duration:seconds/100,ease:"none"})'
    : motion
      ? 'const player=animate(el,{transform:frames},{duration:seconds,ease:"linear",autoplay:false})'
      : 'const player=el.animate({transform:frames},{duration:seconds*1000,fill:"both"});player.pause()'
  const seek = gsap
    ? "player.progress(t)"
    : motion
      ? "player.time=t*seconds"
      : "player.currentTime=t*seconds*1000"
  return (
    header +
    `const el=document.querySelector(".sample")
const original=el.style.transform
const xs=${JSON.stringify(positions)}
const frames=xs.map(x=>"translateX("+x+"px)")
const seconds=${duration / 1000}
const reduced=matchMedia("(prefers-reduced-motion:reduce)")
${create}
function sync(){
 player.pause()
 const t=reduced.matches?1:${scroll ? "Math.min(1,Math.max(0,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)))" : "0"}
 ${seek}
 ${scroll ? "" : "if(!reduced.matches)player.play()"}
}
reduced.addEventListener("change",sync)
${scroll ? 'addEventListener("scroll",sync,{passive:true});addEventListener("resize",sync)' : ""}
sync()
function dispose(){
 reduced.removeEventListener("change",sync)
 ${scroll ? 'removeEventListener("scroll",sync);removeEventListener("resize",sync)' : ""}
 ${gsap ? "player.revert()" : motion ? "player.stop()" : "player.cancel()"}
 el.style.transform=original
}`
  )
}
function scrollFraction() {
  const s = $("scroll")
  return Math.min(
    1,
    Math.max(0, s.scrollTop / Math.max(1, s.scrollHeight - s.clientHeight)),
  )
}
$("scroll").onscroll = () => {
  if (scroll && !reduce.matches) draw(scrollFraction())
}
$("progress").oninput = (e) => {
  stop()
  draw(+e.target.value / 1000)
}
$("play").onclick = () => {
  if (raf) return stop()
  const from = +$("progress").value / 1000
  const start = performance.now() - (from === 1 ? 0 : from * duration)
  function tick(now) {
    const t = Math.min(1, Math.max(0, (now - start) / duration))
    draw(t)
    if (t === 1) stop()
    else raf = requestAnimationFrame(tick)
  }
  $("play").textContent = "Pause"
  raf = requestAnimationFrame(tick)
}
$("reset").onclick = () => {
  stop()
  $("scroll").scrollTop = 0
  draw(reduce.matches ? 1 : 0)
}
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("code").value)
    $("feedback").textContent = "Copied"
  } catch {
    $("code").select()
    $("feedback").textContent = "Copy the selected code manually."
  }
}
for (const el of [
  ...Object.values(controls),
  $("trigger"),
  $("format"),
  $("mode"),
])
  el.oninput = update
reduce.addEventListener("change", update)
addEventListener("pagehide", stop)
update()
