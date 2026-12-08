# Data Definitions: Equipment & Organization

This document describes the JSON schemas and data structures used for military equipment and organizational hierarchies within the OpenMilData repository.

---

## 1. Equipment Definitions

Equipment data is stored in `data/equipment/` and encompasses platforms, components, and munitions.

### Platform
A **Platform** represents a major end-item or system (e.g., a tank, aircraft, or ship).

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | String | Unique identifier (e.g., `USA-V-M1A2-SEPv3`). |
| `name` | String | Common name of the platform. |
| `category` | Enum | Broad type: `LAND_VEHICLE`, `AIRCRAFT`, `NAVAL`, `SUBSURFACE`, `SPACE`. |
| `subcategory` | String | Optional sub-classification (e.g., `MBT`, `MULTIROLE`, `DESTROYER`). |
| `originCountryCode` | String | ISO 3166-1 alpha-3 code (e.g., `USA`, `RUS`). |
| `defaultSidc` | String | Default MIL-STD-2525 symbol identification code. |
| `specs` | Object | Technical specifications (weight, speed, signatures, etc.). |
| `components` | Array | List of `componentId` and `quantity` representing sub-systems. |

### Component
A **Component** is a sub-system mounted on or within a platform (e.g., an engine, radar, or turret).

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | String | Unique identifier (e.g., `COMP-AN-SPY-6`). |
| `name` | String | Name of the component. |
| `type` | String | Category of component (e.g., `SENSOR`, `WEAPON`, `ENGINE`). |
| `specs` | Object | Detailed specs (range, resolution, power, etc.). |

### Munition
A **Munition** represents a consumable item (e.g., a missile, torpedo, or shell).

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | String | Unique identifier. |
| `name` | String | Name of the munition. |
| `type` | String | Category (e.g., `GUIDED_MISSILE`, `BALLISTIC_MISSILE`). |
| `specs` | Object | Performance data (max range, warhead type, lethality). |

---

## 2. Organization Definitions

Organization data is stored in `data/organization/` and is split into **Templates** and **National OOBs**.

### Organization Templates (TOE)
Located in `data/organization/templates/`, these define generic unit structures (Table of Organization and Equipment).

#### Template Object
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | String | Unique identifier for the template. |
| `name` | String | Name of the organizational blueprint. |
| `domain` | Enum | Operating domain: `LAND`, `AIR`, `SEA`, `SPACE`. |
| `source` | String | Origin of the data (e.g., `ODIN`, `SYNTHETIC`). |
| `units` | Array | List of unit definitions within the template. |

#### Template Unit
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | String | Unique ID for the unit within the template. |
| `name` | String | Designation (e.g., `Mechanized Platoon`). |
| `echelon` | String | Level of command (e.g., `PLATOON`, `COMPANY`). |
| `sidc` | String | MIL-STD-2525 symbol code. |
| `parent_id` | String | ID of the parent unit in the hierarchy. |
| `equipment` | Array | Equipment assigned to this unit (`name`, `quantity`, `mount_type`). |
| `personnel` | Array | Personnel billets (`billet_name`, `quantity`). |

**Mount Types**:
- `E`: Equipment (Standard)
- `W`: Towed (Weapon/Trailer)
- `M`: Mounted (Integral)

---

## 3. Fictional & Training Entities

The system supports fictional nations (e.g., used in DATE World training scenarios) without conflicting with real-world ISO codes.

### Adding a Fictional Entity
To add a new fictional nation:
1. Open `data/fictional-entities.json`.
2. Add a new entry to the `fictional_entities` array:
   ```json
   {
     "iso_code": "KWL",
     "name": "Kiwiland",
     "region": "Oceania",
     "is_fictional": 1,
     "json_data": "{}",
     "data_source": "Synthetic"
   }
   ```
3. Run `npm run build:db` to re-import the data.

### Implementation Details
*   Fictional entities are stored in the same `countries` table as real nations but are flagged with `is_fictional = 1`.
*   The `organization` parser uses **Kiwiland (KWL)** as the default fallback country for units that do not have a valid real-world country code mapping.

Located in `data/organization/oobs/`, these represent specific real-world or scenario deployments.

#### OOB Object
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | String | Unique identifier for the OOB. |
| `name` | String | Descriptive name (e.g., `SDA Tranche 1 Transport Layer`). |
| `iso_code` | String | Country of ownership. |
| `units` | Array | Specific units belonging to this OOB. |

#### OOB Unit
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | String | Unique instance ID. |
| `template_unit_id` | String | Reference to a unit in a `template` file. |
| `parent_id` | String | Hierarchy link. |
| `name` | String | Instance name. |
| `sidc` | String | Override SIDC (if different from template). |
| `specs` | Object | Specific instance properties (e.g., orbital parameters). |
