# 🌍 EcoLink Zambia

**Environmental Action, Community Impact & Sustainability Platform.**

EcoLink Zambia helps people learn about environmental problems, report them, take practical action and track their impact, all in one place.

> **Version 1: frontend prototype.** Pure HTML, CSS and JavaScript with no backend and no libraries.
> Reports and scores are saved in the visitor's own browser (`localStorage`).
> Dashboard, goals and home-page figures start at 0; the admin will add the real figures (province data lives in `js/data.js`).

## Features

| Page | What it does |
|---|---|
| Home | Clean, simple layout: hero with app preview, stats, "How it works", **Eco tip of the day** (`#daily`) and Green Opportunities |
| Report | Report form with **photo preview + drag & drop**, **"Use my location" (GPS)**, severity picker, character counter. Saved reports can be **searched, filtered, deleted and exported to CSV** |
| Carbon | **Carbon footprint calculator**: live sliders, breakdown chart, comparison with averages, personalised tips, save and share (Web Share API / clipboard) |
| Impact | **Environmental Health Index by Province**: top-3 podium, animated ranked bar chart (switch between *Health score* and *Fewest reports*), hover breakdowns, key findings and a data table. Plus an interactive Zambia province map, KPI counters, progress bars and Green Champions |
| Goals | Five goals aligned with UN SDGs 6, 11, 12, 13 and 15 |
| About / Contact | About the platform and founder; contact form (demo; not sent) |

**Across the whole site**
- **Installable app + offline (PWA):** `manifest.webmanifest` and a service worker (`sw.js`) let the site be installed and opened without internet after the first visit
- Light theme, sticky blurred navbar, breadcrumbs, scroll progress bar, back-to-top button, pop-up notifications (toasts), online/offline notice
- Points system shared by reports and the calculators
- Professional icons from **Font Awesome Free 6.5** (stored locally in `vendor/fontawesome`, so they work offline)
- Responsive from 320 px phones to desktops; keyboard, screen-reader and reduced-motion support

`pages/careers.html`, `opportunities.html`, `projects.html` and `learning.html` are only redirects kept so old links keep working. They can be deleted.

## Presentation demo script (about 5 minutes)
1. **Home:** scroll the page (progress bar, animated counters, reveal effects).
2. **Carbon:** move the sliders and watch the total, chart and tips update; press *Share*.
3. **Impact:** scroll to the province ranking: watch the bars grow, switch to *Fewest reports*, hover a province for its breakdown.
4. **Waste:** play a round of the sorting game.
5. **Report:** add a photo, press *Use my location*, submit; then search and *Export CSV*.
6. **Offline:** DevTools → Network → *Offline*, then reload a page. It still works.

## How to run

No build step is needed.

- **XAMPP (recommended):** keep the folder in `htdocs` and open <http://localhost/ecolinkzabia/>. Offline mode needs `http://`, not `file://`
- **VS Code:** right-click `index.html` → *Open with Live Server*
- **Quick look:** open `index.html` directly in a browser (everything works except offline mode)

## Project structure

```
ecolinkzabia/
├── index.html            Home page
├── 404.html              "Page not found" page
├── manifest.webmanifest  App name, icons and colours (installable app)
├── sw.js                 Service worker: offline support
├── robots.txt
├── vendor/fontawesome/  Font Awesome Free icons (CSS + fonts, used as <i class="fa-solid ..."> tags)
├── css/
│   ├── style.css         Design system: colours, navbar, page headers, cards, buttons, forms, footer, toasts
│   ├── responsive.css    Fine-tuning for small phones (390 / 360 / 320 px)
│   ├── home.css          Home page layout and decoration
│   ├── tools.css         Carbon calculator, report form
│   └── dashboard.css     Impact dashboard only
├── js/
│   ├── main.js           Shared: helpers (window.EcoLink), toasts, menu, theme, scroll effects, counters, offline
│   ├── data.js           Province figures (start at 0) and eco tips
│   ├── home.js           Home: province board, eco tip
│   ├── report.js         Report form, photo, GPS, saved reports, CSV export
│   ├── carbon.js         Carbon footprint calculator
│   ├── dashboard.js      Impact page figures
│   ├── province-chart.js Environmental Health Index by Province (Impact page)
│   └── contact.js        Contact form validation
├── images/
│   ├── hero.avif, jetty-kalala.jpg, logo.svg
│   ├── icons/            App icons (192, 512, maskable, Apple)
│   └── sdg/              UN SDG icons (local copies)
└── pages/                All other pages
```

### Conventions
- Every page shares the same `<head>`, navbar, breadcrumb header and footer. When adding a page, copy an existing one (e.g. `pages/carbon.html`), change the title, description, breadcrumb and the `active` / `aria-current="page"` link, and add it to `PRECACHE` in `sw.js`.
- Scripts load with `defer`. `main.js` must come before page scripts because they use `window.EcoLink`.
- No inline `<script>` blocks; static styling lives in CSS classes.
- User-entered text is always escaped (`EcoLink.escapeHTML`) before being put into the page.

### localStorage keys
`ecolink-reports`, `ecolink-points`, `ecolink-greenscore`, `ecolink-carbon`

## Quality checks
- HTML: <https://validator.w3.org/>
- Lighthouse: Chrome DevTools → *Lighthouse* → Performance, Accessibility, Best Practices, SEO (and the PWA/installability check)

## Roadmap
- **V1 (now):** HTML + CSS + JS, installable and offline-ready
- **V2:** PHP + MySQL (shared header/footer includes, stored reports)
- **V3:** User authentication
- **V4:** GIS integration (real action map)
- **V5:** Native mobile app

## Credits
- Icons: Font Awesome Free (https://fontawesome.com, icons CC BY 4.0, fonts SIL OFL 1.1, code MIT)
- SDG icons: United Nations Sustainable Development Goals (<https://www.un.org/sustainabledevelopment/news/communications-material/>)
- Carbon factors are simplified averages for education, explained on the calculator page

## Author
Jetty Kalala, Environmental Management System student
