# WebMotionLab design notes · December 2026

## Discovery

The organization had no repositories at discovery. No existing release, issue queue, pull requests, CI history, site or product domain was identified there. No matching package was returned by direct name checks for the four npm projects or the Composer library. Those checks do not establish ownership of a publishing namespace. Package names are local identifiers pending owner verification.

## Observations and decisions

| Reference | What informed the workshop | Tradeoff chosen here |
| --- | --- | --- |
| [Tailwind CSS docs](https://tailwindcss.com/docs/display) and [TW Components](https://www.creative-tim.com/twcomponents/) | Grouped documentation navigation and visual category browsing | Keep a persistent collection index alongside the gallery. Use compact selectors on smaller screens and preserve framework-independent examples. |
| [shadcn/ui](https://ui.shadcn.com/) | Source installation gives teams editing control | Offer exact source and explain update responsibility |
| [MUI](https://mui.com/) | Neighboring examples and API documentation | Keep preview and setup together, limit options to implemented states |
| [Chakra UI](https://chakra-ui.com/) | Token-based theming | Share shell variables while leaving scenes independent |
| [Radix](https://www.radix-ui.com/) and [Base UI](https://base-ui.com/) | Unstyled behavior primitives | Provide unstyled adapters and keep the native summary control |
| [React Aria](https://react-aria.adobe.com/) | Interaction details across input types | Treat keyboard behavior as part of the API |
| [Element Plus](https://element-plus.org/) | Vue-specific examples | Ship typed props, slots and events in Vue |
| [Lit](https://lit.dev/) | Custom elements travel between stacks | Use a small native custom element for the counter to avoid a runtime |
| [Shuffle](https://shuffle.dev/marketplace) | Page blocks aid composition | Include whole use cases like a searchable asset list |
| [Uiverse](https://uiverse.io/) | Isolated visual samples are easy to scan | Keep the gallery still and run the chosen example on demand |
| [21st](https://21st.dev/community/libraries) and [filtered Motion directory](https://21st.dev/community/libraries/s/motion) | Discovery by collection | Use technology and intent facets. Filtered-route content was not reliably extractable |
| [Animate UI](https://animate-ui.com/) | Interaction examples carry installation context | Label engines next to the source |
| [Libraries.dev](https://libraries.dev/) | Library discovery | Link back to each implementation owner |
| [Motion](https://motion.dev/) and [Motion source index](https://github.com/motiondivision/motion) | DOM and framework entry points | Separate browser recipes from lifecycle-aware framework bindings |
| [GSAP](https://gsap.com/) | Sequencing | Use a two-step timeline only for swing, with separate terms |
| [Anime.js](https://animejs.com/) | Target and property animation | Give pulse its own optional import |
| [Animate.css](https://animate.style/) | Simple class/keyframe effects | Use original finite keyframes and a static alternative |
| [Storybook](https://storybook.js.org/) | Isolated states and controls | A small Vite workshop renders whole documents without a framework-specific renderer. It lacks automatic prop tables |

## Reading and verification

[Untitled UI](https://www.untitledui.com/blog/vibe-coding-libraries) and [Design Bootcamp](https://medium.com/design-bootcamp/top-10-ui-library-to-skyrocket-your-frontend-in-2025-c022f3de9024) were discovery inputs for comparing library breadth. [Next.js overview](https://snigdhachandrapaik.vercel.app/blogs/animated-website-libraries-nextjs-react), the DEV [animation list](https://dev.to/hadil/top-10-javascript-animation-libraries-in-2025-2ch5) and [creative library list](https://dev.to/hadil/the-ultimate-list-of-27-frontend-libraries-for-creative-developers-15go) suggested comparing engine scope, scroll effects and creative uses. Article access and dates varied, especially on Medium. No ranking, paywalled claim or version recommendation is treated as authoritative. Scroll orchestration and WebGL remain outside this preview until a real use case warrants their cost.

- Consulted [React effects](https://react.dev/reference/react/useEffect) and [Vue watchers](https://vuejs.org/guide/essentials/watchers.html) for lifecycle ownership, [Blade](https://laravel.com/docs/13.x/blade) and [wire:model](https://livewire.laravel.com/docs/4.x/wire-model) for the server contract.
- Compared [animate](https://motion.dev/docs/animate), [Motion for React](https://motion.dev/docs/react-motion-component), [Motion for Vue](https://motion.dev/docs/vue-motion-component), [Anime.js docs](https://animejs.com/documentation/) and [Element.animate](https://developer.mozilla.org/en-US/docs/Web/API/Element/animate) for triggers and interruption. Review the [GSAP Standard License](https://gsap.com/standard-license/) before redistributing GSAP. No paid plugin dependency.
- Use [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and the [disclosure guidance](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) for manual review. A passing browser scan alone cannot establish compliance.
- Validate archives against [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/) and source installs against [Composer repositories](https://getcomposer.org/doc/05-repositories.md). The two framework packages share a workspace for parity checks. Livewire and Blade share a provider. Their small surface would make separate release infrastructure expensive.

Original samples, SVG shapes and CSS are maintained in the source repositories. The reference links are for research. No third-party component templates or media are bundled in the source collection.
