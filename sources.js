import { rows, variants } from "./generated/manifest.js"
import { indexLibrary } from "./sections.js"

export { variants }
export const records = rows.map(
  ([
    id,
    title,
    color,
    description,
    intent,
    timing,
    engine,
    formats,
    tech,
    category,
    project,
  ]) => ({
    id,
    title,
    color,
    description,
    intent,
    timing,
    engine,
    formats,
    tech,
    category,
    project,
  }),
)
export const sorted = indexLibrary(records)
const byId = new Map(sorted.map((r) => [r.id, r]))
const sources = import.meta.glob("./generated/topics/*.js")
const loading = new Map()
export function ensureTopic(topic) {
  if (!loading.has(topic.id)) {
    const chunk = sources["./generated/topics/" + topic.id + ".js"]
    const task = chunk()
      .then(({ default: entries }) => {
        for (const [id, source, still] of entries) {
          Object.assign(byId.get(id), {
            source,
            still:
              still ??
              source.replace("(prefers-reduced-motion: reduce)", "all"),
          })
        }
      })
      .catch((error) => {
        loading.delete(topic.id)
        throw error
      })
    loading.set(topic.id, task)
  }
  return loading.get(topic.id)
}
