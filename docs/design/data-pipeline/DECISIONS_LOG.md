# Project Technical Decisions & Log

This file tracks the "what" and "why" of the database structure and pipeline decisions, serving as a quick-reference for the simulation and data teams.

## 1. Schema Design: Hybrid Relational/JSON
- **Decision**: Use a hybrid approach where fixed metadata (names, IDs, countries) is stored in relational columns, while dynamic specifications (speeds, sensor ranges, warhead types) are stored in a `specs_json` column.
- **Why**: Allows the simulation engine to evolve without requiring constant database migrations. High-fidelity simulation data can be added as nested blocks within the JSON as requirements become firm.

## 2. Security & IP Pedigree
- **Decision**: Added `data_source`, `data_license`, `classification`, and `caveats` columns to all primary entities.
- **Why**: 
    - **Auditability**: We must track the source of data (e.g., CIA World Factbook vs. Jane's) to manage IP risks.
    - **Classification Handling**: Preparation for future multi-level security requirements.
    - **Testing Safety**: We use `SIM-` prefixed classifications (e.g., `SIM-CONFIDENTIAL`) and `FICTIONAL-USE-ONLY` caveats for automated testing to ensure logic is verified without implying real-world data spills.

## 3. Hardware Catalog & Relational Mapping
- **Decision**: Created distinct tables for `equipment` (platforms), `components` (sensors/mounts), and `munitions` (consumables), with a `platform_components` join table.
- **Why**: 
    - Enables complex queries like "Which ships carry the AN/SPY-6 radar?".
    - Reflects real-world modularity (e.g., the same VLS component or radar can be mounted on different ship classes).

## 4. Portability & Distribution
- **Decision**: The output is a single-file SQLite database (`dist/openmil.db`).
- **Why**: 
    - Zero-dependency deployment. 
    - Can be used in web browsers (via WASM), Python simulations, or mobile apps.
    - Binary format is faster and smaller than raw JSON for large datasets.

## 5. Media Handling
- **Decision**: Store relative paths (e.g., `media/flags/usa.png`) in the database rather than binary BLOBs.
- **Why**: 
    - Keeps the database lightweight.
    - Allows standard web/app asset loading pipelines to handle image caching and optimization.

## 7. Single Source of Truth (SSoT) via Generators
- **Decision**: Use JSON Schemas in `data/schemas/` as the master definition for complex `specs_json` fields.
- **Why**: 
    - **Cross-Language Sync**: Automatically generates Flatbuffer (`.fbs`) files for the Java simulation (`d-mdow`) while providing validation for the TypeScript pipeline.
    - **Reduced Human Error**: Ensures that "max_range" means the same thing and has the same data type in the database, the viewer, and the simulation engine.

## 8. Build-Time Data Validation
- **Decision**: Integrated `ajv` (JSON Schema Validator) into the build process.
- **Why**: Prevents "garbage in, garbage out" by failing the build if the source JSON files in `data/equipment/` don't conform to the required specifications.

## 9. Force Structure Architecture (TO&E vs. Engineering)
- **Decision**: Separated "Fixed" hardware (Engineering/Platform) from "Detachable" hardware (Organization/TO&E).
- **Why**: Allows the simulation to distinguish between factory-installed components (Radars) and field-assigned assets (Towed trailers).
- **Documentation**: Detailed mapping found in `docs/design/force-structure-architecture.md`.

## 10. Automated ODIN Data Ingestion (Tier 1 & Tier 2)
- **Decision**: Implemented a parser for TRADOC ODIN DATE World JSON exports that populates both Tier 1 (Templates) and Tier 2 (National OOBs) simultaneously.
- **Why**: 
    - **Speed**: Bulk ingestion of thousands of units and equipment assignments from a single source.
    - **Accuracy**: Preserves ODIN's internal hierarchy and "Charlie" code symbology.
    - **Relational Integrity**: Uses a topological sort during import to ensure parents exist in SQLite before children are attached.

---

# Future Roadmap & Deferred Work

### ODIN Equipment Hydration (ETA: Immediate)
- **Problem**: ODIN equipment is currently imported as raw strings (e.g., "M1A2 SEPv3").
- **Task**: Implement a fuzzy-matcher and lookup table in `builder/src/parsers/organization.ts` to link `toe_equipment.equipment_name` to our high-fidelity `equipment.id`.

## 11. Support for Training & Fictional Entities
- **Decision**: Added `data/factbook-training` to the Factbook importer and a global `is_fictional` flag to the `countries` table.
- **Why**: 
    - **Simulation Readiness**: Supports non-real-world training scenarios (e.g., Kiwiland, Emutopia) without polluting the "Real World" Factbook files.
    - **Uniform Metadata**: These entities get the same relational metadata (capital, coordinates, military branches) as real countries, ensuring the UI and simulation work identically for both.
    - **Automatic Marking**: Any JSON found in `factbook-training` is automatically flagged as `is_fictional = 1`.

## 12. End-to-End Integration Testing & Data Integrity
- **Decision**: Implemented a full "Round Trip" integration test in `builder/src/parsers/__tests__/integration.test.ts`.
- **Why**: 
    - **Cohesion**: Verifies that parsers for Countries, Equipment, Organizations, and ORBATs work together without foreign key violations.
    - **Query Reliability**: Tests complex SQL queries (e.g., JOINing platforms with components and filtering by JSON specs) against the real schema to catch breaking changes in the SQL or JSON structure.
    - **Fictional Data Safety**: Ensures that fictional entities and classifications (like `SIM-CONFIDENTIAL`) are handled correctly and isolated from real-world data where necessary.
    - **Parser Order**: Validates the correct execution sequence (Countries -> Equipment -> Organizations) required by relational constraints.

### Flatbuffer Enhancements (ETA: 1+ Month)
- **Nested FBS Generation**: Currently, the FBS generator flattens complex objects or treats them as strings. When sim requirements solidify, the generator should be updated to handle nested tables and enums.
- **Automated Export**: Implementation of the "push" logic from `builder-config.json` to move generated `.fbs` files into sibling repositories.
- **Flatc Integration**: Add a command to the pipeline to run the `flatc` compiler directly (generating Java/TS classes) after producing the `.fbs` files.

## 13. Round-Trip Data Integrity & Editor Support
- **Decision**: Implemented `deterministicStringify` and `exportRecordToJson` in `builder/src/utils/serialization.ts`.
- **Why**: 
    - **Single Source of Truth**: Ensures that data can be viewed and edited in the high-performance GUI while maintaining a transparent, version-controlled SSOT.
    - **Clean Git Diffs**: Prevents noisy commits by ensuring consistent key ordering and formatting during export.
    - **Malformed Resilience**: Hardened parsers to log errors for corrupted JSON files and continue processing, preventing build failures during data entry.
    - **Tree Integrity**: Expanded hierarchy validation to support 5+ level deep command structures required for operational editor use.
