const aliases = [
  "signin login authentication password account",
  "purchase shopping cart basket checkout ecommerce",
  "price pricing plan subscription tier",
  "sidebar nav navigation menu wayfinding",
  "graph chart trends reports dashboard",
  "submit button action buttons",
  "modal overlay dialog popover",
  "loader spinner loading progress",
  "dark night theme",
  "faq questions disclosure accordion",
  "homepage landing hero marketing",
  "motion animation animate animated",
  "input fields form forms validation",
  "save bookmark favorite",
  "mobile responsive phone",
  "photo gallery image media",
  "notification toast alert feedback",
  "schedule event booking calendar",
].map((s) => s.split(" "))
export function search(items, query) {
  const words = (s) =>
    String(s)
      .toLowerCase()
      .match(/[a-z0-9]+/g) || []
  const terms = [
    ...new Set(
      words(query).filter(
        (w) =>
          ![
            "a",
            "an",
            "to",
            "the",
            "for",
            "with",
            "i",
            "need",
            "want",
            "show",
            "me",
          ].includes(w),
      ),
    ),
  ]
  if (!terms.length) return []
  const groups = terms.map((w) => [w, aliases.find((g) => g.includes(w)) || []])
  return items
    .map((r) => {
      const title = new Set(words(r.title + " " + r.id))
      const all = new Set(
        words(
          [
            r.description,
            r.topic?.title || r.topic,
            r.category,
            r.group,
            r.intent,
            r.engine,
            r.tech,
          ].join(" "),
        ),
      )
      return [
        r,
        groups.reduce(
          (n, [w, group]) =>
            n +
            (title.has(w)
              ? 9
              : all.has(w)
                ? 5
                : group.some((v) => title.has(v))
                  ? 3
                  : group.some((v) => all.has(v))
                    ? 1
                    : 0),
          0,
        ),
      ]
    })
    .filter(([, n]) => n)
    .sort((a, b) => b[1] - a[1])
    .map(([r]) => r)
}
