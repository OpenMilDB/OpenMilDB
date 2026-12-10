# Decisions Log

## 2026-12-09
### MIL-STD-2525D Unit Symbol and Country Flag Rendering in ORBAT Tree Panel

- **Context**: The ORBAT tree panel rendered country flags and unit tactical symbols alongside text hierarchy nodes. Initial implementations resulted in tiny/malformed symbol rendering when passing `uniqueDesignation` (due to SVG viewBox expansion for text labels) and inconsistent flag dimensions.
- **Decision**:
  1. Generate `milsymbol` resources for ORBAT tree nodes without `uniqueDesignation` text modifiers, allowing `milsymbol` to produce a tight tactical frame/icon.
  2. Standardize tree panel icon sizing to `20px x 20px` for unit symbols and `20px x 14px` (`objectFit: 'cover'`) for country flags.
  3. Ensure robust fallback SIDC handling (`SFGPUCI---*****`) and support for complex 15-character SIDCs (e.g. `SNGPUCIZ---HXCG`).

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


### Bottom Panel UX Enhancements

- **Context**: The bottom panel was previously limited to ~1/3 of the viewport height (500px), which made reading long Factbook entries or complex ORBAT trees difficult. Users also lacked a quick way to toggle between compact and expanded views.
- **Decision**: Increase the maximum drag-resize limit to 80% of window height and add a Maximize/Restore toggle.
- **Implementation**:
    - **Increased Resize Limit**: Updated `usePanelLayout.ts` to allow dragging the bottom panel up to 80% of `window.innerHeight`.
    - **Maximize Toggle**: Added a `⤢` button to `BottomPanel.tsx` that snaps the height to 75% of the viewport or restores it to 200px.
    - **Automated Resize**: Refactored `usePanelLayout.ts` to use a `useEffect` that triggers `viewer.resize()` automatically whenever `treeWidth` or `telemetryHeight` changes, ensuring Cesium always fills its container without manual trigger calls in event handlers.
- **Consequences**: significantly improved usability for data-heavy views while maintaining a responsive 3D globe.


### CesiumJS Billboard Depth-Testing and Terrain Clipping Fix

- **Context**: Country flags and capital stars were clipping into the 3D globe when tilted and were visible through the Earth even when on the far side.
- **Decision**: Enable globe-wide depth testing and adjust billboard rendering parameters to balance terrain clipping prevention with proper occlusion.
- **Implementation**:
    - **Global Depth Test**: Enabled `viewer.scene.globe.depthTestAgainstTerrain = true` by default in `useCesiumViewer.ts` and ensured it persists in `useMapTerrain.ts`.
    - **Clamping**: Switched flags and stars to `Cesium.HeightReference.CLAMP_TO_GROUND`.
    - **Vertical Origin**: Set stars to `Cesium.VerticalOrigin.BOTTOM` to keep them above terrain surface.
    - **Bounded Depth Test**: Replaced `Number.POSITIVE_INFINITY` with `5,000,000` meters for `disableDepthTestDistance`. This allows icons to "cheat" depth testing at close ranges (preventing terrain flickering/clipping during tilt) while ensuring the globe correctly occludes them at planetary distances.
- **Consequences**: Realistic icon rendering that respects both local terrain slopes and global horizon occlusion.


### Semantic CSS Architecture and Design System

- **Context**: The application previously relied on scattered inline styles and hardcoded color values, making theme management and UI consistency difficult. Third-party widgets (CesiumJS) also required manual styling overrides that often conflicted with app logic.
- **Decision**: Implement a cohesive, production-ready CSS stylesheet using modern CSS features like `@layer` for cascade control and CSS custom properties for a single source of truth.
- **Implementation**:
    - **Global Stylesheet**: Created `src/styles/globals.css` with five explicit `@layer` sections (`reset`, `tokens`, `base`, `components`, `overrides`).
    - **Design Tokens**: Defined semantic CSS variables on `:root` for colors (Tactical Dark theme), typography, spacing, and z-index layers.
    - **Tactical Components**: Implemented reusable CSS classes for `.panel`, `.btn`, `.badge`, `.readout`, and `.hud-container`.
    - **Cesium Overrides**: Scoped CesiumJS widget overrides inside the `overrides` layer to ensure consistent tactical appearance without `!important` bloat where avoidable.
    - **Refactoring**: 
        - Integrated `globals.css` into `src/main.tsx`.
        - Refactored `src/components/CoordinateHUD.tsx` to remove hardcoded hex values and adopt the token system.
- **Consequences**: Established a scalable foundation for UI development, simplified theme management, and improved code maintainability by decoupling style from component logic.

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
- Implemented semantic CSS architecture with CSS Variables and Cascade Layers (`@layer`).
### Unified ORBAT Tree Navigation

