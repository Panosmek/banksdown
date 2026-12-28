# BanksDown

**BanksDown** is a live global tracker for banking outages, cyberattacks, and disruptions, shown on an interactive 3D globe.

Live site: [https://banksdown.com](https://banksdown.com)

Each incident is dated, summarized, and linked to public sources so you can check the original reporting.

## Features

- **3D / 2D interactive globe** — switch between a globe projection and a flat map, with map and satellite basemaps
- **Live pulsing outage markers** — active incidents pulse on the map; earlier events stay visible for context
- **Incident details with verified sources** — open a marker or list item for the summary, affected institution, and cited sources
- **Greece focus page** — [`/greekcartel`](https://banksdown.com/greekcartel) covers Greek banking cartel findings, fee rulings, and related outages
- Search, filters, list view, and insights for browsing the incident log

## Tech stack

- [Vite](https://vite.dev/)
- [MapLibre GL](https://maplibre.org/)

Incident data lives in `public/data/` as JSON. The app is a static frontend with no backend required for local development.

## Local setup

```bash
npm install
npm run dev
```

The dev server listens on [http://127.0.0.1:4173](http://127.0.0.1:4173).

Production build:

```bash
npm run build
```

Preview the build with `npm run preview`.

## Contributing

Contributions are welcome.

- **Report a bank outage:** open an [Issue](https://github.com/Panosmek/banksdown/issues) with the bank or institution, country, date, what failed, and links to official notices or news coverage.
- **Code or data changes:** open a pull request. For incident updates, edit `public/data/incidents.json` (current/live items) or `public/data/events.json` (historical items) and keep source URLs attached.

Please include verifiable public sources. Do not submit secrets, credentials, or private customer data.

## License

[MIT](LICENSE) © 2026 Panos Mekras
