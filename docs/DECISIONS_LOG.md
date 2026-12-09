# Decisions Log

## 2026-12-08
### Harden Electron IPC Bridge

- **Context**: The initial implementation of `electron/preload.js` exposed the entire `ipcRenderer` object to the renderer process, posing a security risk.
- **Decision**: Harden the `preload.js` script by using `contextBridge.exposeInMainWorld` to only expose a limited set of typed methods: `getCapitals`, `getFactbook`, `getOrbatsByCountry`, and `getOrbatTree`.
- **Implementation**:
    - Modified `electron/preload.js` to expose a hardened `window.electron` bridge.
    - Updated `src/vite-env.d.ts` with TypeScript definitions for the new bridge.
    - Refactored `src/services/dbService.ts` to use the typed bridge methods.
    - Updated `AGENTS.md` to reflect the hardened IPC contract.
- **Consequences**: Reduced attack surface, improved maintainability, and enhanced type safety at the IPC boundary.




### 2026-12-09
### Factbook UI/UX Polishing

- **Context**: The initial `FactbookPanel` used a simple vertical stack for all JSON data, leading to excessive scrolling and poor scannability for high-density intelligence data.
- **Decision**: Redesign the rendering logic to support a multi-column "intelligence dossier" layout.
- **Implementation**:
    - **Two-Column Rows**: Rendered level-2 fields as horizontal rows with fixed 200px labels and subtle dividers.
    - **Inline Metrics**: Developed a heuristic to detect "metric-like" objects (short key-value pairs) and render them as compact inline pills instead of nested lists.
    - **Typography**: Constrained narrative text to `75ch` max-width and increased line-height to 1.5 for better legibility.
    - **Scroll Refinement**: Added 32px bottom padding to the scrollable container to prevent content clipping.
- **Consequences**: significantly improved data density and scannability, making the interface feel like a professional intelligence tool.

### Completed Milestones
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
- Implemented secure HTML rich text rendering in `FactbookPanel` with `DOMPurify`.
- Implemented dynamic `FactbookPanel` with recursive JSON rendering and collapsible sections.

### Technical Notes
- **Fallback Logic**: SQL `COALESCE(capital_lat, lat)` is used in the main process to ensure the renderer receives valid coordinates even if capital-specific data is missing.
- **Type Safety**: IPC responses are now strictly typed via `@shared/types`.

### Project Status
- **In Progress**: Refining ORBAT tree navigation and sidebar hierarchy.
- **Next Steps**:
    - Implement `better-sqlite3` and `umzug` for production-grade database management.
    - Verify data ingestion coverage for fictional/training entities.
    - Add support for real-time telemetry updates in the Bottom Panel.
