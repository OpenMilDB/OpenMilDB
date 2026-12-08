# OpenMil Data Pipeline

A tactical data pipeline and SQLite compiler for the OpenMil project. This repository aggregates data from various open sources (World Factbook, equipment catalogs, and ORBATS) into a unified SQLite database.

## Data Sources

The project aggregates data from several open sources:

- **World Factbook**: The country profile data is located in `external/factbook.json`. This is a fork of the [factbook/factbook.json](https://github.com/factbook/factbook.json) repository, which provides the CIA World Factbook in structured JSON format. 
  - **License**: [CC0 1.0 Universal (Public Domain)](https://creativecommons.org/publicdomain/zero/1.0/) - No Rights Reserved.
- **Equipment Catalogs**: Located in `data/equipment/`.
- **ORBATS**: Located in `data/orbats/`.

## Prerequisites

- **Node.js**: Version 20.x or higher recommended.
- **npm**: Version 10.x or higher.
- **Git**: For cloning and managing submodules.

## Setup Instructions

### 1. Clone the Repository
```bash
git clone <repository-url>
cd open-mil-data
```

### 2. Initialize Submodules
The data sources are maintained as Git submodules. You must initialize them to populate the `external/` directory:
```bash
git submodule update --init --recursive
```

### 3. Install Dependencies
```bash
npm install
```

## Running the Project

### Build the Database
To process the raw JSON/Markdown data and generate the `openmil.db` SQLite database:
```bash
npm run build:db
```

### Run Tests
The project uses `vitest` for integration testing of the parsers and utilities:
```bash
npm test
```

### Validate Schemas
To ensure all source data matches the expected formats:
```bash
npm run validate
```

## Project Structure

- `builder/`: The core TypeScript build pipeline.
  - `src/parsers/`: Individual logic for Factbook, Equipment, etc.
  - `src/utils/`: Geographic and ISO mapping utilities.
- `data/`: Local data overrides (Equipment and ORBATS).
- `external/`: Raw data sources (Factbook JSON, Country Profiles).
- `schemas/`: JSON Schema definitions for data validation.

## Troubleshooting

- **Native Modules**: If `better-sqlite3` fails to install, ensure you have build tools installed (`xcode-select --install` on macOS or `build-essential` on Linux).
- **Missing Data**: If the build skips Factbook import, double-check that `external/factbook.json` is not empty (see Submodules section).
