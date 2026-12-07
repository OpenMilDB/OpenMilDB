// builder/src/utils/dis.ts

import { DIS_COUNTRY_MAP } from './dis-countries';

/**
 * DIS Enumeration Parsing Utility
 * Standard: IEEE 1278.1
 */

export interface DisEntity {
  kind: number;
  domain: number;
  country: number;
  category: number;
  subcategory: number;
  specific: number;
  extra: number;
}

export function parseDisString(dis: string): DisEntity | null {
  const parts = dis.split('.').map(Number);
  if (parts.length < 7) return null;
  return {
    kind: parts[0],
    domain: parts[1],
    country: parts[2],
    category: parts[3],
    subcategory: parts[4],
    specific: parts[5],
    extra: parts[6]
  };
}

export function getDisCategoryName(kind: number, domain: number): string {
  // Mapping based on DIS Enums
  if (kind === 1) { // Platform
    switch (domain) {
      case 1: return 'LAND_VEHICLE';
      case 2: return 'AIRCRAFT';
      case 3: return 'NAVAL'; // Surface
      case 4: return 'NAVAL'; // Subsurface
      case 5: return 'SPACE';
      default: return 'EQUIPMENT';
    }
  }
  if (kind === 2) return 'MUNITION';
  if (kind === 3) return 'PERSONNEL';
  return 'EQUIPMENT';
}

export function disCountryToIso3(code: number): string | null {
  return DIS_COUNTRY_MAP[code] || null;
}
