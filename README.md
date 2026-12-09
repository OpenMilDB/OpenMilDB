# OpenMilDB

Open-source desktop application for visualizing Order of Battle (ORBAT) structures and OpenFactBook geopolitical data. Electron hosts the database. React and CesiumJS render the globe. The design is unclassified OSINT. See `docs/architecture.md` for the system diagram and `AGENTS.md` for the implementation contract.

---

## 🚀 Quick Start

### 1. Prerequisites
- **Node.js**: Version 20.x or higher.
- **npm**: Version 10.x or higher.
- **Git**: Required for submodule management.
- **Build Tools**: `xcode-select --install` (macOS) or `build-essential` (Linux) for `better-sqlite3`.

### 2. Setup
```bash
# Clone the repository
git clone <repository-url>
cd OpenMilDB

# Initialize data submodules (Single Source of Truth)
git submodule update --init --recursive

# Install all dependencies
npm install

# Initialize and build the tactical SQLite database
cd data-pipeline
npm install
npm run build:db
cd ..
```

### 3. Run Development Environment
```bash
# Start Vite and Electron
npm run dev
```

---

## 🛠 Project Structure & Development

### Data Pipeline (`/data-pipeline`)
The tactical data pipeline aggregates OSINT data (World Factbook, equipment catalogs, and ORBATS) into a unified SQLite database.

- **Build Database**: `npm run build:db` (processes JSON/Markdown into `openmil.db`)
- **Test Pipeline**: `npm test` (Vitest integration tests for parsers)
- **Validate Data**: `npm run validate` (Ensures source JSON matches schemas)
- **Structure**:
  - `builder/src/parsers/`: Logic for Factbook, Equipment, Organizations, and ORBATS.
  - `builder/src/utils/`: Geographic mapping, ISO resolution, and deterministic serialization.

### Electron App (`/`)
The desktop application provides high-performance visualization and editing.

- **Typecheck**: `npm run typecheck`
- **Vite (Web)**: `npm run dev:vite` (Renderer on http://127.0.0.1:3000)
- **Electron Shell**: `npm run dev:electron`
- **Build/Package**: `npm run build` (Builds renderer and packages via electron-builder)

---

## 🏗 System Architecture

Three layers share one precompiled SQLite database. ISO 3166-1 alpha-3 codes (`USA`, `UKR`) join ORBAT command nodes to national profiles.

| Layer | Scope | Standard | Store |
| :--- | :--- | :--- | :--- |
| **Geopolitical** | National metrics and capital positions | OpenFactBook JSON | SQLite, joined by ISO 3166-1 alpha-3 |
| **Operational** | Deployments and chain of command | ORBAT Mapper; MIL-STD-2525D SIDC | Relational tables, recursive tree export |
| **Technical** | Platform, sensor, and weapon specs | OpenMilDB JSON Schemas | OSINT JSON with provenance citations |

### Round-Trip Data Strategy (SSOT)
OpenMilDB maintains a **Single Source of Truth** through a round-trip architecture:
1. **Canonical Source**: Structured JSON files in `external/OpenMilData` (submodule).
2. **High-Perf Cache**: `openmil.db` (SQLite) provides instant spatial and hierarchical queries.
3. **Bi-directional Sync**: Edits in the GUI are flushed to SQLite and then serialized back to the source JSON files using deterministic formatting to ensure clean Git diffs.

---

## 🔒 Classification and Provenance

1. **Strict OSINT only.** All platform parameters must include an unclassified, publicly accessible URL in `provenance.sources`.
2. **No restricted data.** References to ITAR-controlled, classified, or restricted documents are strictly prohibited and will be rejected.
3. **Unclassified Baselines.** Published metrics use coarse scales (e.g., radar cross section 1–5) to avoid carrying restricted parameters.

---

## 📄 License

Distributed under the Upstream Compatibility License V1.0. See LICENSE for details.
