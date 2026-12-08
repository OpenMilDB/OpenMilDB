# Force Structure Architecture: Blueprints to Instances

This document defines the relationship between physical hardware (Engineering) and unit organization (TO&E).

## 1. Terminology Mapping

| Concept | "Engineering" (Platform) | "Organization" (TO&E) |
| :--- | :--- | :--- |
| **Primary Entity** | `equipment` (A platform) | `toe_units` (A blueprint unit) |
| **Sub-Element** | `components` (Radar, Gun) | `toe_equipment` (Assigned hardware) |
| **Relationship** | `platform_components` | `mount_type` / `parent` |
| **Binding Type** | **Fixed/Internal**: Cannot operate without parent. | **Detachable/External**: Can be reassigned in field. |
| **Inventory** | Not tracked (Part of the ID). | Tracked (Quantity assigned to unit). |

## 2. Mounting Logic: Fixed vs. Detachable

### Engineering Level (Fixed)
Defined in the hardware catalog. These are "Factory" attachments.
- *Examples*: Arleigh Burke radar, M1A2 Main Gun, F-16 Engine.
- *Simulation*: These components share the platform's lifecycle, fuel, and destruction state.

### Organization Level (Detachable)
Defined in the TO&E blueprint. These are "Field" attachments.
- *Examples*: A truck towing a generator, a soldier carrying a specific radio, a pallet on a cargo plane.
- *Simulation*: These can be detached, abandoned, or transferred between units.

## 3. Data Flow (The Hydration Path)

1. **Tier 1 (Template)**: A generic "Infantry Platoon" template requires 4x HMMWVs.
2. **Tier 2 (National OOB)**: Poland's "1st Platoon" uses the "Infantry Platoon" template.
3. **Hydration**: The system maps the HMMWV requirement in the template to the specific `equipment_id` (e.g., `USA-V-HMMWV-M1151`) in our catalog.
4. **Tier 3 (Scenario State)**: The simulation engine instantiates 4 separate HMMWV entities at specific coordinates.

## 4. ODIN Export Mapping

When importing from ODIN (DATE World), the following mappings are applied:

| ODIN Field | OpenMil Table | Notes |
| :--- | :--- | :--- |
| `templates[]` | `toe_templates` | Prefixed with `ODIN-T-` |
| `templates[].units[]` | `toe_units` | Prefixed with `ODIN-T-[TID]-U-` |
| `templates[].equipment[]` | `toe_equipment` | Aggregated by `dis_name` to get quantity |
| `templates[].personnel[]` | `toe_personnel` | Aggregated by `billet.name` to get quantity |
| `units[]` (Top-level) | `oob_units` | Prefixed with `ODIN-O-`. Hierarchical. |
| `organization` | `national_oobs` | Linked to country via `country_code` |

### SIDC Handling
ODIN "Charlie" codes (e.g. `SFGPUCIZ---H--G`) are converted to standard 15-character MIL-STD-2525 strings by replacing wildcards (`*`) with dashes and ensuring country/identity modifiers from the `organization` object are injected into the 2nd and 13/14th characters respectively.
