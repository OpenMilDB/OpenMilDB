# OpenMilDB

Open-source desktop application for visualizing Order of Battle (ORBAT) structures and OpenFactBook geopolitical data. Electron hosts the database. React and CesiumJS render the globe. The design is unclassified OSINT. See `docs/architecture.md` for the system diagram and `AGENTS.md` for the implementation contract.

---

## System architecture

Three layers share one precompiled SQLite database. ISO 3166-1 alpha-3 codes (`USA`, `UKR`) join ORBAT command nodes to national profiles.

| Layer | Scope | Standard | Store |
| :--- | :--- | :--- | :--- |
| **Geopolitical** | National metrics and capital positions for flag billboards | OpenFactBook JSON | Precompiled SQLite, queried by ISO 3166-1 alpha-3 |
| **Operational** | Deployments, base locations, and chain of command | ORBAT Mapper scenario; 20-digit MIL-STD-2525D / APP-6D SIDC; country token in text modifier Field CC | Relational SQLite tables, exported as nested `subordinates` |
| **Technical** | Platform, sensor, and weapon specifications | OpenMilDB JSON schemas (`platform.schema.json`, `weapon.schema.json`) | OSINT JSON, cited in `provenance.sources` |

OpenFactBook and ORBAT Mapper JSON are the canonical import and export formats. Datasets are ingested into SQLite before the desktop build ships.

### Precompiled SQLite pipeline

Build scripts translate JSON datasets into Flyway-style SQL (`migrations/V{N}__*.sql`) and a standalone SQLite file shipped as a downloadable artifact.

At runtime the Electron **main** process opens that file with `better-sqlite3` in WAL mode. On first launch or update, `umzug` applies pending migrations and records them in `schema_migrations`. An embedded Fastify server exposes the read API. The renderer never opens the database file. It calls Electron IPC, or HTTP for external clients.

The main process does not yet register those IPC handlers, and `better-sqlite3` is not installed. The globe currently draws the mock units in `src/config/mockUnits.ts`.

### Electron IPC

The renderer calls `window.electron.ipcRenderer.invoke`. `nodeIntegration` stays off and `contextIsolation` stays on.

| Interface | Response | Purpose |
| :--- | :--- | :--- |
| `db:getCapitals` | JSON array | Capital positions and flag icons on the Cesium globe |
| `db:getFactbook` | JSON object | OpenFactBook record for the country panel, tab 1 |
| `db:getOrbatsByCountry` | JSON array | ORBAT scenarios for one ISO 3166-1 alpha-3 code, tab 2 |
| `db:getOrbatTree` | JSON tree or adjacency list | Sidebar ORBAT tree and SIDC icons |
| `GET /api/v1/orbat` | ORBAT Mapper JSON | External read of the tree, nested `subordinates` |
| `GET /api/v1/factbook` | OpenFactBook JSON | External read of geopolitical metrics by alpha-3 code |

---

## Develop

```bash
npm run typecheck      # tsc --noEmit
npm run dev:vite       # Vite renderer on http://127.0.0.1:3000
npm run dev:electron   # Electron against that URL (requires VITE_DEV_SERVER_URL)
```

`npm run dev` frees port 3000, starts Vite, and starts Electron only after `dev:wait-and-electron` sees `http://127.0.0.1:3000`. `npm run build` runs `npm run typecheck`, then `vite build && electron-builder`.

---

## Key features

* **Composition over inheritance.** Sensors and weapons are independent records, attached to platforms through `sensor_mounts` and `weapon_stations`.
* **Provenance on every entry.** Classification fields sit beside `citation_url`, `source_type`, and `last_verified_utc`.
* **Unclassified baselines.** Published metrics stay on coarse scales (radar cross section 1–5, electronic warfare 1–10, baseline probability of kill) so the repository does not carry restricted parameters.
* **Private forks.** The published engine is OSINT. A fork inside a private network can replace baseline coefficients without sending that data back upstream.

---

## Classification and provenance

1. **Strict OSINT only.** Pull requests that add or change platform parameters must include an unclassified, publicly accessible URL in `provenance.sources`.
2. **No restricted data.** Pull requests that reference ITAR-controlled, classified, or restricted documents are rejected.

---

## License

Distributed under the Upstream Compatibility License V1.0. See LICENSE for details.
