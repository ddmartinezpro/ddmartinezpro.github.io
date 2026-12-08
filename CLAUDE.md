# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Personal portfolio site for David Díaz Martínez ("Razamy"), built with Angular 22 (standalone components, signals, no NgModules). Bilingual (Spanish default / English) with light/dark theming, a canvas particle background, and a few interactive demos. Built as a PWA via `@angular/service-worker`.

## Commands

```bash
npm start                 # ng serve on http://localhost:4200
npm run build             # production build -> dist/razamy-portfolio (service worker enabled)
npm run watch             # dev build in watch mode
npm test                  # Karma + Jasmine (Chrome, watch mode)
npm run test:ci           # single headless run (what CI uses)
npx ng test --include=src/app/services/theme.service.spec.ts   # single spec
npm run lint              # angular-eslint over src/**/*.ts and *.html
npm run format            # Prettier (config in .prettierrc.json)
npm run images            # assets-src/ originals -> WebP screenshots (480/960/1600/2560) + profile images
npm run icons             # favicon + PWA icons from src/assets/icons/razamy_logo_icon.svg
npm run og-image          # public/og-image.jpg from scripts/og-image.html (needs Chrome/Edge); then bump ?v= in index.html
npm run cv-pdfs -- es en  # CV text PDFs into src/assets/cv/ (needs npm start running + Chrome/Edge)
```

Image originals live in `assets-src/` (not deployed); never reference them from the app. Project screenshots are stored as `<name>-<width>.webp` and referenced in the content by base path without extension — build `src`/`srcset` with `responsiveImage()` from `src/app/data/responsive-image.ts` (its widths must match the script).

CI (`.github/workflows/ci.yml`, Node 24) runs lint → `test:ci` → build on every push to `main` and on PRs, and on `main` also deploys to GitHub Pages; keep all three green. The project is zoneless (no zone.js): in specs call `fixture.detectChanges()` explicitly after interactions, and add `provideRouter([])` for components that use `RouterLink`.

`eslint.config.js` has a **temporary** block that downgrades known a11y/typing issues to warnings for files whose fixes are scheduled in the plan (each line names its task). When finishing one of those tasks, delete its entry there so the rules become errors again. Prettier is configured but the codebase has not been mass-formatted yet (plan task F0.4b) — don't reformat unrelated files in feature commits.

`.claude/launch.json` defines an `ng-serve` preview config on port 4200.

Production build budgets (angular.json) are strict: **component styles error above 20kB** (warn at 18kB), initial bundle errors at 2MB. Large component CSS files will fail `ng build` — split styles or move shared rules to `src/styles.css`.

## Architecture

