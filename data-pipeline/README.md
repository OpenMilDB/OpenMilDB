# OpenMil Data Pipeline

A tactical data engineering pipeline and SQLite compiler. This system aggregates OSINT data (World Factbook, high-fidelity equipment catalogs, and ORBATS) into a unified, relational SQLite database for the OpenMilDB application and simulation engines.

## 🗄 Data Sources (SSOT)

The pipeline treats the following as the Single Source of Truth:

- **OpenMilData (Submodule)**: Located in `external/OpenMilData/`.
  - `data/factbook/`: Geopolitical country metrics.
  - `data/equipment/`: Relational hardware catalog (platforms, sensors, munitions).
  - `data/orbats/`: Scenario deployments and command hierarchies.
  - `data/organization/`: Tables of Organization and Equipment (TOE) templates.
  - `sources/`: Raw reference materials (PDFs).

## 🛠 Commands

### Build & Process
```bash
# Build the SQLite database (dist/openmil.db)
npm run build:db

# Run schema validation against source JSON
npm run validate
```

### Development & Testing
```bash
# Run Vitest integration tests (Parsers, Hierarchy, Round-Trip)
npm test

# Generate Flatbuffer schemas for simulation engine
# (Currently part of build:db)
```

## 🏗 Pipeline Architecture

### 1. Ingestion & Parsing
The pipeline uses specialized TypeScript parsers (`builder/src/parsers/`) to ingest heterogeneous JSON data. It enforces relational integrity (Foreign Keys) across countries, equipment, and units during the load process.

### 2. Validation
All incoming data is validated against the JSON schemas in `external/OpenMilData/schemas/` using `ajv`. This ensures strict adherence to the technical specification before data reaches the database.

### 3. Round-Trip Serialization
To support editing, the pipeline includes deterministic serialization logic (`builder/src/utils/serialization.ts`). This ensures that database records exported back to the SSOT JSON files maintain consistent formatting and key ordering for clean Git diffs.

### 4. Flatbuffer Generation
The pipeline automatically generates `.fbs` schema files from the JSON definitions, providing a binary contract for external simulation engines (like `d-mdow`).

## 📁 Project Structure

- `builder/`: Core TypeScript source for the pipeline.
  - `src/parsers/`: Logic for Factbook, Equipment, Organizations, and ORBATS.
  - `src/generators/`: Flatbuffer and schema generation.
  - `src/utils/`: Deterministic serialization, coordinate logic, and ISO resolution.
- `scripts/`: Python utility scripts (e.g., ODIN data fetchers).
- `dist/`: Output directory for `openmil.db` and generated schemas.

## 🔧 Troubleshooting

- **Native Modules**: `better-sqlite3` requires local build tools (`xcode-select --install` on macOS).
- **Submodule Data**: If parsers skip files, ensure submodules are initialized: `git submodule update --init --recursive`.
