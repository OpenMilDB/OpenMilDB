# OpenMilDB Testing Strategy

OpenMilDB employs a multi-layered testing strategy to ensure data integrity, reliable IPC communication, and stable desktop application behavior.

## 1. Test Layers

### 1.1 Shared Utilities (`/shared`)
**Purpose:** Validates "pure" domain logic used by both the Electron Main process and the React Renderer.
- **Scope:** ISO-3 resolution, coordinate parsing, MIL-STD-2525D SIDC validation, and DIS enumeration.
- **Runner:** Vitest
- **Command:** `npm run test:shared`

### 1.2 Electron Main Process (`/electron`)
**Purpose:** Validates the application shell, database management, and IPC handler registration.
- **Scope:** SQLite initialization (`electron/db.ts`), IPC channel mapping, and application lifecycle hooks.
- **Runner:** Vitest (with Electron mocks)
- **Command:** `npm run test:electron`

### 1.3 Data Pipeline (`/data-pipeline`)
**Purpose:** Validates the ingestion and compilation of raw JSON data into the pre-compiled SQLite database.
- **Scope:** Factbook parsers, ORBAT Mapper schema validation, and SQL migration generation.
- **Runner:** Vitest
- **Command:** `cd data-pipeline && npm run test`

## 2. Mocking Strategy

### Electron Modules
The Electron Main process tests use `vi.mock('electron', ...)` to simulate the Electron environment. This allows testing of logic that interacts with `app`, `BrowserWindow`, and `ipcMain` without spawning actual desktop windows.

### Database
Database tests use SQLite's `:memory:` mode. This ensures:
1. Tests are fast.
2. Tests are isolated and do not leave artifacts on the filesystem.
3. The actual application database remains untouched during development.

## 3. Automation

A top-level test script is provided to run all application-level tests:

```bash
npm run test
```

This command executes `test:shared` followed by `test:electron`. Note that the `data-pipeline` tests are currently managed separately within their own sub-package to isolate heavy data engineering dependencies.

## 4. Key Testing Files

- `shared/__tests__/utils.test.ts`: Pure domain logic tests.
- `electron/vitest.config.ts`: Configuration for Electron testing environment.
- `electron/__tests__/main.test.ts`: Application shell and mocking verification.
- `electron/__tests__/db.test.ts`: Database lifecycle and connection tests.