- **Routing** (`src/app/app.routes.ts`): home (`''`) is eager on purpose (lazy-loading the landing page hurt LCP/CLS); `demos/cv-generator` and `demos/ventas` are lazy with `loadComponent`; unknown paths redirect home (a `/demos` landing page comes back in plan F8.1). Keep the hero free of `appReveal` (content hidden until scroll would delay the LCP).
- **Section navigation** is owned by `NavbarComponent`, not the router: links call `navigateToSection()` (smooth scroll + active-link lock), an IntersectionObserver highlights the visible section, and on load a `#section` hash scrolls to that section and is then stripped from the URL. Router navigations with a section fragment (e.g. `routerLink="/" fragment="projects"` from the demos) are also scrolled by the navbar, because the router's own anchor scrolling fires before the lazy home has rendered. To add a home section: give it an `id`, add it to `SectionId`/`sectionIds`/`sectionLinks` in the navbar and a `nav.<id>` label in the content.
- **Home sections** live in `home.component.*`, which is close to the 20kB component-style budget; larger new sections go in their own child component (e.g. `home/experience-timeline`), with the section heading kept in the home template so it reuses the shared section styles.
- **Project gallery** in home is a native `<dialog>` opened with `showModal()` (top layer, Escape and focus restore are native); every close path ends in `onGalleryClosed()`. A project with `comingSoon: true` in the content shows a "coming soon" badge instead of its demo link.
- **Shell** (`app.component`): `ParticleBackgroundComponent` + `NavbarComponent` + `<router-outlet>` + `FooterComponent`.
- **Content / i18n**: there is no Angular i18n or translation library. All user-facing copy lives in `src/app/data/portfolio-content.ts` as `portfolioContent: Record<'es' | 'en', PortfolioContent>` (plus language-independent `portfolioContact`). Components inject `PortfolioLanguageService` and derive text with `computed(() => portfolioContent[this.language()])`. When adding copy, extend the `PortfolioContent` interface and fill **both** `es` and `en` entries. Language persists in `localStorage['portfolio-language']`; the service applies `<html lang>`, `document.title` and the meta description (from `content.meta`) both at startup and on every change. `index.html` holds the Spanish defaults.
- **Theming**: `ThemeService` sets `document.documentElement.dataset.theme` (`light`/`dark`), persisted in `localStorage['portfolio-theme']`, falling back to `prefers-color-scheme`. Colors are CSS custom properties defined in `src/styles.css` under `:root` and overridden in `:root[data-theme='dark']` — use those tokens rather than hard-coded colors.
- **Scroll reveal**: `directives/reveal-on-scroll.directive.ts` is the shared entrance-animation directive.
- **Accessibility conventions** (axe-clean at WCAG 2.2 AA, except the demo form labels scheduled in plan F5.5/F6.5): focus styling comes from the global `:focus-visible` rule with the `--focus-ring` token — don't add `outline: none`. `AppComponent` renders the skip link to `<main id="main-content" tabindex="-1">`. Use the global `.sr-only` class for hidden labels and live regions. When an element has an `aria-label`, it must start with its visible text (WCAG 2.5.3). The navbar traps Tab inside the open mobile menu. Interactive things are real `<button>`/`<a>` elements, not spans with click handlers. To re-audit, inject `node_modules/axe-core/axe.min.js` into the dev server page and run `axe.run()`; a hidden browser pane freezes CSS transitions, so disable them first or contrast results are bogus.
- **3D logo (unused)**: `components/navbar/three-logo` (Three.js + GSAP, loads `src/assets/models/razamy-logo.glb`) is not imported anywhere, and it has its own `dark-mode` body-class theme logic that predates `ThemeService`. `three` and `gsap` are therefore dead dependencies.
- **Demos**:
  - `cv-generator` — client-side CV builder. Data model in `data/cv.model.ts`, UI/CV copy in `data/cv-texts.ts` (the demo has its own ES/EN selector, independent of the site language), validation in `cv-parser.ts` (fills optional fields, accepts the legacy `sumary` key). Defaults load from `data/cv-david.{es,en}.json` — David's real one-page CV and the source of `src/assets/cv/*.pdf`; while the user hasn't edited, switching the CV language swaps the sample. Two exports: "Descargar PDF" (html2pdf.js, one JPEG per page, no text) and "PDF con texto" (`window.print()` + print styles in the component CSS and `styles.css`, A4 via `zoom: 1.0389`). `npm run cv-pdfs -- es en` (with `npm start` running) prints `?lang=es|en` to the portfolio PDFs with headless Chrome. The sheet (`.page-format`) is a fixed 764×1080 px A4 page with its own colors and `line-height: 1.5` — keep it independent of the site theme/typography, or the published CV stops fitting on one page; the preview is scaled with a CSS transform, so exports temporarily force scale 1.
  - `ventas` — CRUD for six related collections (Spanish domain names: `Venta`, `Producto`, `Proveedor`, `TipoPago`, …). DTOs in `data/ventas.model.ts` follow the separate ASP.NET Core + PostgreSQL API (contract: plan Anexo A). `api/ventas-backend.ts` defines `VentasBackend` with two implementations: `HttpVentasBackend` (base URL from the `VENTAS_API_URL` token, set from `src/environments` — `http://localhost:5297/api` in development, `null` in production until the API is deployed) and `DemoVentasBackend` (sample data in localStorage `ventas-demo-v1`, same business rules the API must have: sales take/give back stock, records in use can't be deleted). `VentasStore` (provided per page) picks the backend, falls back to the demo when the API is unreachable, loads all collections and owns saving/notices. The UI is one generic `entity-crud` component driven by `data/entities.ts` (fields, validators, cross-field rules, columns, search/filter) — add or change an entity there, not in templates. Copy in `data/ventas-texts.ts` (ES/EN, follows the site language); `describeError()` reads `{message}` and ASP.NET `ProblemDetails`. Its home card links to the demo (the `comingSoon` flag was removed once the demo mode existed).
- **Assets**: `public/` (icons, `manifest.webmanifest`) and `src/assets/` (CV PDFs in `cv/` — ES/EN files referenced from content via `nav.cvFile`, project screenshots in `img/projects/`, 3D models) are both copied to the build output.

## Notes

- **Implementation plan:** `docs/plan-implementacion.md` (Spanish) is the working roadmap — phases F0–F8 with checkbox tasks, priorities and a decisions log. Read it before starting feature work, tick tasks off as they are completed, and record new decisions in its "Decisiones tomadas" table.
- The Ventas backend (separate repo) is ASP.NET Core + EF Core + PostgreSQL; the API contract the frontend expects is in Anexo A of the plan.
- Capacitor is not a current dependency: an earlier `android/` + `capacitor.config.ts` experiment was deleted and never committed. A future Capacitor demo (plan F8.3) starts from scratch.
- **Deploy:** GitHub Pages user site (repo `ddmartinezpro/ddmartinezpro.github.io`, Pages source "GitHub Actions"), public URL https://ddmartinezpro.github.io. The `deploy` job in `.github/workflows/ci.yml` publishes the build after lint, tests and build pass on a push to `main`. Pages has no SPA mode, so the build job copies `index.html` to `404.html` and to `demos/<route>.html` (served at `/demos/<route>` with status 200) — when adding a route, add it there and to `public/sitemap.xml`. The public URL is also written in `SITE_URL` (`services/canonical-link.service.ts`), `src/index.html` (og:image, twitter:image, JSON-LD), `public/robots.txt` and `public/sitemap.xml`; change them together. A Cloudflare Worker (`razamy-s-portfolio`, Workers Builds + `wrangler.jsonc` in SPA mode + `public/_headers`) still deploys the same build to `razamy-s-portfolio.ddmartinezpro.workers.dev` as a backup; LinkedIn cannot fetch `workers.dev` previews, which is why Pages is the public site. `.node-version` pins Node for CI and Cloudflare.
- `README.md` describes the project for visitors (public URL, stack, scripts, structure).
