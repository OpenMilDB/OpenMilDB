import { 
  CountryCapital, 
  FactbookProfile, 
  OrbatUnit 
} from '@shared/types';

/**
 * Service to interact with the Electron Main process database via IPC.
 * Provides typed wrappers around the window.electron IPC bridge.
 */
export const dbService = {
  /**
   * Fetches all country capitals with their geographic coordinates and flag paths.
   */
  getCapitals: async (): Promise<CountryCapital[]> => {
    return window.electron.getCapitals();
  },

  /**
   * Fetches the full Factbook profile for a given country.
   * @param isoCode ISO 3166-1 alpha-3 code (e.g., 'USA', 'UKR')
   */
  getFactbook: async (isoCode: string): Promise<FactbookProfile | null> => {
    return window.electron.getFactbook(isoCode);
  },

  /**
   * Fetches a list of available ORBAT scenarios or National OOBs for a country.
   * @param isoCode ISO 3166-1 alpha-3 code
   */
  getOrbatsByCountry: async (isoCode: string): Promise<any[]> => {
    return window.electron.getOrbatsByCountry(isoCode);
  },

  /**
   * Fetches the full hierarchical tree for a specific ORBAT scenario or OOB.
   * @param orbatId The unique identifier for the ORBAT or OOB
   */
  getOrbatTree: async (orbatId: string): Promise<OrbatUnit[]> => {
    return window.electron.getOrbatTree(orbatId);
  },

  /**
   * Fetches all countries with their national OOBs and units for the unified tree panel.
   */
  getAllCountriesWithOrbats: async () => {
    return window.electron.getAllCountriesWithOrbats();
  }
};
