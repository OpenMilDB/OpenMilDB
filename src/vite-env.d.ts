/// <reference types="vite/client" />

import { CountryCapital, FactbookProfile, OrbatUnit } from '../shared/types';

declare global {
  interface Window {
    electron: {
      getCapitals: () => Promise<CountryCapital[]>;
      getFactbook: (isoCode: string) => Promise<FactbookProfile | null>;
      getOrbatsByCountry: (isoCode: string) => Promise<any[]>;
      getOrbatTree: (orbatId: string) => Promise<OrbatUnit[]>;
    };
  }
}
