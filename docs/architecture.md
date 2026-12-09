# OpenMilDB System Architecture

OpenMilDB is an embedded, single-binary desktop application built on Electron and CesiumJS for managing and visualizing hierarchical military Order of Battle (ORBAT) structures and geopolitical World Factbook datasets.

---

## 1. System Context & Overview

```mermaid
flowchart TD
    subgraph BuildPipeline["DATA PRE-PROCESSING & BUILD PIPELINE"]
        JSONs["OpenFactBook & ORBAT Mapper JSONs"]
        Compiler["Schema Compiler Script"]
        SQLFiles["Migrations / Seeds (V*.sql)"]
        PrebuiltDB[("Pre-compiled SQLite DB<br/>(Downloadable Artifact)")]

        JSONs --> Compiler
        Compiler --> SQLFiles
        SQLFiles --> PrebuiltDB
    end

    subgraph ElectronMain["ELECTRON MAIN PROCESS"]
        direction TB
        Fastify["Embedded Fastify API<br/>(REST / Read)"]
        SQLite[("better-sqlite3 Engine<br/>(SQLite WAL Mode)")]
        
        SQLite --- PrebuiltDB
        Fastify <-->|"IPC / Internal Query"| SQLite
    end

    subgraph ElectronRenderer["FRONTEND / RENDERER PROCESS (React + CesiumJS)"]
        direction TB
        subgraph GlobeView["CesiumJS 3D Viewport"]
            Flags["Capital Flags Layer"]
            Units["ORBAT Unit Icons (SIDC)"]
        end

        subgraph SidebarUI["React UI Layout"]
            Search["Country Search Bar"]
            SidebarList["Country / ORBAT Sidebar"]
            
            subgraph DetailDrawer["Country Detail Panel"]
                TabFactbook["Tab 1: OpenFactBook Metrics"]
                TabOrbat["Tab 2: Available ORBATs"]
            end

            Tree["Interactive ORBAT Tree"]
        end

## Geopolitical Layer (Capitals & Flags)

The application includes a unified Geopolitical Layer that visualizes national identity and administrative centers.

- **National Flags**: Rendered as billboards at country centroids (sourced from OpenFactBook `lat`/`lon`).
- **Capital Stars**: Gold star icons rendered at precise capital coordinates (`capital_lat`/`capital_lon`).
- **Dynamic Styling**: 
    - Flags are scaled for visibility at high altitudes.
    - Capital stars and labels fade in as the camera approaches (below 5,000km).
- **Toggle Control**: Managed via the "National Capitals & Flags" overlay in the Layer Picker.
- **Asset Management**: Flag assets are stored in `public/media/flags/` and mirrored from `external/OpenMilData`.

    end

    Fastify <-->|"HTTP REST API"| ElectronRenderer
    SidebarUI <-->|"Direct Sync Query / IPC"| SQLite
    GlobeView <-->|"Selection Events / Render Sync"| SidebarUI
```

---

## 2. User Experience & Application Workflow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Globe as CesiumJS Globe
    participant Sidebar as React Sidebar / Search
    participant Panel as Detail Drawer
    participant DB as SQLite DB

    Note over Globe,Sidebar: Application Launch
    DB->>Globe: Load country capital coordinates & render Flag Icons
    
    alt Selection via Globe
        User->>Globe: Click Flag Icon over capital
    else Selection via Search / Sidebar
        User->>Sidebar: Search / Select country name
    end

    Sidebar->>Panel: Open Country Panel (Defaults to Tab 1)
    DB->>Panel: Fetch & render OpenFactBook data (Tab 1)
    
    User->>Panel: Switch to Tab 2 (Available ORBATs)
    DB->>Panel: Query available ORBAT scenarios for ISO 3166-1 alpha-3 code
    
    User->>Panel: Click target ORBAT scenario
    DB->>Sidebar: Populate interactive ORBAT Tree in sidebar
    DB->>Globe: Render MIL-STD-2525D unit icons on 3D Globe
