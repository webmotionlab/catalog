import collections from "./collections.json" with { type: "json" }
const additions = [
  ["wayfinding", "Wayfinding", "Site navigation"],
  ["forms", "Forms", "Forms"],
  ["reports", "Reports", "Dashboards & reports"],
  ["storefronts", "Commerce", "Storefronts"],
  ["landing", "Landing", "Landing pages"],
].map(([id, category, title]) => ({
  id,
  category,
  title,
  wide: true,
  topics: collections.filter((t) => t.categoryName === category),
}))
export const sections = [
  {
    id: "components",
    category: "Components",
    title: "Components",
    topics: [
      {
        id: "buttons",
        title: "Buttons",
        groups: {
          "Core actions": [
            "primary",
            "secondary",
            "danger",
            "full-action",
            "key-action",
            "file-download",
          ],
          "Icon actions": [
            "icons",
            "pin-action",
            "floating-add",
            "step-arrows",
          ],
          Groups: ["grouped", "split", "zoom-bar", "format-bar", "tag-row"],
          Feedback: ["press", "busy", "clap", "follow", "retry"],
        },
      },
      {
        id: "inputs",
        title: "Form fields",
        groups: {
          "Text fields": [
            "email",
            "prefix",
            "validation",
            "password",
            "search-clear",
            "bio",
            "count",
            "phone-number",
          ],
          Choices: ["rating", "tabs", "plan-choice", "mail-opt", "timezone"],
          "Numbers & dates": [
            "quantity",
            "budget-range",
            "event-date",
            "invoice",
          ],
          Specialized: ["swatch", "avatar-file", "otp"],
        },
      },
      {
        id: "actions",
        title: "Actions & dialogs",
        groups: {
          Confirmations: [
            "review",
            "remove-draft",
            "leave-edit",
            "invite-review",
          ],
          "Menus & choices": [
            "sort",
            "export-format",
            "share-menu",
            "view-order",
          ],
          Preferences: [
            "save",
            "mute",
            "compact-mode",
            "preview-theme",
            "lock-field",
          ],
          Notifications: ["dismiss", "undo", "status-pop"],
        },
      },
      {
        id: "data",
        title: "Data & details",
        groups: {
          Metrics: [
            "chart",
            "meter",
            "spark",
            "donut",
            "stack",
            "delta",
            "distribution",
          ],
          "Lists & tables": [
            "timeline",
            "leaderboard",
            "rate-table",
            "status-list",
          ],
          Details: ["disclosure", "metadata", "tree", "person", "diff"],
        },
      },
      {
        id: "cards",
        title: "Cards & lists",
        groups: {
          People: ["contact-pass", "byline-card", "reviewers-list"],
          Collections: ["reading-stack", "folder-summary", "swatch-book"],
          Activity: ["release-card", "trip-card", "training-log"],
        },
        standard: true,
      },
      {
        id: "feedback",
        title: "Alerts & feedback",
        groups: {
          "System notices": [
            "maintenance-window",
            "sync-offline",
            "quota-notice",
          ],
          "Task results": ["queued-export", "invite-sent", "failed-import"],
          "Empty states": ["inbox-clear", "empty-search", "first-board"],
        },
        standard: true,
      },
      {
        id: "tables",
        title: "Tables & reports",
        groups: {
          Finance: ["fee-summary", "ledger-lines", "budget-table"],
          Operations: ["shift-grid", "stock-ledger", "parcel-list"],
          Comparison: ["feature-matrix", "latency-table", "rank-trends"],
        },
        standard: true,
      },
      {
        id: "pickers",
        title: "Selection controls",
        groups: {
          Scheduling: ["weekday-pick", "visit-window", "reminder-time"],
          Preferences: ["display-density", "notice-channels", "locale-pick"],
          Products: ["finish-options", "size-bundle", "service-extras"],
        },
        standard: true,
      },
    ],
  },
  {
    id: "applications",
    category: "Applications",
    title: "Application UI",
    wide: true,
    topics: [
      {
        id: "navigation",
        title: "Navigation",
        groups: {
          "Site menus": [
            "studio-nav",
            "topic-flyout",
            "section-strip",
            "region-nav",
          ],
          Workspace: ["rail-nav", "folder-nav", "space-picker", "quick-find"],
          Wayfinding: [
            "crumb-trail",
            "jump-list",
            "letter-index",
            "history-stack",
          ],
          "Paging & steps": ["pager", "load-next", "chapter-nav", "step-trail"],
        },
      },
      {
        id: "ecommerce",
        title: "Ecommerce",
        groups: {
          "Product discovery": [
            "product-filter",
            "product-compare",
            "review-mix",
            "wish-shelf",
          ],
          "Product options": [
            "lamp-color",
            "fit-picker",
            "kit-builder",
            "coffee-plan",
          ],
          "Cart & checkout": [
            "shipping-meter",
            "voucher-check",
            "delivery-choice",
            "gift-wrap",
          ],
          "After purchase": [
            "parcel-path",
            "split-order",
            "return-picker",
            "repeat-order",
          ],
        },
      },
      {
        id: "authentication",
        title: "Authentication",
        groups: {
          "Sign in": [
            "demo-login",
            "account-chooser",
            "provider-choice",
            "magic-mail",
          ],
          Registration: [
            "join-path",
            "team-invite",
            "signup-terms",
            "onboarding-name",
          ],
          Verification: [
            "code-confirm",
            "factor-picker",
            "device-prompt",
            "verify-steps",
          ],
          "Recovery & sessions": [
            "expired-link",
            "access-help",
            "device-list",
            "timeout-dialog",
          ],
        },
      },
      {
        id: "dashboards",
        title: "Dashboards",
        groups: {
          Performance: [
            "sales-view",
            "goal-panel",
            "source-mix",
            "funnel-view",
          ],
          Operations: [
            "support-board",
            "stock-alerts",
            "service-health",
            "dispatch-board",
          ],
          "Team & projects": [
            "capacity-plan",
            "project-health",
            "activity-filter",
            "focus-day",
          ],
          "Budget & usage": [
            "spend-plan",
            "storage-report",
            "invoice-totals",
            "api-quota",
          ],
        },
      },
    ],
  },
  {
    id: "blocks",
    wide: true,
    category: "Blocks",
    title: "Page sections",
    topics: [
      {
        id: "heroes",
        title: "Hero sections",
        groups: {
          Editorial: [
            "hero",
            "agency",
            "dispatch",
            "type-foundry",
            "recipe-book",
          ],
          Centered: ["album", "mono", "conference", "observatory", "residency"],
          Split: [
            "ridge",
            "vinyl",
            "summit",
            "skincare",
            "runner",
            "build-tool",
          ],
          "Local services": ["bakery", "cabin", "architecture"],
        },
      },
      {
        id: "marketing",
        title: "Events & pricing",
        groups: {
          "Plans & costs": [
            "pricing",
            "price-toggle",
            "seat-price",
            "price-faq",
            "service-menu",
          ],
          Events: [
            "ticket",
            "sessions",
            "workshop-list",
            "speaker-list",
            "pass",
            "venue",
          ],
          "Booking & support": [
            "questions",
            "slot",
            "return-guide",
            "rental",
            "class-info",
          ],
        },
      },
      {
        id: "workspaces",
        title: "App layouts",
        groups: {
          "Projects & files": [
            "board",
            "files",
            "inbox",
            "milestones",
            "asset-list",
            "split-editor",
          ],
          "Account & team": [
            "settings",
            "profile-editor",
            "role-table",
            "preferences",
            "usage",
          ],
          "Orders & billing": [
            "receipt",
            "cart",
            "ship",
            "statement",
            "billing-log",
          ],
        },
      },
      {
        id: "footers",
        title: "Footers",
        groups: {
          "Studio & company": [
            "studio-footer",
            "mono-footer",
            "portfolio-footer",
            "agency-footer",
            "legal-footer",
          ],
          "Publishing & community": [
            "journal-footer",
            "news-footer",
            "docs-footer",
            "meetup-footer",
            "pod-footer",
          ],
          "Store & support": [
            "store-footer",
            "cafe-footer",
            "travel-footer",
            "market-footer",
            "support-footer",
          ],
        },
      },
      {
        id: "plans",
        title: "Pricing sections",
        groups: {
          Subscriptions: ["studio-plans", "annual-savings", "member-levels"],
          "Usage based": ["api-meter", "storage-cost", "credits-pack"],
          Services: ["service-rates", "class-passes", "maintenance-retainer"],
        },
        standard: true,
      },
      {
        id: "stories",
        title: "Testimonials & proof",
        groups: {
          "Customer voices": ["portrait-quote", "quote-pair", "reader-mail"],
          "Case studies": ["case-turnaround", "launch-diary", "customer-story"],
          Community: ["member-wall", "rating-breakdown", "press-snippets"],
        },
        standard: true,
      },
      {
        id: "features",
        title: "Feature sections",
        groups: {
          "Product tours": [
            "product-pillars",
            "editor-tour",
            "integration-hub",
          ],
          Workflows: [
            "publishing-steps",
            "workflow-toggle",
            "release-pipeline",
          ],
          Benefits: ["benefit-split", "field-kit", "format-grid"],
        },
        standard: true,
      },
      {
        id: "faqs",
        title: "FAQs & support",
        groups: {
          "Before purchase": ["shipping-faq", "licensing-faq", "workshop-faq"],
          "Using a product": ["setup-faq", "format-faq", "account-faq"],
          Policies: ["returns-faq", "billing-faq", "delivery-policy"],
        },
        standard: true,
      },
    ],
  },
  ...additions,
  {
    id: "motion",
    category: "Motion",
    title: "Motion",
    topics: [
      {
        id: "loading",
        title: "Loaders & progress",
        groups: {
          Indeterminate: ["orbit", "dots", "arc", "chase", "signal-bars"],
          Progress: [
            "progress",
            "ring-fill",
            "steps-done",
            "fill-level",
            "segments",
            "countdown-dial",
          ],
          Status: ["scan", "shimmer", "complete", "beacon", "sync-files"],
        },
      },
      {
        id: "reveals",
        title: "Text & reveals",
        groups: {
          Lettering: [
            "type",
            "tracking",
            "typewriter",
            "glyph-rise",
            "print-shadow",
          ],
          Emphasis: ["underline", "mark", "outline-text", "shine", "brackets"],
          Illustration: [
            "trace",
            "postcard",
            "sun-title",
            "window",
            "fold-map",
            "annotation",
          ],
        },
      },
      {
        id: "gestures",
        title: "Button feedback",
        groups: {
          "File actions": [
            "refresh-spin",
            "download-dip",
            "send-fly",
            "add-turn",
          ],
          Reactions: ["heart-beat", "star-flip", "bell-ring", "confirm-tick"],
          Navigation: ["play-shift", "expand-arrow", "shuffle", "back-pull"],
          "Animation engines": ["bounce", "lift", "pulse", "swing"],
        },
      },
      {
        id: "transitions",
        title: "Transitions",
        groups: {
          Panels: [
            "rise",
            "slide-over",
            "drop-down",
            "toast-enter",
            "panel-stack",
          ],
          "Scene changes": [
            "wipe",
            "page-flip",
            "curtain-up",
            "iris-open",
            "diagonal",
          ],
          Appearance: [
            "focus",
            "cross-in",
            "tilt-in",
            "desaturate",
            "zoom-back",
          ],
        },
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
        groups: {
          Atmosphere: [
            "eclipse",
            "dawn-line",
            "aurora",
            "portal",
            "stage-light",
          ],
          Typography: ["prism", "neon", "chrome", "duplicate", "backlit"],
          Indicators: ["halo", "spot", "led", "fuel", "broadcast", "lens"],
        },
      },
      {
        id: "surfaces",
        title: "Frames & textures",
        groups: {
          Edges: [
            "stamp",
            "frame",
            "ticket-cut",
            "brackets-frame",
            "double-rule",
            "spectrum-edge",
          ],
          "Paper & labels": ["ribbon", "tape", "offset", "peel", "seal"],
          Materials: ["weave", "brushed", "cork", "ribbed", "emboss"],
        },
      },
      {
        id: "media",
        title: "Audio & imagery",
        groups: {
          Audio: ["wave", "record", "cassette", "audio-clock", "equalizer"],
          "Image treatments": [
            "duotone",
            "compare",
            "film",
            "arch",
            "polaroid",
            "mosaic",
          ],
          Overlays: [
            "vignette",
            "caption",
            "play-mark",
            "panorama",
            "contact-sheet",
          ],
        },
      },
      {
        id: "patterns",
        title: "Backgrounds",
        groups: {
          Grids: [
            "grid-paper",
            "checker",
            "dots-paper",
            "blueprint",
            "ruled",
            "iso",
          ],
          Geometry: ["facets", "scales", "rings-paper", "plaid", "sunburst"],
          "Soft fields": ["mist", "frost", "ink-cloud", "fog-dots"],
        },
      },
    ],
  },
]
for (const section of sections)
  for (const topic of section.topics)
    topic.items = Object.values(topic.groups).flat()
export function indexLibrary(records) {
  const byId = new Map(records.map((r) => [r.id, r]))
  const indexed = []
  for (const section of sections) {
    for (const topic of section.topics) {
      for (const id of topic.items) {
        const recipe = byId.get(id)
        if (!recipe || recipe.category !== section.category)
          throw Error("Missing, repeated or misplaced recipe " + id)
        const group = Object.keys(topic.groups).find((name) =>
          topic.groups[name].includes(id),
        )
        indexed.push({ ...recipe, section, topic, group })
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
