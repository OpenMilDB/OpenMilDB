import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../shared/constants/ipc.ts';
import { getDb } from './db.ts';
import type { 
  CountryCapital, 
  FactbookProfile, 
  OrbatUnit 
} from '../shared/types/index.ts';

/**
 * Registers all database-related IPC handlers for the main process.
 * These handlers correspond to the IPC contracts defined in AGENTS.md and architecture.md.
 */
export function registerIpcHandlers() {
  // 1. db:getCapitals - Returns capital positions and flag icon references for Cesium
  ipcMain.handle(IPC_CHANNELS.GET_CAPITALS, async (): Promise<CountryCapital[]> => {
    const db = getDb();
    if (!db) return [];
    
    try {
      return db.prepare(`
        SELECT 
          iso_code as isoCode, 
          name, 
          capital, 
          lat, 
          lon, 
          capital_lat as capitalLat,
          capital_lon as capitalLon,
          COALESCE(capital_lat, lat) as displayLat,
          COALESCE(capital_lon, lon) as displayLon,
          flag_path as flagPath 
        FROM countries 
        WHERE lat IS NOT NULL AND lon IS NOT NULL
      `).all() as CountryCapital[];
    } catch (err) {
      console.error(`Error in ${IPC_CHANNELS.GET_CAPITALS}:`, err);
      return [];
    }
  });

  // 2. db:getFactbook - Returns OpenFactBook record for the country detail panel
  ipcMain.handle(IPC_CHANNELS.GET_FACTBOOK, async (_event, isoCode: string): Promise<FactbookProfile | null> => {
    const db = getDb();
    if (!db) return null;
    
    try {
      const row = db.prepare(`
        SELECT 
          iso_code as isoCode, 
          name, 
          region, 
          capital, 
          lat,
          lon,
          capital_lat as capitalLat,
          capital_lon as capitalLon,
          COALESCE(capital_lat, lat) as displayLat,
          COALESCE(capital_lon, lon) as displayLon,
          military_branches as militaryBranches, 
          military_expenditures as militaryExpenditures, 
          personnel_strength as personnelStrength, 
          profile_md as profileMd, 
          json_data as jsonData 
        FROM countries 
        WHERE iso_code = ?
      `).get(isoCode) as any;

      if (!row) return null;

      return {
        ...row,
        jsonData: JSON.parse(row.jsonData)
      };
    } catch (err) {
      console.error(`Error in ${IPC_CHANNELS.GET_FACTBOOK}:`, err);
      return null;
    }
  });

  // 3. db:getOrbatsByCountry - Returns ORBAT scenarios (or National OOBs) for an ISO code
  ipcMain.handle(IPC_CHANNELS.GET_ORBATS_BY_COUNTRY, async (_event, isoCode: string) => {
    const db = getDb();
    if (!db) return [];
    
    try {
      // Currently mapping national_oobs as the primary available "scenarios" for a country
      return db.prepare(`
        SELECT 
          id, 
          name, 
          classification, 
          effective_date as effectiveDate 
        FROM national_oobs 
        WHERE iso_code = ?
      `).all(isoCode);
    } catch (err) {
      console.error(`Error in ${IPC_CHANNELS.GET_ORBATS_BY_COUNTRY}:`, err);
      return [];
    }
  });

  // 4. db:getOrbatTree - Returns the hierarchical unit structure for a scenario or OOB
  ipcMain.handle(IPC_CHANNELS.GET_ORBAT_TREE, async (_event, orbatId: string): Promise<OrbatUnit[]> => {
    const db = getDb();
    if (!db) return [];
    
    try {
      // First attempt to find in orbat_units (scenarios)
      const scenarioUnits = db.prepare(`
        SELECT 
          id, 
          parent_id as parentId, 
          name, 
          sidc, 
          echelon, 
          affiliation, 
          lat, 
          lon, 
          elevation 
        FROM orbat_units 
        WHERE orbat_id = ?
      `).all(orbatId) as OrbatUnit[];

      if (scenarioUnits.length > 0) return scenarioUnits;

      // Fallback to oob_units (National OOBs) if no scenario found
      // Note: oob_units doesn't have affiliation or direct lat/lon columns in the current schema
      return db.prepare(`
        SELECT 
          id, 
          parent_id as parentId, 
          name, 
          sidc, 
          echelon, 
          'FRIENDLY' as affiliation,
          0 as lat,
          0 as lon,
          0 as elevation
        FROM oob_units 
        WHERE oob_id = ?
      `).all(orbatId) as any[];
    } catch (err) {
      console.error(`Error in ${IPC_CHANNELS.GET_ORBAT_TREE}:`, err);
      return [];
    }
  });

  // 5. db:getAllCountriesWithOrbats - Returns all countries, national OOBs, and units for the unified tree
  ipcMain.handle(IPC_CHANNELS.GET_ALL_COUNTRIES_WITH_ORBATS, async () => {
    const db = getDb();
    if (!db) return { countries: [], oobs: [], units: [], scenarioUnits: [] };
    
    try {
      const countries = db.prepare(`
        SELECT iso_code as isoCode, name, flag_path as flagPath
        FROM countries
        ORDER BY name
      `).all();

      const oobs = db.prepare(`
        SELECT id, name, iso_code as isoCode, classification, effective_date as effectiveDate
        FROM national_oobs
      `).all();

      const units = db.prepare(`
        SELECT 
          u.id, 
          u.oob_id as orbatId, 
          u.parent_id as parentId, 
          u.name, 
          u.sidc, 
          u.echelon,
          o.iso_code as countryCode
        FROM oob_units u
        JOIN national_oobs o ON u.oob_id = o.id
      `).all();

      const scenarioUnits = db.prepare(`
        SELECT 
          u.id, 
          u.orbat_id as orbatId, 
          u.parent_id as parentId, 
          u.name, 
          u.sidc, 
          u.echelon, 
          u.affiliation, 
          u.lat, 
          u.lon, 
          u.elevation,
          o.iso_code as countryCode
        FROM orbat_units u
        LEFT JOIN national_oobs o ON u.orbat_id = o.id
      `).all();

      return { countries, oobs, units, scenarioUnits };
    } catch (err) {
      console.error(`Error in ${IPC_CHANNELS.GET_ALL_COUNTRIES_WITH_ORBATS}:`, err);
      return { countries: [], oobs: [], units: [], scenarioUnits: [] };
    }
  });
}