```

---

## 3. Core Architectural Pillars

### 3.1 Declarative Schema & Pre-built DB Pipeline
- **Defining Formats:** OpenFactBook and ORBAT Mapper JSON schemas serve as the canonical import and export data formats.
- **Automated SQL Translation:** Build scripts translate JSON schemas and raw dataset files into Flyway-style SQL migration and seed scripts (`migrations/V{N}__*.sql`).
- **Pre-compiled Distribution:** To avoid runtime performance bottlenecks associated with loading thousands of raw JSON files on startup, datasets are pre-ingested into a standalone SQLite database distributed as a downloadable asset.
- **Engine Versioning:** On initial run or update, `umzug` applies pending schema migrations and logs progress to `schema_migrations`.

### 3.2 Operational Layer (ORBAT Mapper Specification)
- **Standard:** Armed forces deployments, command hierarchies, and visual mapping vectors adhere to the **ORBAT Mapper Scenario** schema.
- **Hierarchy Mapping:** Unit trees are stored in relational SQLite tables for instant query response and exported to nested ORBAT Mapper `subordinates` arrays when requested.
- **Symbology Standard:** Symbology uses 20-digit **MIL-STD-2525D / APP-6D** Symbol Identification Codes (SIDC). Country tokens populate the text modifier overlay box (**Field CC**).

### 3.3 Geopolitical Layer (OpenFactBook Integration)
- **Standard:** National metrics adhere to the **OpenFactBook** schema format.
- **Relational Indexing:** The **ISO 3166-1 alpha-3** token (e.g., `USA`, `UKR`) links ORBAT command nodes to national profiles.
- **Capital Flag Visualization:** Coordinates derived from OpenFactBook entries render country flag billboards at capital city positions on the Cesium globe viewport.

---

## 4. Component Interface Matrix

| Interface | Protocol / Layer | Data Format | Target Functionality |
| :--- | :--- | :--- | :--- |
| **`IPC: db:getCapitals`** | Electron Bridge | JSON Array | Reads capital positions and flag icon references to plot on CesiumJS |
| **`IPC: db:getFactbook`** | Electron Bridge | JSON Object | Fetches OpenFactBook details for Tab 1 panel display |
| **`IPC: db:getOrbatsByCountry`**| Electron Bridge | JSON Array | Fetches available ORBAT scenario listings for Tab 2 |
| **`IPC: db:getOrbatTree`** | Electron Bridge | JSON Tree / Adjacency | Populates the sidebar ORBAT tree and renders unit SIDC icons on the globe |
| **`GET /api/v1/orbat`** | HTTP / Fastify | ORBAT Mapper JSON | Exposes ORBAT tree structure to external systems using standard format |
| **`GET /api/v1/factbook`** | HTTP / Fastify | OpenFactBook JSON | Exposes geopolitical metrics by ISO 3166-1 alpha-3 code |

---

## 5. Data Integrity & Lifecycle (SSOT Strategy)

The application follows a **Round-Trip Architecture** to ensure that data can be viewed and edited in a high-performance GUI while maintaining a transparent, version-controlled Single Source of Truth.

### 5.1 Single Source of Truth (SSOT)
The canonical data records are the structured JSON files stored within the `external/OpenMilData` git submodule. This includes:
- **Factbook**: Geopolitical metrics and national profiles.
- **Organization**: Tables of Organization and Equipment (TOE) templates.
- **ORBATs**: Specific scenario deployments and command hierarchies.
- **Equipment**: Platform specs, munitions, and components.

### 5.2 The SQLite Cache Layer
The `openmil.db` SQLite database (managed by `better-sqlite3` in the Electron Main process) acts as a **high-performance query cache**. 
- **Performance**: Provides instant spatial and hierarchical queries that would be computationally expensive to perform across hundreds of raw JSON files.
- **Relational Integrity**: Enforces Foreign Key constraints between units, equipment, and countries.
- **Resilience**: If the database is corrupted or lost, it can be fully reconstructed by re-running the `data-pipeline` against the JSON source files.

### 5.3 Bi-directional Synchronization
To support editing, the system implements a "Flush-to-Disk" workflow:
1.  **GUI Edit**: User modifies a record (e.g., changing a unit's location or equipment quantity) in the React frontend.
2.  **Atomic Write**: The Electron Main process updates the corresponding row in the SQLite database.
3.  **JSON Export**: The application invokes the `data-pipeline` logic to serialize the updated database state back into the specific JSON file in the `OpenMilData` submodule.
4.  **Deterministic Serialization**: The exporter uses consistent key-ordering and pretty-printing to ensure that Git diffs only reflect actual data changes, allowing the submodule to be committed and pushed back to the upstream repository.

### 5.4 Separation of Concerns
The **`data-pipeline`** resides at the top level of the repository, outside of `/src`. This keeps data engineering dependencies (like complex parsers and schema validators) separate from the application runtime, ensuring a smaller, more stable distribution binary while allowing the app to call into the pipeline logic during sync operations.