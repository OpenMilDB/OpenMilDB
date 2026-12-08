# OpenMil Database Schema Documentation

This document describes the structure and intent of the `openmil.db` SQLite database. The schema is designed to balance relational integrity with the flexibility required for high-fidelity military simulation.

## 1. Core Design Philosophy

The database uses a **Hybrid Relational/JSON** approach:
*   **Relational Columns**: Used for identity, hierarchy, and stable metadata (IDs, Names, Country Codes). This allows for high-performance joins and referential integrity.
*   **JSON Columns (`specs_json`)**: Used for dynamic, domain-specific technical specifications (e.g., radar frequencies, missile seeker types). This prevents the schema from becoming overly complex and allows the simulation engine to evolve without frequent database migrations.

---

## 2. Table Definitions

### 2.1 Geographic & Political Data
*   **`countries`**: The primary registry of real and fictional nations.
    *   `iso_code`: 3-letter ISO code (e.g., `USA`, `UKR`).
    *   `is_fictional`: Flag (0 or 1) to distinguish training entities (like Kiwiland) from real nations.
    *   `profile_md`: Rich-text Markdown summary for UI display.
    *   `json_data`: The full source data (Factbook) for deep inspection.

### 2.2 Hardware Catalog (The "Engineering" Tier)
This tier defines the static physical properties of hardware.
*   **`equipment`**: Platforms (Aircraft, Ships, Tanks).
    *   `category`: Broad classification (`AIRCRAFT`, `LAND_VEHICLE`, `NAVAL`).
    *   `subcategory`: Specific role (`MBT`, `DESTROYER`).
    *   `specs_json`: High-fidelity engineering data (Max Speed, Range, Signatures).
*   **`components`**: Sub-systems that can be mounted on platforms.
    *   `type`: `RADAR`, `SONAR`, `GUN`, `ENGINE`.
*   **`platform_components`**: Join table defining the default loadout of a platform.
*   **`munitions`**: Consumable weapons (Missiles, Torpedoes, Shells).

### 2.3 Force Structure (The "Organization" Tier)
This tier follows a two-tier model for managing military organizations.

#### Tier 1: Blueprints (TO&E)
*   **`toe_templates`**: Abstract definitions of unit types (e.g., "US Army ABCT 2024").
*   **`toe_units`**: The hierarchical structure of a template.
*   **`toe_equipment`**: The list of hardware required by a blueprint unit.
*   **`toe_personnel`**: Personnel/billet requirements for a blueprint unit.

#### Tier 2: Realized Organizations (OOB)
*   **`national_oobs`**: A country's actual force structure (e.g., "Polish 18th Mechanized Division").
*   **`oob_units`**: The actual units in the field. These can link to a `toe_unit` to inherit blueprint properties.

### 2.4 Tactical Scenarios (The "ORBAT" Tier)
*   **`orbat_units`**: Disposable unit instances used for specific simulation scenarios.
*   **`unit_equipment`**: Specific inventory assigned to a scenario unit.

---

## 3. Metadata & Pedigree
Every primary table includes:
*   **`data_source`**: Attribution for the information (e.g., "TRADOC ODIN", "CIA Factbook").
*   **`data_license`**: IP restrictions (e.g., "CC0", "Public Domain").
*   **`classification`**: Classification level (defaults to `UNCLASSIFIED`).
*   **`caveats`**: Usage restrictions (e.g., `FICTIONAL-USE-ONLY` for test data).

---

## 4. Common Queries

### Get all radars on a specific ship class
```sql
SELECT c.name, c.specs_json
FROM components c
JOIN platform_components pc ON c.id = pc.component_id
JOIN equipment e ON e.id = pc.platform_id
WHERE e.name = 'Arleigh Burke-class Flight III';
```

### Find long-range missiles (>100km)
```sql
SELECT name, json_extract(specs_json, '$.kinematics.range_km') as range
FROM munitions
WHERE json_extract(specs_json, '$.kinematics.range_km') > 100;
```

### List a country's fictional units
```sql
SELECT u.name, u.echelon
FROM oob_units u
JOIN national_oobs o ON u.oob_id = o.id
JOIN countries c ON o.iso_code = c.iso_code
WHERE c.is_fictional = 1;
```