- **Context**: The sidebar previously displayed a flat list of mock units, and country selection was separate from unit navigation. Complex military hierarchies were difficult to visualize and navigate.
- **Decision**: Implement a single unified tree in the left sidebar organized by country and force group, with integrated search and expand/collapse controls.
- **Implementation**:
    - **Recursive Tree Component**: Developed `src/components/OrbatTreePanel.tsx` to handle nested military structures (Country -> Command -> Echelon -> Unit).
    - **Dual Grouping Logic**: Supports both flat organization (via `higherFormation`) and deep hierarchical nesting (via `parentId`).
    - **Compact UI**: Added a VS Code-style search bar and global "Expand All" / "Collapse All" controls.
    - **Bi-directional Selection Sync**:
        - Selecting a unit in the tree highlights it on the globe and opens the detail panel.
        - Picking a unit or country on the globe automatically expands the tree to reveal and highlight the selected node.
    - **Refactored Bottom Panel**: Removed redundant ORBAT listings from the bottom drawer, focusing it on scenario metadata and unit attributes.
- **Consequences**: significantly streamlined navigation for multi-national ORBATs and established a scalable foundation for large-scale data visualization.



### Technical Notes
- **Fallback Logic**: SQL `COALESCE(capital_lat, lat)` is used in the main process to ensure the renderer receives valid coordinates even if capital-specific data is missing.
- **Type Safety**: IPC responses are now strictly typed via `@shared/types`.

### Interactive Unit Node Expansion in ORBAT Tree

- **Context**: Subordinate units (such as SAM battalions under air defense groups) were nested in the recursive tree structure, but clicking parent units in `OrbatTreePanel` only triggered selection without expanding/collapsing child nodes.
- **Decision**: Update `OrbatTreePanel` click handling so that clicking any unit node with child subordinates toggles its expansion state in addition to selecting it.
- **Implementation**:
    - Modified `src/components/OrbatTreePanel.tsx` unit click handler to toggle `expandedNodes` when `hasChildren` is true.
- **Consequences**: Users can now interactively expand and collapse parent units (like groups and brigades) to view all subordinate battalions and units loaded from the database.

### ORBAT Tree Country Filtering and Affiliation Selector

- **Context**: Users need the ability to filter visible countries in the ORBAT tree and globe, as well as override country standard identities (Allied / Enemy / Neutral) affecting SIDC symbol rendering everywhere.
- **Decision**: 
  1. Added a Filter toggle button in the left ORBAT panel header to the right of the "Collapse All" button.
  2. When Filter is active, revealed per-country include checkboxes and an Allied / Enemy / Neutral selector.
  3. Unchecked countries hide their branch in the ORBAT tree and hide their Cesium entities/markers on the globe.
  4. Selecting Allied / Enemy / Neutral updates country affiliation and dynamically transforms unit SIDC codes (supporting both 20-digit 2525D and 15-character legacy 2525C formats) across tree icons and Cesium symbol layers.
- **Implementation**:
  - Added `setAffiliationInSIDC` in `shared/utils/sidc.ts`.
  - Updated `src/components/OrbatTreePanel.tsx` with filter UI and branch hiding.
  - Updated `src/App.tsx` with inclusion state, affiliation state, SIDC updates, and visible unit filtering for Cesium.
- **Consequences**: Provides flexible control over tactical display visibility and national affiliations.


### SIDC Symbol Fixes, Arnland Resolution, and Neutral Affiliation Default

- **Context**: Kiwiland armor battalions lost their tank symbol modifier during affiliation changes; Arnland units were missing country code resolution; mock units flashed on startup; and country tree text colors were hardcoded blue with an Allied default.
- **Decision**:
  1. Updated armor/mechanized unit templates and OOB SIDC codes from `SFGPUCG-------P` to `SFGPUCT-------P` (`T` for tank/armor).
  2. Fixed organization parser to correctly resolve Arnland (`ARN`) country codes and names.
  3. Initialized unit state to `[]` in `src/App.tsx` to eliminate startup flashing of mock test data.
  4. Updated country name text colors in `OrbatTreePanel.tsx` to dynamically match their affiliation color (Allied blue, Enemy red, Neutral green).
  5. Changed default affiliation and text color fallback to **Neutral**.
- **Implementation**:
  - Updated parser in `data-pipeline/builder/src/parsers/organization.ts`.
  - Updated SSOT JSON files for KWL and EMU ground templates/OOBs.
  - Updated `src/App.tsx` and `src/components/OrbatTreePanel.tsx`.
- **Consequences**: Accurate MIL-STD-2525 symbol rendering for armor units, correct Arnland entity handling, clean startup without test data flashing, and Neutral default affiliation with matching tree text colors.

