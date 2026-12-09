/**
 * Electron IPC Channel names for communication between Main and Renderer processes.
 * Adheres to the Component Interface Matrix in docs/architecture.md.
 */
export const IPC_CHANNELS = {
  /** Reads capital positions and flag icon references to plot on CesiumJS */
  GET_CAPITALS: 'db:getCapitals',
  
  /** Fetches OpenFactBook details for a specific ISO-3 country code */
  GET_FACTBOOK: 'db:getFactbook',
  
  /** Fetches available ORBAT scenario listings for an ISO-3 country code */
  GET_ORBATS_BY_COUNTRY: 'db:getOrbatsByCountry',
  
  /** Populates the sidebar ORBAT tree and renders unit SIDC icons on the globe */
  GET_ORBAT_TREE: 'db:getOrbatTree',

  /** Fetches all countries with their national OOBs and units for the unified tree panel */
  GET_ALL_COUNTRIES_WITH_ORBATS: 'db:getAllCountriesWithOrbats',
} as const;

export type IpcChannel = typeof IPC_CHANNELS[keyof typeof IPC_CHANNELS];
