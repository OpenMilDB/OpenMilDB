# Data Pipeline Changelog

## [2026-12-08] - Round-Trip Data Integrity & Editor Support

### Added
- **Round-Trip Serialization**: Implemented `deterministicStringify` and `exportRecordToJson` in `builder/src/utils/serialization.ts`. This ensures that data exported from the database back to JSON maintains consistent key ordering and formatting, which is critical for clean Git diffs in the SSOT repository.
- **Malformed JSON Handling**: Added defensive parsing logic to the ORBAT parser. The build process now logs errors for corrupted JSON files and continues processing instead of crashing.
- **New Test Suites**:
    - `malformed.test.ts`: Verifies graceful handling of corrupted data.
    - `round-trip.test.ts` (expanded): Validates the full cycle of Import -> DB Edit -> Export -> Schema Verification.

### Changed
- **Hierarchy Validation**: Expanded ORBAT hierarchy tests to verify a 5-level deep operational structure (Corps -> Division -> Brigade -> Battalion -> Company), ensuring nested command structures are preserved during database operations.
- **Flatbuffer Generator Tests**: Updated generator tests to verify that the generated `.fbs` files correctly map types (e.g., JSON `number` to FBS `float`) and contain the expected table structures required by the simulation engine.
- **ORBAT Parser**: Updated `parseOrbats` in `builder/src/parsers/orbat.ts` with error handling for JSON parsing.

### Fixed
- Fixed an issue where the database build could fail due to a single invalid JSON file in the ORBAT directory.
- Resolved type mapping verification gaps in the Flatbuffer schema generator tests.
