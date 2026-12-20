# WebMotionLab / catalog

A local workshop for developers comparing ways to build the same interface. [Browse 48 working examples](https://ui.dots.to/#all). Preview a state, check its dependencies and copy the implementation you need.

![Desktop library](docs/library.png)

## Browse by task

| Category | Topics |
| --- | --- |
| [Page sections](https://ui.dots.to/#blocks) | [Hero sections](https://ui.dots.to/#heroes) · [Events & pricing](https://ui.dots.to/#marketing) · [App layouts](https://ui.dots.to/#workspaces) |
| [Visual effects](https://ui.dots.to/#effects) | [Light & glow](https://ui.dots.to/#lighting) · [Frames & textures](https://ui.dots.to/#surfaces) · [Audio & imagery](https://ui.dots.to/#media) |
| [Motion](https://ui.dots.to/#motion) | [Loaders & progress](https://ui.dots.to/#loading) · [Text & reveals](https://ui.dots.to/#reveals) · [Button feedback](https://ui.dots.to/#gestures) |
| [Components](https://ui.dots.to/#components) | [Actions & dialogs](https://ui.dots.to/#actions) · [Forms & inputs](https://ui.dots.to/#inputs) · [Data & details](https://ui.dots.to/#data) |

Overview features one example from each topic. Searching or filtering there checks the entire collection. On narrower screens use Browse to navigate. Copy the page URL to share a category or topic. Search, filters and local bookmarks stay private to your browser.

## Local workshop

```sh
git clone https://github.com/webmotionlab/catalog.git
cd catalog
npm ci
npm start
```

Use Node 24 or 26. Open the Vite URL. No adjacent checkouts are required. Press Ctrl+K or ⌘K to find “bookmark”, use Tab and Enter to open it and toggle the button. Switch between live and static mode, change the preview width, invert colors as a stress test and restart. Escape dismisses the dialog. Save examples in this browser from the grid.

Categories narrow the collection. Within each checkbox group selections are alternatives. Filters across groups combine. Dependency and complexity describe the portable preview. License refers to the original source. See the selected source note for runtime peers and separate engine terms. Framework choices change the copied implementation. The frame always runs the portable version.

For HTML and vanilla JS, paste the complete document into index.html. If a module uses a named engine, install that version and serve the file with Vite. TypeScript generates a document from a local package. React and Vue provide unstyled components. Blade needs the registered view namespace. Livewire needs the provider and server class. See the appropriate repository for the full setup.

- [catalog](https://github.com/webmotionlab/catalog) — An interactive workshop for discovering, testing and copying WebMotionLab examples.
- [laravel](https://github.com/webmotionlab/laravel) — Blade disclosure and a session-backed Livewire preference form.
- [bindings](https://github.com/webmotionlab/bindings) — Independent React and Vue packages for disclosure, bookmarks and press feedback.
- [motion](https://github.com/webmotionlab/motion) — 12 motion recipes for CSS, SVG, Web Animations, Motion, Anime.js and GSAP.
- [elements](https://github.com/webmotionlab/elements) — 36 portable controls, effects and page blocks with typed document generation.

## Maintaining the workshop

Use sibling checkouts with the names above. Edit a recipe or adapter in its owning project and test it. Assign every new ID to one topic in sections.js, keeping existing IDs stable for bookmarks. The first example represents its topic on Overview. Then run `node sync.mjs` here. Review and commit library.json alongside the matching change. It contains executable, trusted source. Never feed unreviewed content or user input to the frames. Keep engine versions in main.js aligned with package-lock.json. The preview loads local engine bundles from /engines and assumes the site root.

Run `npm run build` and `npm test` with local Chrome. On Linux CI use `npx playwright install --with-deps chromium` and `CI=true npm test`. The suite covers responsive overflow, clipboard content, search, dialog dismissal, mounted controls, motion preferences and selected axe checks. Review the generated evidence images against docs/library.png. The desktop baseline is a visual reference. Browser font differences preclude exact pixel assertions.

Test long labels, keyboard navigation, forced colors, 200% zoom, touch, RTL and a real screen reader before adopting a pattern. Automated checks do not certify accessibility. Only the listed framework examples have bindings. For migration from a copied example, compare the new source with your local version and reapply customizations. For packaged integrations follow the owner repository’s update guide.

## Design and distribution

The three-stroke mark, violet focus accents and quiet workshop surfaces frame independent scenes. Each example owns its typography and color. The shell uses system fonts and inline icons. No remote font service, image CDN or analytics. The GitHub link identifies the destination. Original work is MIT. Keep the notice with substantial copies. Motion and Anime.js use MIT. GSAP uses [separate terms](https://gsap.com/standard-license/). Review third-party distribution terms before shipping a site or bundle.

[Research and tradeoffs](RESEARCH.md) · [Contributing and support](CONTRIBUTING.md) · [Changes](CHANGELOG.md) · [License](LICENSE)
