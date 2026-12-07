-- OpenMilData/schema.sql

-- Enable Foreign Key constraints in SQLite
PRAGMA foreign_keys = ON;

-- 1. Country Profiles (Open Factbook Data + Centroid Coordinates + Markdown Profiles)
CREATE TABLE IF NOT EXISTS countries (
    iso_code TEXT PRIMARY KEY,                 -- ISO-3 Code e.g., 'USA', 'UKR', 'CHN'
    name TEXT NOT NULL,                        -- Official country name
    region TEXT,                               -- Region e.g., 'Europe', 'East Asia'
    capital TEXT,                              -- Capital city
    lat REAL,                                  -- Latitude centroid for flag pin
    lon REAL,                                  -- Longitude centroid for flag pin
    flag_path TEXT,                            -- Local path e.g. 'media/flags/usa.png'
    
    -- Extracted Military Metrics for fast querying/filtering
    military_branches TEXT,                    -- Service branches text
    military_expenditures TEXT,                -- Expenditure text
    personnel_strength TEXT,                   -- Personnel strength text
    
    -- Content Stores
    profile_md TEXT,                           -- Raw Markdown text profile (for UI popups)
    json_data TEXT NOT NULL,                   -- Complete un-truncated Factbook payload (for JSON querying)
    data_source TEXT,                          -- Source attribution
    data_license TEXT,                         -- License info
    classification TEXT DEFAULT 'UNCLASSIFIED',
    caveats TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for instant spatial radius lookups
CREATE INDEX IF NOT EXISTS idx_countries_coords ON countries(lat, lon);


-- 2. Hardware Catalog (Platforms)
CREATE TABLE IF NOT EXISTS equipment (
    id TEXT PRIMARY KEY,                       -- e.g., 'USA-V-M1A2-SEPv3'
    name TEXT NOT NULL,                        -- Common name
    category TEXT NOT NULL,                    -- 'LAND_VEHICLE', 'AIRCRAFT', 'NAVAL'
    subcategory TEXT,                          -- 'MBT', 'FIGHTER', 'DESTROYER'
    origin_country_code TEXT,                  -- FK to countries.iso_code
    default_sidc TEXT,                         -- Default MIL-STD-2525 SIDC
    image_path TEXT,                           -- Path to primary photo
    data_source TEXT,
    data_license TEXT,
    classification TEXT DEFAULT 'UNCLASSIFIED',
    caveats TEXT,
    specs_json TEXT NOT NULL,                  -- Range, speed, endurance, etc.
    FOREIGN KEY(origin_country_code) REFERENCES countries(iso_code) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_equipment_category ON equipment(category);

-- 3. Components (Sensors & Mounts)
CREATE TABLE IF NOT EXISTS components (
    id TEXT PRIMARY KEY,                       -- e.g., 'COMP-AN-SPY-6'
    name TEXT NOT NULL,
    type TEXT NOT NULL,                        -- 'RADAR', 'SONAR', 'VLS', 'GUN'
    data_source TEXT,
    data_license TEXT,
    classification TEXT DEFAULT 'UNCLASSIFIED',
    caveats TEXT,
    specs_json TEXT NOT NULL
);

-- 4. Platform-Component Mapping (What is installed on the platform)
CREATE TABLE IF NOT EXISTS platform_components (
    platform_id TEXT NOT NULL,
    component_id TEXT NOT NULL,
    quantity INTEGER DEFAULT 1,
    PRIMARY KEY (platform_id, component_id),
    FOREIGN KEY(platform_id) REFERENCES equipment(id) ON DELETE CASCADE,
    FOREIGN KEY(component_id) REFERENCES components(id) ON DELETE CASCADE
);

-- 5. Munitions (The Ammo/Weapons)
CREATE TABLE IF NOT EXISTS munitions (
    id TEXT PRIMARY KEY,                       -- e.g., 'MUN-AIM-120D'
    name TEXT NOT NULL,
    type TEXT NOT NULL,                        -- 'MISSILE', 'TORPEDO', 'BOMB', 'SHELL'
    origin_country_code TEXT,
    image_path TEXT,
    data_source TEXT,
    data_license TEXT,
    classification TEXT DEFAULT 'UNCLASSIFIED',
    caveats TEXT,
    specs_json TEXT NOT NULL,
    FOREIGN KEY(origin_country_code) REFERENCES countries(iso_code) ON DELETE SET NULL
);

-- 6. ORBAT Hierarchy Trees (Scenario & Unit Structures)
CREATE TABLE IF NOT EXISTS orbat_units (
    id TEXT PRIMARY KEY,                       -- e.g., 'unit-1-abct'
    orbat_id TEXT NOT NULL,                    -- e.g., 'baltic-defense-2026'
    parent_id TEXT,                            -- FK to parent unit
    name TEXT NOT NULL,                        -- Unit designation
    sidc TEXT NOT NULL,                        -- MIL-STD-2525 SIDC symbol code
    echelon TEXT,                              -- 'BRIGADE', 'BATTALION', 'COMPANY'
    affiliation TEXT,                          -- 'FRIENDLY', 'HOSTILE', 'NEUTRAL'
    lat REAL,                                  -- Current tactical latitude
    lon REAL,                                  -- Current tactical longitude
    elevation REAL DEFAULT 0,                  -- Altitude/Elevation MSL
    data_source TEXT,
    data_license TEXT,
    classification TEXT DEFAULT 'UNCLASSIFIED',
    caveats TEXT,
    FOREIGN KEY(parent_id) REFERENCES orbat_units(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_orbat_parent ON orbat_units(parent_id);
CREATE INDEX IF NOT EXISTS idx_orbat_id ON orbat_units(orbat_id);

-- 7. Unit Equipment Inventory (Join Table)
CREATE TABLE IF NOT EXISTS unit_equipment (
    unit_id TEXT NOT NULL,
    equipment_id TEXT NOT NULL,
    quantity INTEGER DEFAULT 1,
    PRIMARY KEY (unit_id, equipment_id),
    FOREIGN KEY(unit_id) REFERENCES orbat_units(id) ON DELETE CASCADE,
    FOREIGN KEY(equipment_id) REFERENCES equipment(id) ON DELETE CASCADE
);
