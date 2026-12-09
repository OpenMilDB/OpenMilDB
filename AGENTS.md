# OpenMilDB

> **Upstream Compatibility License v1.0 — provenance header.** Unclassified OSINT only. Changes to platform parameters require a publicly accessible URL in `provenance.sources` (`citation_url`, `source_type`, `last_verified_utc`). Do not introduce ITAR-controlled, classified, or restricted source material.

Electron + React + CesiumJS desktop app for Order of Battle (ORBAT) visualization and OpenFactBook geopolitical data. Canonical design is `docs/architecture.md`. This file is the execution contract.

## Execution guardrails

Act as a full-stack engineer. Ship working code and keep existing architecture decisions intact. Call out real edge cases, performance bottlenecks, and structural bugs. Skip design debate unless asked or a critical flaw blocks the change.

- Implement the change. When context is missing, pick a sensible default, implement it, and state the assumption in one or two sentences.
- Touch only the files and functions the task needs.
- Before finishing renderer or Electron UI work, run `npm run typecheck`. Use `npm run dev:vite` and `npm run dev:electron` to exercise the desktop shell.

## Commands

```bash
npm run typecheck      # tsc --noEmit
npm run test           # Run shared and electron unit tests
npm run dev:vite       # Vite renderer on http://127.0.0.1:3000
npm run dev:electron   # Electron against that URL (requires VITE_DEV_SERVER_URL)
```

`npm run test:shared` runs pure domain logic tests. `npm run test:electron` runs main-process tests with Electron mocks. `cd data-pipeline && npm run test` runs the build-pipeline ingestion tests.

`npm run dev` frees the port, starts Vite, then launches Electron via `dev:wait-and-electron` once `http://127.0.0.1:3000` responds. `npm run build` runs `npm run typecheck`, then `vite build && electron-builder`.

## IPC contracts

Main owns the database. The renderer calls these channels through `window.electron.ipcRenderer.invoke`. Responses use the formats below. Do not invent parallel channel names.

| Channel | Response | Purpose |
| :--- | :--- | :--- |
- **Done**:
    - Created `/shared` directory for domain logic and types.
    - Modularized Electron DB (`electron/db.ts`) and IPC (`electron/ipc.ts`).
    - Implemented geographic fallback: `displayLat/Lon` prioritizing Capital City coordinates over Country Centroids.
    - Established `dbService.ts` for typed renderer-to-main communication.
    - Achieved 100% pass rate on IPC and Capital data unit tests.
    - Staged and committed `.clineignore`.
    - Implemented unified Geopolitical Layer with national flags and capital stars.
    - Developed interactive `BottomPanel` with Factbook and ORBAT data integration.
    - Migrated mock units to 20-digit MIL-STD-2525D SIDC compliance.
    - Implemented secure HTML rich text rendering in `FactbookPanel` with `DOMPurify`.
    - Implemented dynamic `FactbookPanel` with recursive JSON rendering and collapsible sections.
    - Standardized SIDC affiliation parsing for both 20-digit (2525D) and 15-character (legacy) codes.


| `db:getCapitals` | JSON array | Capital positions and flag icon references for Cesium |
| `db:getFactbook` | JSON object | OpenFactBook record for the country detail panel, tab 1 |
| `db:getOrbatsByCountry` | JSON array | ORBAT scenarios for an ISO 3166-1 alpha-3 code, tab 2 |
| `db:getOrbatTree` | JSON tree or adjacency list | Sidebar ORBAT tree and globe SIDC icons |

Read API, when the embedded server exists:

| Route | Response | Purpose |
| :--- | :--- | :--- |
| `GET /api/v1/orbat` | ORBAT Mapper JSON | External ORBAT tree, nested `subordinates` |
| `GET /api/v1/factbook` | OpenFactBook JSON | Geopolitical metrics by ISO 3166-1 alpha-3 |

`electron/preload.js` currently exposes a generic `invoke` / `on` / `send` bridge. `electron/main.ts` registers no `ipcMain` handlers. Adding a channel means a typed handler in main and a typed wrapper in the renderer. Keep `nodeIntegration: false` and `contextIsolation: true`.

## MIL-STD-2525D SIDC

Symbology is **20-digit MIL-STD-2525D / APP-6D**. Country tokens go in text modifier **Field CC**.

- Store and pass the 20-digit code on the unit record. Do not truncate it to the legacy 15-character 2525C form.
- Affiliation styling may read standard identity from the SIDC. Friendly, hostile, neutral, and unknown stay visually distinct.
- Globe icons go through `src/utils/symbolUtils.ts` (`milsymbol`) and `src/hooks/useSymbolLayer.ts`.
- The mock set in `src/config/mockUnits.ts` still uses 15-character codes (`SFGPUCI---*****`). Replace those codes when a step is specifically about SIDC compliance. Leave them in place for unrelated UI work.

ISO 3166-1 alpha-3 (`USA`, `UKR`) is the join key between ORBAT command nodes and OpenFactBook profiles.

## Data stack

**Current.** No SQLite, Fastify, or migration runner is installed. The renderer keeps `INITIAL_TACTICAL_UNITS` in React state and draws them on the globe. There is no JSON dump loader in `src/` or `electron/`.

**Planned (`docs/architecture.md`).** Do not add a second store beside this design.

- Canonical import and export: OpenFactBook JSON and ORBAT Mapper scenario JSON.
- Build pipeline writes Flyway-style `migrations/V{N}__*.sql`, then a precompiled SQLite file shipped as a downloadable artifact.
- Runtime engine: `better-sqlite3` in WAL mode inside the Electron main process. `umzug` applies pending migrations and records them in `schema_migrations`.
- Embedded Fastify serves the read routes above. The sidebar may also query SQLite through the IPC channels. The renderer does not open the database file.

Unit trees live in relational tables and are exported as nested ORBAT Mapper `subordinates` only at the API boundary.


## Current Status & Next Steps

### State (Updated 12/8/2026)
- **Done**:
    - Created `/shared` directory for domain logic and types.
    - Modularized Electron DB (`electron/db.ts`) and IPC (`electron/ipc.ts`).
    - Implemented geographic fallback: `displayLat/Lon` prioritizing Capital City coordinates over Country Centroids.
    - Established `dbService.ts` for typed renderer-to-main communication.
    - Achieved 100% pass rate on IPC and Capital data unit tests.
    - Staged and committed `.clineignore`.
    - Implemented unified Geopolitical Layer with national flags and capital stars.
    - Developed interactive `BottomPanel` with Factbook and ORBAT data integration.
    - Migrated mock units to 20-digit MIL-STD-2525D SIDC compliance.
    - Standardized SIDC affiliation parsing for both 20-digit (2525D) and 15-character (legacy) codes.
- **In Progress**: 
    - Refining ORBAT tree navigation and sidebar hierarchy.
- **Next**:
    - Implement `better-sqlite3` and `umzug` for production-grade database management.
    - Verify data ingestion coverage for fictional/training entities.
    - Add support for real-time telemetry updates in the Bottom Panel.

### Technical Notes
- **Fallback Logic**: SQL `COALESCE(capital_lat, lat)` is used in the main process to ensure the renderer receives valid coordinates even if capital-specific data is missing.
- **Type Safety**: IPC responses are now strictly typed via `@shared/types`.
