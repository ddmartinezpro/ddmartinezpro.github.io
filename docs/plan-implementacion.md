# Plan de implementación — Portfolio v2

Guía de trabajo para llevar el portfolio de la v1 a una versión pública y pulida. Se basa en la auditoría del 2026-11-07 y en las decisiones tomadas después (ver [Decisiones](#decisiones-tomadas)).

**Cómo usar este documento**
- Las fases van en orden. Dentro de cada fase, primero las tareas de prioridad **Alta**.
- Marca cada tarea con `[x]` al terminarla. Si cambia una decisión, actualiza la sección de [Decisiones](#decisiones-tomadas).
- Prioridades: **Alta** (visible para un visitante o bloqueante), **Media** (calidad notable), **Baja** (mejora opcional).
- Toda tarea cumple además la [Definición de hecho](#definición-de-hecho) común.

## Índice

- [Fase 0 — Repo, herramientas y deploy](#fase-0--repo-herramientas-y-deploy)
- [Fase 1 — Bugs visibles](#fase-1--bugs-visibles)
- [Fase 2 — Contenido y textos](#fase-2--contenido-y-textos)
- [Fase 3 — Rendimiento, SEO y PWA](#fase-3--rendimiento-seo-y-pwa)
- [Fase 4 — Accesibilidad](#fase-4--accesibilidad)
- [Fase 5 — CV Generator](#fase-5--cv-generator)
- [Fase 6 — Ventas: front](#fase-6--ventas-front)
- [Fase 7 — Ventas: back (.NET + PostgreSQL) y despliegue](#fase-7--ventas-back-net--postgresql-y-despliegue)
- [Fase 8 — Laboratorio de demos](#fase-8--laboratorio-de-demos)
- [Definición de hecho](#definición-de-hecho)
- [Decisiones tomadas](#decisiones-tomadas)
- [Anexo A — Contrato de la API de Ventas](#anexo-a--contrato-de-la-api-de-ventas)
- [Anexo B — Opciones de hosting gratuito](#anexo-b--opciones-de-hosting-gratuito)

---

## Fase 0 — Repo, herramientas y deploy

Objetivo: el código en GitHub al día, con tests, lint y CI funcionando, y la web publicada.

- [x] **F0.1 · Alta — Limpiar el índice de git y subir el estado actual** *(hecho 2026-11-07)*
  - `android/`, `capacitor.config.ts` y `src/assets/cv/CV_David_Diaz_2026_01_visual-1.pdf` están añadidos al índice pero borrados del disco: quitarlos con `git rm -r --cached android capacitor.config.ts src/assets/cv/CV_David_Diaz_2026_01_visual-1.pdf`.
  - Commit de todo el rediseño v1 (unos 34 archivos) y `git push` (hoy `origin/main` va 2 commits por detrás).
  - La futura demo con Capacitor (F8.3) se creará desde cero, no con la carpeta antigua.
  - *Hecho cuando:* `git status` limpio y `origin/main` igual a `main`.

- [x] **F0.2 · Alta — Arreglar `ng test`** *(hecho 2026-11-07; también se corrigió el spec de `HomeComponent`, que no tenía router)*
  - En `angular.json`, target `test`, cambiar el asset `"public"` por `{ "glob": "**/*", "input": "public" }` (el builder de Karma no acepta la forma de texto).
  - *Hecho cuando:* `npx ng test --watch=false --browsers=ChromeHeadless` termina en verde.

- [x] **F0.3 · Media — Tests mínimos razonables** *(hecho 2026-11-07: 19 tests en verde; los specs de `about-me` y `demos` se borran en F1.2)*
  - Sustituir los specs "should create" por tests reales de: `PortfolioLanguageService` (idioma inicial, persistencia, `<html lang>`), `ThemeService` (tema inicial, toggle, `data-theme`) y `NavbarComponent` (abrir/cerrar menú, Escape).
  - Borrar los specs de componentes eliminados (`about-me`, `demos`).
  - Sin objetivo de cobertura.

- [x] **F0.4 · Media — ESLint y Prettier** *(hecho 2026-11-07)*
  - `ng add @angular-eslint/schematics`, configurar Prettier respetando `.editorconfig`, scripts `npm run lint` y `npm run format`.
  - Añadir `charset = utf-8` en `.editorconfig` y quitar el BOM de `navbar.component.ts`, `styles.css` y `ventas.component.ts`.
  - Resultado: lint con 0 errores. 39 avisos de accesibilidad/tipado ya planificados (F1.5, F5.5, F5.6, F6.5, F8.2) quedan como `warn` en un bloque temporal de `eslint.config.js`; al cerrar cada tarea, quitar su entrada para que vuelvan a ser errores.
- [ ] **F0.4b · Baja — Formatear todo el código con Prettier**
  - `npm run format` reformatea 35 archivos. Hacerlo en un commit aparte, sin otros cambios, y después añadir `npm run format:check` al CI.

- [x] **F0.5 · Media — CI con GitHub Actions** *(hecho 2026-11-07; `.github/workflows/ci.yml` en verde en GitHub)*
  - Workflow en push y pull request: `npm ci` → lint → tests headless → `ng build`.

- [x] **F0.6 · Alta — Deploy del front** *(hecho 2026-11-15 en Cloudflare; desde 2026-12-08 la URL pública es https://ddmartinezpro.github.io, en GitHub Pages)*
  - Elegir entre Vercel y Cloudflare Pages (ver [Anexo B](#anexo-b--opciones-de-hosting-gratuito)); ambos sirven para un portfolio personal gratis.
  - **GitHub Pages ya está activado en el repo** (modo antiguo, desde `main` /raíz): publica el README y `docs/` como web Jekyll en `ddmartinezpro.github.io/Razamy-s-Portfolio/`, no la app Angular. Si el front va a Vercel o Cloudflare, desactivarlo en Settings → Pages. Tercera opción: publicar la app en GitHub Pages con un workflow de Actions (gratis, solo estático; requiere `--base-href /Razamy-s-Portfolio/` y copiar `index.html` a `404.html` para las rutas del SPA).
  - Configurar: directorio de salida `dist/razamy-portfolio/browser`, regla de SPA (toda ruta → `index.html`), `ngsw-worker.js` y `ngsw.json` sin caché (`Cache-Control: no-cache`), previews por pull request.
  - Dominio propio opcional.
  - **Antes de publicar** debe estar hecho F1.9 (que Ventas no se vea rota).
  - *Hecho cuando:* la URL pública carga, navega a `/demos/cv-generator` recargando la página sin 404, y la PWA se instala.
  - **Preparado 2026-11-15:** `.node-version` (24.17.0, también lo usa el CI) y `public/_headers` (service worker sin caché + cabeceras básicas).
  - **Hecho 2026-11-15:** en Cloudflare se creó un **Worker** con Workers Builds (`razamy-s-portfolio`), no un proyecto de Pages. El Worker lee `wrangler.jsonc` del repo: sirve `dist/razamy-portfolio/browser` como static assets, con `not_found_handling: "single-page-application"` (sin eso, recargar `/demos/...` da 404) y `workers_dev: true`. En Settings → Build: comando de build `npm run build`, comando de deploy `npx wrangler deploy`, rama `main`. Comprobado tras el primer deploy: todas las rutas (también recargando `/demos/...`) responden con la app, `_headers` se aplica y `ngsw-worker.js` sale con `no-cache`. URL anotada en el README.
  - **Cambio 2026-12-08 — GitHub Pages:** LinkedIn no genera vista previa de `workers.dev` (ver F3.3), así que el repo pasó a llamarse `ddmartinezpro.github.io` y Pages publica en la raíz desde el job `deploy` del CI (Source: GitHub Actions), tras lint, tests y build. Como Pages no tiene modo SPA, el build copia `index.html` a `404.html` y a `demos/cv-generator.html` / `demos/ventas.html`. Cloudflare sigue desplegando lo mismo como copia; se puede borrar el Worker cuando Pages esté comprobado. Se pierden las cabeceras de `_headers` (Pages no permite configurarlas).

- [x] **F0.7 · Baja — Limpieza de código muerto** *(hecho 2026-11-07, salvo la decisión sobre los logos `razamy_*`)*
  - Quitar `title` de `AppComponent`.
  - Assets sin uso: `chevron-left.svg`, `database.svg`, `isotipo_transp.png`, `logo_navbar.png`. Revisar si `razamy_icon_just_legs.svg`, `razamy_logo_left_lent.svg` y `razamy_logo_right_lent.svg` se guardan como recursos de marca (si no, borrar). `brand-github.svg` se usa en F2.2.
  - **No borrar**: `three-logo`, `three`, `gsap`, `@types/three` ni `razamy-logo.glb` (se usan en la demo 3D, F8.2).
  - Silenciar los avisos de CommonJS de `html2pdf.js` con `allowedCommonJsDependencies` en `angular.json`.

- [x] **F0.8 · Baja — README real** *(hecho 2026-11-07; añadir la URL cuando exista el deploy)*
  - Descripción, stack, scripts, estructura, cómo desplegar y enlace a la web publicada.

---

## Fase 1 — Bugs visibles

Objetivo: que nada de lo que ve un visitante parezca roto.

- [x] **F1.1 · Alta — Texto corrupto en Ventas** *(hecho 2026-11-07)*
  - `ventas.component.html` tiene 22 líneas con caracteres mal codificados ("GestiÃ³n", "CategorÃ­as", "Ã—"). Reescribir con los caracteres correctos y guardar en UTF-8 sin BOM.
  - *Hecho cuando:* `grep "Ã" src -r` no devuelve nada.

- [x] **F1.2 · Alta — Quitar rutas vacías** *(hecho 2026-11-07)*
  - Eliminar la ruta y el componente `/about-me`.
  - Eliminar la ruta y el componente placeholder `/demos` (se recrea en F8.1). Mantener `/demos/cv-generator` y `/demos/ventas`.

- [x] **F1.3 · Alta — Las demos respetan el tema claro/oscuro** *(hecho 2026-11-07)*
  - Hoy, en oscuro, los títulos de Ventas salen blanco sobre blanco (heredan `h1–h6 { color: var(--color-ink) }`) y en el CV Generator no se leen "Formato AWS" / "Formato Visual".
  - Ventas y el panel del CV Generator pasan a usar los tokens de `src/styles.css`. La hoja del CV (el "papel") sigue blanca con colores propios, pero acotados a su contenedor para que no le afecte el tema.
  - *Hecho cuando:* ambas demos se ven bien en claro y oscuro.

- [x] **F1.4 · Alta — CV en inglés** *(JSON ES/EN creados 2026-11-07 en `cv-generator/data/`; David revisó el inglés el 2026-11-15 y el PDF EN se generó con `npm run cv-pdfs -- es en`)*
  - Hoy `David-Diaz-Martinez-CV-EN.pdf` y `-ES.pdf` son el mismo archivo (en español).
  - Claude traduce el JSON del CV al inglés → David revisa la redacción → se genera el PDF EN con el CV Generator (formato visual).
  - Guardar los JSON fuente en el repo (p. ej. `src/app/components/demos/cv-generator/data/cv-david.es.json` y `.en.json`) para poder regenerar.
  - Cuando exista la opción "PDF con texto" (F5.4) se regeneran los dos (F5.10).

- [x] **F1.5 · Alta — Modal de la galería** *(hecho 2026-11-07)*
  - Problemas: el footer se pinta encima cuando está en pantalla (el `<main>` crea un contexto de apilamiento con `z-index: 1` y el footer tiene `z-index: 2`), Escape no cierra y el foco no entra en el modal.
  - Solución recomendada: usar el elemento nativo `<dialog>` con `showModal()`. Va en la capa superior (adiós al problema de z-index), cierra con Escape, deja inerte el resto de la página y devuelve el foco al cerrar. Estilizar el fondo con `::backdrop`.
  - Mover el foco al botón Cerrar al abrir; `alt` distinto por miniatura ("Mojito360 — captura 2 de 3").

- [x] **F1.6 · Media — Footer** *(hecho 2026-11-07)*
  - Quitar el `<footer>` que envuelve a `<app-footer>` en `app.component.html` (hoy hay un footer dentro de otro).
  - Año del copyright dinámico.

- [x] **F1.7 · Media — Idioma en el documento** *(hecho 2026-11-07)*
  - `<html lang>` se sincroniza también al cargar (hoy solo al cambiar idioma).
  - `document.title` y `<meta name="description">` según idioma (servicios `Title` y `Meta` de Angular).
  - `<noscript>` bilingüe.

- [x] **F1.8 · Media — Enlaces directos a secciones** *(hecho 2026-11-07)*
  - Hoy `/#contact` siempre abre arriba porque `handleInitialPosition` (`navbar.component.ts`) borra el hash.
  - Nuevo comportamiento: si la URL trae `#seccion`, hacer scroll a esa sección al cargar; si no, empezar arriba.

- [x] **F1.9 · Alta — Ventas sin back público** *(hecho 2026-11-07: flag `comingSoon` en portfolio-content y aviso de API no disponible en la demo)*
  - Hasta F7, la demo de Ventas no puede funcionar en la web publicada.
  - La tarjeta de Ventas muestra "Próximamente" sin enlace a la demo (o la ruta muestra un aviso de "demo en construcción"), y la página no debe lanzar errores en consola si la API no responde (hoy lanza `ResourceValueError`).
  - Se revierte en F7.8. *(Revertido antes, el 2026-11-15: con el modo demo de F6.9 la demo funciona sin back.)*

---

## Fase 2 — Contenido y textos

- [x] **F2.1 · Alta — Sección de experiencia (línea de tiempo compacta)** *(hecho 2026-11-07: componente `home/experience-timeline`)*
  - Entre Stack y Proyectos, con los datos que ya existen en `portfolioContent.experience`.
  - Una fila por empresa: periodo · puesto · empresa (con enlace) y como mucho una línea de descripción. Debe ocupar menos de una pantalla.
  - Cierre con botón "Descargar CV completo".
  - Añadir "Experiencia" al menú (desktop y móvil) y al observador de secciones activas.

- [x] **F2.2 · Alta — Enlace a GitHub** *(hecho 2026-11-07: enlaces de texto en contacto y footer, sin icono para mantener el estilo del resto)*
  - En contacto y footer, con el icono `brand-github.svg`. Perfil: `https://github.com/ddmartinezpro` (confirmar) y, si es público, enlace al repo del portfolio.

- [x] **F2.3 · Media — Botón "Copiar email"** *(hecho 2026-11-07)*
  - Junto a "Enviar email", con la Clipboard API y confirmación visual ("Copiado"). `mailto:` no funciona si no hay un programa de correo configurado.

- [x] **F2.4 · Media — Textos y traducciones pendientes** *(hecho 2026-11-07)*
  - Botón de tema en desktop: hoy dice "Light"/"Dark" fijo en inglés → usar `themeLight`/`themeDark`.
  - Etiquetas accesibles en inglés fijas ("Main navigation", "Razamy portfolio home", "Portfolio highlights") → al contenido traducido.
  - Subtítulos de proyectos en español en la versión ES ("Plataforma de supply chain", "Demo interactiva", …).
  - EN: "Let us talk about a role or project." → "Let's talk about a role or project."
  - "Ver CV" / "View CV" → "Descargar CV" / "Download CV" (el enlace descarga).
  - `alt` de la foto con tildes: "David Díaz Martínez".

- [x] **F2.5 · Media — Stack actualizado** *(hecho 2026-11-07: Jest se mantiene hasta que David decida)*
  - Añadir C# / .NET (ASP.NET Core) y Entity Framework Core al grupo Backend.
  - Revisar si Jest sigue siendo representativo.

- [x] **F2.6 · Media — Portada y estadísticas** *(hecho 2026-11-07: años calculados desde enero 2023; el resto de cifras reales queda pendiente de que David las aporte)*
  - Años de experiencia: desde enero 2023 son casi 4 → "4+" o calcularlo.
  - Estadísticas con cifras reales donde sea posible (proyectos entregados, empresas, demos públicas…).
  - Móvil: estadísticas en cuadrícula 2×2 en lugar de una por fila.

- [x] **F2.7 · Media — Botón "Volver al portfolio" en las demos** *(hecho 2026-11-07: vuelve a /#projects; el navbar gestiona los fragmentos tras la navegación)*

- [ ] **F2.8 · Baja — Casos de estudio en proyectos**
  - En el modal de cada proyecto: problema → solución → resultado (2–3 líneas cada uno), además de las capturas.

---

## Fase 3 — Rendimiento, SEO y PWA

- [x] **F3.1 · Alta — Imágenes optimizadas (lo hace Claude)** *(hecho 2026-11-07)*
  - Script `scripts/optimize-images.mjs` (con `sharp`) que genera WebP a 960, 1600 y 2560 px de cada captura, y 256/512 px de la foto de perfil (hoy 2099 px y 753 KB, mostrada a 82 px).
  - Usar `NgOptimizedImage` (`ngSrc`, `ngSrcset`, `sizes`, `width`/`height`), `priority` en la foto de la portada y carga diferida en las tarjetas. El modal usa la versión de 2560 px.
  - Mover los originales fuera de `src/assets` (p. ej. `assets-src/`) para no desplegarlos.
  - *Hecho cuando:* la calidad se ve igual y la página carga muchos menos MB.
  - Resultado: `npm run images` genera 480/960/1600/2560 px por captura (p. ej. el mapa de Mojito360 pasa de 655 kB a 54 kB en 1600 px), `profile-256.webp` (portada) y `profile-640.jpg` (foto del CV Generator). Originales en `assets-src/`. En lugar de `NgOptimizedImage` se usa `srcset`/`sizes` nativo con el helper `src/app/data/responsive-image.ts` (con NgOptimizedImage habría hecho falta un loader propio para estos nombres de archivo); la foto de la portada lleva `fetchpriority="high"`.

- [x] **F3.2 · Media — Fuentes** *(hecho 2026-11-07: links en `index.html`, que el build incrusta; Poppins se carga solo en el CV Generator; Roboto → Arial, como ya se veía)*
  - Quitar el `@import` de Google Fonts de `styles.css` → `<link rel="preconnect">` + `<link rel="stylesheet">` en `index.html` (o fuentes alojadas en el propio sitio).
  - CV Generator: cargar Poppins de la misma forma y quitar la referencia a Roboto (no se carga).

- [x] **F3.3 · Alta — Metaetiquetas para compartir y SEO** *(hecho 2026-12-08: el Post Inspector de LinkedIn muestra la tarjeta de `https://ddmartinezpro.github.io/` con la imagen nítida y el título)*
  - En `index.html`: Open Graph y Twitter Card (título, descripción, imagen `og-image.png` de 1200×630, URL), `canonical`, JSON-LD de tipo `Person` (nombre, puesto, LinkedIn, GitHub, ubicación).
  - `robots.txt` y `sitemap.xml` en `public/`.
  - Depende del dominio final (F0.6). La imagen OG hay que diseñarla.
  - *Hecho cuando:* el enlace se ve con imagen y texto en LinkedIn (comprobar con su Post Inspector).
  - **Hecho 2026-11-07:** Open Graph/Twitter sin URL, JSON-LD `Person`, `robots.txt` y la imagen `public/og-image.jpg` (1200×630, 44 kB; plantilla en `scripts/og-image.html`, se regenera con `npm run og-image`).
  - **Hecho 2026-11-15 con la URL de Cloudflare:** `og:image` y `twitter:image` absolutas, `url` en el JSON-LD, `public/sitemap.xml` (home y las dos demos) y la línea `Sitemap:` en `robots.txt`. El `canonical` lo pone `CanonicalLinkService` según la ruta (sin query ni hash) y no hay `og:url`: todas las rutas sirven el mismo `index.html`, y una URL fija marcaría las demos como copia de la home. Falta que David compruebe la vista previa en el Post Inspector de LinkedIn.
  - **Post Inspector 2026-11-15:** con la URL `workers.dev` responde "Unable to connect to server. Bad DNS, bad gateway, or invalid server address". Desde fuera el sitio responde 200 a `LinkedInBot` (TLS 1.2 y 1.3, HTTP/1.1, IPv4 e IPv6, DNS correcto en Cloudflare y Google, metaetiquetas en el HTML sin JavaScript), así que el fallo parece del lado de LinkedIn con ese host (caché o bloqueo de subdominios compartidos). Si no se arregla reintentando, la solución es un dominio propio en el Worker (Settings → Domains & Routes → Custom domain) y cambiar la URL donde indica CLAUDE.md.
  - **Post Inspector 2026-12-08 con `https://ddmartinezpro.github.io/`:** ya sale la tarjeta con imagen y título, pero la imagen se veía borrosa: era un JPEG progresivo y LinkedIn mostraba su primera pasada. `npm run og-image` genera ahora un JPEG normal (renderizado a 2x, 4:4:4) y `og:image` lleva `?v=2` para saltarse la caché de LinkedIn. David confirmó que ya se ve nítida.
  - Lo que se había previsto añadir era:
    ```html
    <link rel="canonical" href="https://DOMINIO/">
    <meta property="og:url" content="https://DOMINIO/">
    <meta property="og:image" content="https://DOMINIO/og-image.jpg">
    <meta name="twitter:image" content="https://DOMINIO/og-image.jpg">
    ```
    y crear `public/sitemap.xml` (una URL: la portada) + la línea `Sitemap: https://DOMINIO/sitemap.xml` en `robots.txt`.

- [x] **F3.4 · Media — PWA** *(hecho 2026-11-07)*
  - **Además:** el favicon y los iconos de la PWA eran el logo por defecto de Angular. Ahora se generan desde `razamy_logo_icon.svg` con `npm run icons` (`favicon.ico`, `favicon.svg`, iconos `any` y `maskable` de 192/512 y `apple-touch-icon`).
  - Manifest: `name` "David Díaz Martínez — Portfolio", `short_name` "Razamy", `theme_color`/`background_color` de la marca (hoy `#1976d2`/`#fafafa`, los de Angular por defecto), `description`, `lang`.
  - Separar iconos `any` y `maskable` (y comprobar la zona segura de los maskable).
  - Mover `favicon.ico` a `public/` (el `ngsw-config.json` lo espera en `/favicon.ico`) y quitar `/index.csr.html` del config.

- [x] **F3.5 · Media — Auditoría Lighthouse** *(hecho 2026-11-07, build de producción servido en local)*
  - Objetivo ≥ 90 en rendimiento, accesibilidad, buenas prácticas y SEO, en móvil y escritorio. Anotar los resultados aquí.
  - La primera medición en móvil dio 66 de rendimiento: el hero estaba oculto por la animación de aparición y la portada se cargaba como fragmento aparte (LCP 4,3 s), y el footer saltaba al pintarse la portada (CLS 0,277). Arreglado: portada sin carga diferida, hero sin `appReveal`, `main` con `min-height: 100dvh`.

    | Medición (con compresión gzip, como un hosting real) | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP | CLS |
    |---|---|---|---|---|---|---|
    | Móvil | 96–99 | 100 | 100 | 100 | 2,1–2,4 s | 0,001 |
    | Escritorio | 100 | 100 | 100 | 100 | 0,7 s | 0,002 |

  - Repetir sobre la URL pública tras el deploy.

- [ ] **F3.6 · Baja — Prerender (SSG) con `@angular/ssr`**
  - Esfuerzo medio: hay que proteger el código que usa `window`, `document` y `localStorage` al arrancar (`PortfolioLanguageService`, `ThemeService`, `HomeComponent`, `NavbarComponent`, `ParticleBackgroundComponent`).
  - Beneficio limitado: es una sola página y el idioma se elige en el cliente, y las metaetiquetas de F3.3 ya las ven los rastreadores. Hacer solo si sobra tiempo.

- [ ] **F3.7 · Baja — Analítica ligera sin cookies**
  - Cloudflare Web Analytics (si se despliega en Cloudflare), Vercel Analytics, Plausible o Umami. Decidir según el hosting.

---

## Fase 4 — Accesibilidad

- [x] **F4.1 · Media — Menú móvil:** *(hecho 2026-11-10: foco al primer enlace al abrir y Tab/Shift+Tab en bucle entre el botón y el menú)* al abrir, mover el foco al primer enlace y mantenerlo dentro del menú; al cerrar, devolverlo al botón (esto último ya existe).
- [x] **F4.2 · Media — Chips con tooltip del stack:** *(hecho 2026-11-10: son `<button>`; su entrada temporal de eslint se ha quitado)* convertirlos en `<button>` (o `role="button"` + `aria-expanded`) que se abran con Enter/Espacio.
- [x] **F4.3 · Media — Enlace "Saltar al contenido"** *(hecho 2026-11-10: primer Tab de cada página; lleva el foco a `<main>` sin escribir el hash en la URL)* como primer elemento enfocable.
- [x] **F4.4 · Media — Foco visible global** *(hecho 2026-11-10: token `--focus-ring` (≥5:1 en claro, ≥7:1 en oscuro), 3 px con separación)* con `:focus-visible` usando los tokens del tema.
- [x] **F4.5 · Media — Revisión con axe** *(hecho 2026-11-10 con axe-core 4.14 (WCAG 2.2 AA + buenas prácticas) en portada, CV Generator y Ventas, claro/oscuro, ES/EN y menú móvil abierto. Corregido: nombre accesible del logo y del botón de idioma, que no incluía el texto visible (WCAG 2.5.3), y `<h1>` del CV Generator. Sin fallos de contraste. Pendiente en F5.5: etiquetas del selector de idioma y de los checkboxes AWS/Visual del CV Generator)* (extensión de DevTools) en claro y oscuro, ES y EN; corregir contrastes y etiquetas.
- [x] **F4.6 · Baja — Movimiento reducido:** *(hecho 2026-11-10: todo ya respetaba la preferencia; además las partículas dibujan un único fotograma estático en vez de repintar a 60 fps, y los tooltips no se deslizan)* comprobar que con `prefers-reduced-motion` se desactivan las animaciones de aparición, la inclinación de tarjetas y las partículas.

---

## Fase 5 — CV Generator

- [x] **F5.1 · Alta — Versión móvil** *(hecho 2026-11-10: botones Editor/Vista previa por debajo de 900 px y hoja A4 escalada al ancho (ResizeObserver); se exporta a tamaño real)*
  - Por debajo de ~900 px: pestañas "Editor" / "Vista previa".
  - La hoja A4 se escala al ancho disponible (`transform: scale()` calculado con `ResizeObserver`) sin cambiar su diseño.
  - La descarga usa la hoja a tamaño real (quitar la escala durante la exportación).

- [x] **F5.2 · Alta — Importar JSON desde archivo** *(hecho 2026-11-10: botón "Importar JSON" y arrastrar al editor; .json/.txt hasta 1 MB)*
  - Botón "Importar" y arrastrar y soltar, aceptando `.json` y `.txt`. Se mantiene la opción de pegar el texto.

- [x] **F5.3 · Alta — Validación y errores** *(hecho 2026-11-10: `cv-parser.ts` valida forma y tipos y nombra el campo que falla; la vista previa conserva el último JSON válido; aviso si el contenido no cabe en una página)*
  - JSON inválido o con forma incorrecta → mensaje visible junto al editor (hoy solo va a la consola y puede dejar la vista previa en blanco).
  - Campos opcionales seguros: sin `website` no se genera `href="undefined"`; `profiles` y `location` opcionales.

- [x] **F5.4 · Media — Segunda opción: "PDF con texto"** *(hecho 2026-11-10: botón "PDF con texto" + estilos de impresión (solo la hoja, A4 exacto con `zoom`, colores conservados))*
  - Comprobado: el PDF actual es una única imagen JPEG por página, sin texto (los filtros automáticos de CV no lo leen; si un visor lo deja seleccionar es porque aplica OCR por su cuenta).
  - Añadir un segundo botón que use la impresión del navegador ("Guardar como PDF") con hoja de estilos de impresión: `@page { size: A4; margin: 0 }`, `print-color-adjust: exact`, y ocultar todo menos la hoja.
  - Mostrar una nota: "En el diálogo, elige Guardar como PDF y desactiva encabezados y pies de página".
  - Probar en Chrome, Edge y Firefox que se mantienen fondos y colores.
  - El botón actual (imagen) se mantiene como opción principal.

- [x] **F5.5 · Media — Accesibilidad del editor** *(hecho 2026-11-10: etiquetas en selector y editor, formato como grupo de radios, foto como `<button>`, `alt` correctos; entradas temporales de eslint quitadas)*
  - Zona de "Subir img" como `<button>`/`<label>` usable con teclado.
  - Selector AWS/Visual como grupo de radios con etiquetas asociadas (hoy son dos checkboxes dentro de un `div` con `click`).
  - Etiquetas para el selector de idioma y el editor; `alt` correctos en los iconos (hoy todos dicen "phone-icon").

- [x] **F5.6 · Media — Exportación robusta** *(hecho 2026-11-10: try/catch con aviso, estado "Generando…", espera a las fuentes, nombre `CV_<nombre>_<ES|EN>.pdf`, tipos de html2pdf sin `any`. Sin saltos de página: el CV es de una sola página y se avisa si no cabe)*
  - `try/catch`, estado "Generando…" en el botón, esperar a `document.fonts.ready`.
  - Nombre de archivo según nombre e idioma (`CV_David_Diaz_EN.pdf`).
  - Saltos de página para CV largos (`pagebreak: { mode: ['css', 'legacy'] }` y `break-inside: avoid` en las secciones).

- [x] **F5.7 · Baja — Orden del código** *(hecho 2026-11-10: modelo, textos y validador en archivos propios; datos por defecto desde `data/cv-david.{es,en}.json`; `summary` con compatibilidad para `sumary`; `track $index`. Los datos de Laury siguen comentados en el componente)*
  - Datos del CV y diccionarios a archivos `data/` (los de Laury se quedan comentados de momento).
  - Corregir la errata `sumary` → `summary` aceptando ambas claves para no romper JSON existentes.
  - `track` por índice en las listas que pueden repetir valores.

- [x] **F5.8 · Baja — Exportar el JSON actual** *(hecho 2026-11-10)* (botón para descargarlo).

- [x] **F5.9 · Baja — Tests** *(hecho 2026-11-10: `cv-parser.spec.ts` y specs del componente (31 tests en total))* de la validación del JSON.

- [x] **F5.10 · Media — Regenerar los CV del portfolio (ES y EN) con "PDF con texto"** *(hecho 2026-11-15: `npm run cv-pdfs -- es en`, una página cada uno, texto seleccionable, ~120 kB; incluye "4+ años")* y reemplazar los de `src/assets/cv/`.

---

## Fase 6 — Ventas: front

Todo el trabajo de front y estilos, antes de conectar el back definitivo.

- [x] **F6.1 · Alta — URL de la API configurable** *(hecho 2026-11-10: token `VENTAS_API_URL` desde `src/environments`; desarrollo `http://localhost:5297/api`, producción `null` (modo demo))*
  - `InjectionToken` `API_BASE_URL` en `app.config.ts`, con valores por entorno (`environment.ts` / `environment.development.ts` + `fileReplacements`). Desarrollo: `http://localhost:5297/api`.

- [x] **F6.2 · Alta — Refactor del CRUD** *(hecho 2026-11-10: `VentasBackend` (HTTP y demo), `VentasStore` y un único `EntityCrudComponent` configurado por entidad en `data/entities.ts`; formularios reactivos. Se eliminó `services/ventas.service.ts`)*
  - Hoy hay 6 bloques casi idénticos (593 líneas de TS, 545 de HTML) y 30 métodos repetidos en el servicio.
  - Servicio genérico `CrudApi<T, TPayload>` y componente/configuración por entidad (columnas, campos del formulario, textos).
  - Formularios reactivos tipados en lugar de `ngModel` sobre objetos sueltos.

- [x] **F6.3 · Alta — Estados de carga, error y vacío** *(hecho 2026-11-10: carga, error con "Recargar", vacío vs. sin resultados, botones desactivados al guardar)*
  - Banner de error con "Reintentar" cuando la API no responde (distinto de "no hay datos").
  - Indicador de carga; botones deshabilitados mientras se guarda (hoy se puede enviar dos veces).

- [x] **F6.4 · Alta — Tema, idioma y fuentes del sitio** *(hecho 2026-11-10: textos ES/EN en `data/ventas-texts.ts` según el idioma del sitio; fechas y moneda con `Intl`)*
  - Tokens de tema (ver F1.3), textos traducidos usando `PortfolioLanguageService`, fuentes del sitio.

- [x] **F6.5 · Media — Formularios y validación** *(hecho 2026-11-10: `<form>` con etiquetas asociadas y error por campo; reglas: importes > 0, stock disponible, fechas de pago/liquidación ≥ venta, aviso si precio de venta < compra)*
  - `<form>` con envío por Enter, `<label for>` asociados, mensajes de error por campo.
  - Reglas: cantidades y precios > 0, `precioVenta` ≥ `precio` (aviso), cantidad vendida ≤ stock, `fechaPago` ≥ `fechaVenta`.

- [x] **F6.6 · Media — Tablas** *(hecho 2026-11-10: tarjetas en móvil, formulario encima en las tablas anchas, moneda (USD, constante `CURRENCY`) y fechas locales, acciones con el nombre del registro, foco al formulario al editar)*
  - En móvil: scroll horizontal o diseño en tarjetas (hoy se aplastan las de 8–11 columnas).
  - Formato de moneda y fechas (definir la moneda); acciones con contexto ("Editar Producto X").
  - Al editar en móvil, llevar el foco y el scroll al formulario.

- [x] **F6.7 · Media — Diálogos y avisos propios** *(hecho 2026-11-10: confirmación con `<dialog>` y avisos con `role=status/alert` y temporizador limpiado)*
  - Confirmación de borrado con `<dialog>` en lugar de `confirm()`.
  - Avisos con `role="status"`/`role="alert"`, temporizadores limpiados al salir.

- [x] **F6.8 · Media — Errores del back legibles** *(hecho 2026-11-10)*
  - Leer tanto `{ message }` como el formato estándar de ASP.NET (`ProblemDetails`: `title`, `detail`, `errors`).

- [x] **F6.9 · Media — Modo demo (sin servidor)** *(hecho 2026-11-10: `DemoVentasBackend` con datos de ejemplo en localStorage, mismas reglas de negocio que F7.2 y paso automático al modo demo si la API no responde (botones "Reintentar con la API" y "Restablecer datos"))*
  - Interfaz `VentasApi` con dos implementaciones: HTTP y en memoria/localStorage con datos de ejemplo.
  - Si la API no responde, pasar al modo demo con un aviso "Modo demo: los datos se guardan solo en tu navegador".
  - Permite publicar la demo aunque el back esté dormido o caído.

- [x] **F6.10 · Media — Panel de indicadores, búsqueda y filtros** *(hecho 2026-11-10: ventas, ingresos y margen del mes (sin canceladas) y productos con poco stock; búsqueda sin tildes, filtro por estado/categoría y paginación de 8)*
  - Ventas del mes, ingresos, margen (`precioVenta` − `precio`), productos con poco stock.
  - Búsqueda, filtros y paginación en las tablas.

- [x] **F6.11 · Baja — Miniatura de la imagen del producto** *(hecho 2026-11-10)* (`productoImg`, hoy se guarda pero no se muestra).

- [x] **F6.12 · Baja — Tests** *(hecho 2026-11-10: reglas del backend demo, lectura de errores y componente en modo demo (46 tests en total))* del servicio genérico y del modo demo.

---

## Fase 7 — Ventas: back (.NET + PostgreSQL) y despliegue

Back actual: ASP.NET Core + Entity Framework Core (con migraciones) + PostgreSQL 16 (`ventasdb`, en local en el puerto 5433).

- [ ] **F7.1 · Alta — Contrato API** — comparar el back con el [Anexo A](#anexo-a--contrato-de-la-api-de-ventas) y ajustar lo que no coincida (sobre todo respuestas 204, formato de errores, fechas y `''` frente a `null`).
- [ ] **F7.2 · Alta — Reglas de negocio en el back**
  - Al crear o editar una venta, descontar o ajustar stock en una transacción; rechazar si no hay stock.
  - Validar cantidades y precios.
  - Borrar un registro con dependencias (p. ej. producto con ventas) → `409` con mensaje claro.
- [ ] **F7.3 · Alta — CORS** para el dominio del portfolio, sus previews y `localhost` en desarrollo.
- [ ] **F7.4 · Alta — Configuración por entorno**
  - Cadena de conexión y secretos por variables de entorno (nunca en el repo); puerto desde `PORT`/`ASPNETCORE_URLS` para hostings con contenedores.
- [ ] **F7.5 · Alta — Dockerfile** multi-stage de .NET y endpoint `/health`.
- [ ] **F7.6 · Alta — Hosting** (ver [Anexo B](#anexo-b--opciones-de-hosting-gratuito))
  - Recomendado: API en Render (Docker, plan gratis; se duerme tras 15 min sin tráfico) o Azure App Service F1 (.NET nativo, 60 min de CPU al día).
  - Base de datos en Neon o Supabase (Postgres gratis). El Postgres gratis de Render caduca a los 30 días.
  - Verificar condiciones actuales en las páginas de precios antes de elegir.
- [ ] **F7.7 · Media — Datos de la demo pública**
  - Migraciones automáticas al desplegar, datos semilla, reinicio diario opcional (tarea programada) y limitación de peticiones (rate limiting de ASP.NET Core).
- [ ] **F7.8 · Alta — Conectar el front publicado**
  - URL de producción en `API_BASE_URL`; estado "Despertando servidor…" en el arranque en frío, con paso al modo demo si tarda demasiado.
  - Revertir F1.9: la tarjeta de Ventas vuelve a enlazar a la demo.
- [ ] **F7.9 · Baja — Documentación de la API** (Swagger/OpenAPI) enlazada desde la demo ("Ver API").
- [ ] **F7.10 · Baja — Convención de nombres en la BD**
  - Hoy hay `proveedors` (plural automático de EF) y mezcla de columnas en camelCase (`beneficiarioNombre`) con snake_case (`created_at`, `estado_venta_id`). Unificar, p. ej. con `EFCore.NamingConventions`.
- [ ] **F7.11 · Baja — Endpoint de contacto** (ejercicio opcional): formulario en el portfolio que envía a este back, con protección anti-spam (campo trampa o Cloudflare Turnstile).

---

## Fase 8 — Laboratorio de demos

Demos públicas propias, separadas de los proyectos de experiencia laboral.

- [ ] **F8.1 · Alta — Página `/demos`**
  - Rejilla de demos con estado, stack y enlace; enlace "Demos" en el menú.
- [ ] **F8.2 · Media — Demo 3D** con el `ThreeLogoComponent` existente
  - Moverlo a `components/demos/`, sustituir su lógica de tema propia (`dark-mode` en `body`) por `ThemeService`, cargar `three` solo en esa ruta, respetar movimiento reducido y liberar geometrías y materiales al salir.
- [ ] **F8.3 · Media — Demo con Capacitor** (proyecto nuevo, sin reutilizar la carpeta `android/` antigua).
- [ ] **F8.4 · Media — Requisitos comunes de cada demo**
  - Ficha con objetivo y stack, idiomas, tema claro/oscuro, botón de volver y sin errores en consola.

---

## Definición de hecho

Una tarea está terminada cuando, además de su criterio propio:

- Funciona en **ES y EN**, en **tema claro y oscuro**, en **móvil (375 px)** y **escritorio**.
- No hay errores en la consola del navegador.
- `npm run build` pasa (ojo: el CSS de cada componente da error por encima de 20 kB).
- Los tests pasan (desde F0.2) y el lint pasa (desde F0.4).
- Los textos nuevos están en `portfolio-content.ts` en los dos idiomas.
- Los colores nuevos usan los tokens de `src/styles.css`.

---

## Decisiones tomadas

| Fecha | Decisión |
|---|---|
| 2026-11-07 | Formato de la guía: Markdown en el repo con casillas. |
| 2026-11-07 | Se elimina `/about-me`; la portada es suficiente. |
| 2026-11-07 | `/demos` se oculta hasta construir el laboratorio de demos (Fase 8). |
| 2026-11-07 | Experiencia como línea de tiempo compacta + botón para descargar el CV completo. |
| 2026-11-07 | Claude traduce el CV al inglés y David revisa la redacción. |
| 2026-11-07 | "PDF con texto" (impresión del navegador) como segunda opción; se mantiene la descarga actual. |
| 2026-11-07 | El CV Generator mantiene su propio selector de idioma. |
| 2026-11-07 | Se mantienen comentados los datos de ejemplo de Laury en el CV Generator. |
| 2026-11-07 | Las capturas con nombres de clientes se pueden publicar. |
| 2026-11-07 | Se conservan `three-logo`, `three` y `gsap` para la demo 3D. |
| 2026-11-07 | Sin formulario de contacto por ahora; botón "Copiar email". Formulario opcional en Fase 7. |
| 2026-11-07 | La integración completa de Ventas va al final (Fase 7); antes se hace todo el front (Fase 6). |
| 2026-11-07 | Back de Ventas: ASP.NET Core + EF Core + PostgreSQL. |
| 2026-11-07 | Hosting del front pendiente de elegir entre Vercel y Cloudflare Pages. |
| 2026-11-07 | SEO: metaetiquetas primero; prerender solo si sobra tiempo (prioridad baja). |
| 2026-11-07 | Tests: mínimo razonable, sin objetivo de cobertura. |
| 2026-11-07 | Solo prioridades (Alta/Media/Baja), sin estimaciones de tiempo. |
| 2026-11-10 | Ventas: modo demo en el navegador mientras no haya API pública; misma interfaz `VentasBackend` para HTTP y demo. |
| 2026-11-10 | Ventas: precios en USD (constante `CURRENCY` en `entity-crud.component.ts`). Confirmado por David el 2026-11-15. |
| 2026-11-15 | Hosting del front: Cloudflare, como Worker con static assets y Workers Builds (conectado al repo de GitHub, despliegue automático en cada push a `main`; configuración en `wrangler.jsonc`). |
| 2026-11-15 | CV: "más de 4 años" / "4+ years" (la cifra de la home redondea los años desde enero 2023, así coincide). Los "estados de pago" de SourTrack son "invoice orders" en inglés. |
| 2026-11-15 | La tarjeta de Ventas enlaza ya a la demo (se quita `comingSoon`): el modo demo funciona sin back público. |
| 2026-11-15 | Contacto: LinkedIn y GitHub como iconos en la tarjeta; en el footer siguen como texto. |
| 2026-11-15 | URL pública: https://razamy-s-portfolio.ddmartinezpro.workers.dev. Canonical por ruta desde JS (`CanonicalLinkService`) y sin `og:url`, porque todas las rutas comparten `index.html`. Si se añade un dominio propio, cambiar la URL en los sitios que lista CLAUDE.md. |
| 2026-12-08 | Subtítulo de la portada y de la imagen OG: "Full Stack Developer · Angular · C#". |
| 2026-12-08 | Contacto (sustituye a la fila de los iconos): sin botón "Llamar"; botón principal "Enviar email" con icono, que lleva pegado un botón de copiar; debajo LinkedIn y GitHub con icono y texto, a la misma anchura. |
| 2026-12-08 | Front público en GitHub Pages (https://ddmartinezpro.github.io), con el repo renombrado a `ddmartinezpro.github.io`; Cloudflare queda como copia. Motivo: LinkedIn no lee `workers.dev` y un dominio propio es de pago. |
| 2026-12-08 | Contacto: sin separador en el botón de email; los botones tienen una franja invisible bajo su borde para que el hover no parpadee al subir 2 px. |
| 2026-12-08 | Los CV (ES/EN, formatos visual y AWS) incluyen el enlace al portfolio (`personal.website`, se muestra sin `https://`); PDF regenerados. |

---

## Anexo A — Contrato de la API de Ventas

Lo que espera hoy el front (`src/app/services/ventas.service.ts`). Base: `/api`, JSON en camelCase.

**Rutas** — cada recurso tiene `GET` y `POST` en la colección, y `GET`, `PUT` y `DELETE` en `/{id}`:
`/TipoPagos`, `/EstadoVentas`, `/CategoriaProductos`, `/Proveedores`, `/Productos`, `/Ventas`.

**Modelos** (respuesta → payload de creación/edición). Todas las respuestas incluyen además `id`, `createdAt` y `updatedAt`.

| Recurso | Respuesta | Payload |
|---|---|---|
| TipoPago | `tipoPagoNombre` | `tipoPagoNombre` |
| EstadoVenta | `nombre` | `nombre` |
| CategoriaProducto | `categoriaProductoNombre` | `categoriaProductoNombre` |
| Proveedor | `nombreApellidos`, `proveedorTelefono?`, `proveedorDireccion?` | igual |
| Producto | `productoNombre`, `descripcion?`, `productoImg?`, `cantidad`, `precio`, `precioVenta`, `fechaAdquisicion?`, `proveedor {id, nombre}`, `categoriaProducto {id, nombre}` | igual pero con `proveedorId` y `categoriaProductoId` |
| Venta | `beneficiarioNombre`, `beneficiarioTelefono?`, `beneficiarioDireccion?`, `cantidadVenta`, `conDomicilio`, `fechaVenta`, `fechaPago?`, `fechaLiquidacion?`, `producto {id, nombre}`, `tipoPago {id, nombre}`, `estadoVenta {id, nombre}` | igual pero con `productoId`, `tipoPagoId` y `estadoVentaId` |

**Detalles a cuidar**
- `PUT` y `DELETE` deben responder `204 No Content` (el front espera cuerpo vacío).
- Fechas enviadas como `yyyy-MM-dd`; el front lee las de vuelta con `substring(0, 10)`. Las columnas son `timestamp with time zone`: ojo con el desfase horario.
- Los opcionales de texto vacíos se envían como `''`, no como `null` (solo las fechas vacías van como `null`).
- Errores: hoy el front solo lee `{ message }`; tras F6.8 también `ProblemDetails`.

---

## Anexo B — Opciones de hosting gratuito

Comprobado con fuentes secundarias en noviembre 2026. **Verificar siempre en la página de precios oficial**, porque los planes gratuitos cambian con frecuencia.

| Uso | Opción | Notas |
|---|---|---|
| Front | Vercel (Hobby) | Gratis para uso personal no comercial. Previews por PR. |
| Front | Cloudflare Pages | Gratis; incluye Web Analytics sin cookies. |
| Front | Netlify | Plan gratis por créditos mensuales con tope. |
| API .NET | Render (free) | Docker; se duerme tras 15 min sin tráfico (arranque en frío lento). |
| API .NET | Azure App Service F1 | .NET nativo; 60 min de CPU al día; no apto para producción; pide tarjeta. |
| API .NET | Koyeb | Información contradictoria sobre si se duerme; verificar. |
| API JS/TS | Cloudflare Workers + D1 | Muy generoso y no se duerme, pero no ejecuta .NET. |
| API .NET | Cloudflare Containers | Ejecuta cualquier contenedor, pero solo con el plan Workers Paid (5 USD/mes); no hay versión gratis (comprobado 2026-12-08). |
| Front | GitHub Pages | Gratis y solo estático (sin back). LinkedIn genera bien la vista previa de `github.io`, a diferencia de `workers.dev` (2026-11-15). |
| Base de datos | Neon / Supabase | Postgres gratis (Supabase pausa proyectos inactivos). |
| Base de datos | Render Postgres (free) | Caduca a los 30 días; no recomendado. |

Fuentes: [flaviocopes — free tiers (sept. 2026)](https://flaviocopes.com/hosting-free-tiers/) · [Render — free tiers 2026](https://render.com/articles/platforms-with-a-real-free-tier-for-developers-in-2026.md) · [SnapDeploy — state of free hosting](https://snapdeploy.dev/state-of-free-hosting) · [DEV — free backend hosting 2026](https://dev.to/snapdeploy/free-backend-hosting-7-platforms-that-wont-kill-your-api-2026-1i1g) · [devplaybook — Cloudflare vs Vercel](https://devplaybook.cc/blog/best-hosting-platforms-developers-2026/)
