import { IPC_CHANNELS } from '@shared/constants/ipc';
import { 
  CountryCapital, 
  FactbookProfile, 
  OrbatUnit 
} from '@shared/types';

/**
 * Service to interact with the Electron Main process database via IPC.
 * Provides typed wrappers around the window.electron.ipcRenderer.invoke calls.
 */
export const dbService = {
  /**
   * Fetches all country capitals with their geographic coordinates and flag paths.
   */
  getCapitals: async (): Promise<CountryCapital[]> => {
    return window.electron.ipcRenderer.invoke(IPC_CHANNELS.GET_CAPITALS);
  },

  /**
   * Fetches the full Factbook profile for a given country.
   * @param isoCode ISO 3166-1 alpha-3 code (e.g., 'USA', 'UKR')
   */
  getFactbook: async (isoCode: string): Promise<FactbookProfile | null> => {
    return window.electron.ipcRenderer.invoke(IPC_CHANNELS.GET_FACTBOOK, isoCode);
  },

  /**
   * Fetches a list of available ORBAT scenarios or National OOBs for a country.
   * @param isoCode ISO 3166-1 alpha-3 code
   */
  getOrbatsByCountry: async (isoCode: string): Promise<any[]> => {
    return window.electron.ipcRenderer.invoke(IPC_CHANNELS.GET_ORBATS_BY_COUNTRY, isoCode);
  },

  /**
   * Fetches the full hierarchical tree for a specific ORBAT scenario or OOB.
   * @param orbatId The unique identifier for the ORBAT or OOB
   */
  getOrbatTree: async (orbatId: string): Promise<OrbatUnit[]> => {
    return window.electron.ipcRenderer.invoke(IPC_CHANNELS.GET_ORBAT_TREE, orbatId);
  }
};

// Global type augmentation for the Electron bridge
declare global {
  interface Window {
    electron: {
      ipcRenderer: {
        invoke: (channel: string, ...args: any[]) => Promise<any>;
        on: (channel: string, listener: (event: any, ...args: any[]) => void) => void;
        send: (channel: string, ...args: any[]) => void;
        removeListener: (channel: string, listener: (event: any, ...args: any[]) => void) => void;
      };
    };
  }
}
