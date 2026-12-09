// src/config/mockUnits.ts
import { TacticalUnit } from '../hooks/useSymbolLayer';

export const INITIAL_TACTICAL_UNITS: TacticalUnit[] = [
  {
    id: 'unit-01',
    name: '1-12 IN',
    sidc: '10031000151211000000', // Friendly Infantry Battalion
    lat: 38.8977,
    lon: -77.0365,
    elevation: 0,
    higherFormation: '4 BCT',
    countryCode: 'USA'
  },
  {
    id: 'unit-02',
    name: '2-70 AR',
    sidc: '10031000151202000000', // Friendly Armor Battalion
    lat: 38.9072,
    lon: -77.0369,
    elevation: 0,
    higherFormation: '1 ABCT',
    countryCode: 'USA'
  },
  {
    id: 'unit-03',
    name: 'OPFOR OP-1',
    sidc: '10061000151211000000', // Hostile Infantry Unit
    lat: 38.915,
    lon: -77.012,
    elevation: 0,
    higherFormation: '80 MSR',
    countryCode: 'RUS'
  },
  {
    id: 'unit-04',
    name: 'UN MEDEVAC',
    sidc: '10041000151211000000', // Neutral Medical Unit
    lat: 38.885,
    lon: -77.05,
    elevation: 0,
    countryCode: 'UN'
  },
  {
    id: 'unit-05',
    name: 'DUSTOFF 21',
    sidc: '10030100151101000000', // Friendly Rotary Wing Helicopter
    lat: 38.892,
    lon: -77.025,
    elevation: 1200, // 1,200m MSL
    higherFormation: '10 CAB',
    countryCode: 'USA'
  },
];