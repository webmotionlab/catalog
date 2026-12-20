export const sections = [
  {
    id: "components",
    category: "Components",
    title: "Components",
    topics: [
      {
        id: "buttons",
        title: "Buttons",
        items: [
          "primary",
          "secondary",
          "icons",
          "grouped",
          "split",
          "busy",
          "press",
          "danger",
        ],
      },
      {
        id: "inputs",
        title: "Form fields",
        items: [
          "email",
          "prefix",
          "validation",
          "password",
          "rating",
          "tabs",
          "count",
          "quantity",
        ],
      },
      {
        id: "actions",
        title: "Actions & dialogs",
        items: ["save", "mute", "review", "sort"],
      },
      {
        id: "data",
        title: "Data & details",
        items: ["chart", "disclosure", "meter", "timeline"],
      },
    ],
  },
  {
    id: "blocks",
    category: "Blocks",
    title: "Page sections",
    topics: [
      {
        id: "heroes",
        title: "Hero sections",
        items: ["ridge", "agency", "vinyl", "summit", "mono", "album", "hero"],
      },
      {
        id: "marketing",
        title: "Events & pricing",
        items: ["pricing", "ticket", "sessions", "questions"],
      },
      {
        id: "workspaces",
        title: "App layouts",
        items: ["board", "settings", "files", "receipt"],
      },
      {
        id: "footers",
        title: "Footers",
        items: ["studio-footer", "journal-footer", "store-footer"],
      },
    ],
  },
  {
    id: "motion",
    category: "Motion",
    title: "Motion",
    topics: [
      {
        id: "loading",
        title: "Loaders & progress",
        items: ["orbit", "scan", "dots", "progress"],
      },
      {
        id: "reveals",
        title: "Text & reveals",
        items: ["type", "underline", "trace", "postcard"],
      },
      {
        id: "gestures",
        title: "Button feedback",
        items: ["bounce", "lift", "pulse", "swing"],
      },
      {
        id: "transitions",
        title: "Transitions",
        items: ["wipe", "focus", "rise"],
      },
    ],
  },
  {
    id: "effects",
    category: "Effects",
    title: "Visual effects",
    topics: [
      {
        id: "lighting",
        title: "Light & glow",
        items: ["eclipse", "halo", "prism", "spot"],
      },
      {
        id: "surfaces",
        title: "Frames & textures",
        items: ["stamp", "frame", "weave", "ribbon"],
      },
      {
        id: "media",
        title: "Audio & imagery",
        items: ["wave", "duotone", "record", "compare"],
      },
      {
        id: "patterns",
        title: "Backgrounds",
        items: ["checker", "grid-paper", "dots-paper"],
      },
    ],
  },
]
export function indexLibrary(records) {
  const byId = new Map(records.map((r) => [r.id, r]))
  const indexed = []
  for (const section of sections) {
    for (const topic of section.topics) {
      for (const id of topic.items) {
        const recipe = byId.get(id)
        if (!recipe || recipe.category !== section.category)
          throw Error("Missing, repeated or misplaced recipe " + id)
        indexed.push({ ...recipe, section, topic })
        byId.delete(id)
      }
    }
  }
  if (byId.size || indexed.length !== records.length)
    throw Error(
      "Every recipe must have exactly one topic. Check " +
        [...byId.keys()].join(", "),
    )
  return indexed
}
