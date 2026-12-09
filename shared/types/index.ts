/**
 * Shared Type Definitions (DTOs) for OpenMilDB.
 * These types ensure consistency between the Main process (data provider) 
 * and the Renderer process (data consumer).
 */

/**
 * Basic Geographic Point
 */
export interface GeoPoint {
  lat: number;
  lon: number;
}

/**
 * Country record representing a capital city pin on the globe.
 */
export interface CountryCapital {
  isoCode: string;
  name: string;
  capital: string;
  lat: number;           // Country centroid latitude
  lon: number;           // Country centroid longitude
  capitalLat: number | null;   // Precise capital latitude
  capitalLon: number | null;   // Precise capital longitude
  displayLat: number;    // capitalLat ?? lat
  displayLon: number;    // capitalLon ?? lon
  flagPath: string;
}

/**
 * Detailed Factbook record for the UI panel.
 */
export interface FactbookProfile {
  isoCode: string;
  name: string;
  region: string;
  capital: string;
  lat: number;           // Country centroid latitude
  lon: number;           // Country centroid longitude
  capitalLat: number | null;   // Precise capital latitude
  capitalLon: number | null;   // Precise capital longitude
  displayLat: number;    // capitalLat ?? lat
  displayLon: number;    // capitalLon ?? lon
  militaryBranches?: string;
  militaryExpenditures?: string;
  personnelStrength?: string;
  profileMd?: string;
  jsonData: any; // Raw Factbook JSON payload
}

/**
 * Tactical Unit for ORBAT visualization.
 */
export interface OrbatUnit {
  id: string;
  parentId: string | null;
  name: string;
  sidc: string; // 20-digit MIL-STD-2525D
  echelon: string;
  affiliation: string;
  lat: number;
  lon: number;
  elevation: number;
}

/**
 * Hierarchical tree node for the ORBAT sidebar.
 */
export interface OrbatTreeNode extends OrbatUnit {
  children: OrbatTreeNode[];
}

/**
 * Hardware Catalog Item.
 */
export interface EquipmentItem {
  id: string;
  name: string;
  category: string;
  subcategory?: string;
  originCountryCode?: string;
  defaultSidc?: string;
  imagePath?: string;
  specs: any; // Parsed specs_json
}
