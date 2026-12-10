import { describe, it, expect } from 'vitest';
import { resolveIso3 } from '../iso';
import { parseFactbookCoordinates } from '../coordinates';
import { parseDisString, disCountryToIso3 } from '../dis/dis';
import { isValidSIDC, getAffiliationFromSIDC, setAffiliationInSIDC } from '../utils/sidc';

describe('Shared Utilities', () => {
  describe('iso.ts', () => {
    it('should resolve FIPS to ISO3', () => {
      expect(resolveIso3('us')).toBe('USA');
      expect(resolveIso3('uk')).toBe('GBR');
      expect(resolveIso3('af')).toBe('AFG');
    });

    it('should fall back to normalization', () => {
      expect(resolveIso3('zz')).toBe('ZZ_');
      expect(resolveIso3('longcode')).toBe('LON');
    });
  });

  describe('coordinates.ts', () => {
    it('should parse Factbook coordinate strings', () => {
      const coord = '38 00 N, 97 00 W';
      const parsed = parseFactbookCoordinates(coord);
      expect(parsed).toEqual({ lat: 38, lon: -97 });
    });

    it('should return null for invalid strings', () => {
      expect(parseFactbookCoordinates('invalid')).toBeNull();
      expect(parseFactbookCoordinates('')).toBeNull();
    });
  });

  describe('dis.ts', () => {
    it('should parse DIS strings', () => {
      const dis = '1.1.225.1.1.1.0';
      const parsed = parseDisString(dis);
      expect(parsed).toEqual({
        kind: 1,
        domain: 1,
        country: 225,
        category: 1,
        subcategory: 1,
        specific: 1,
        extra: 0
      });
    });

    it('should resolve DIS country codes to ISO3', () => {
      expect(disCountryToIso3(225)).toBe('USA');
      expect(disCountryToIso3(211)).toBe('UKR');
    });
  });

  describe('sidc.ts', () => {
    it('should validate 20-digit SIDC and legacy SIDC', () => {
      expect(isValidSIDC('10031000001211000000')).toBe(true);
      expect(isValidSIDC('SFGPUCI---*****')).toBe(true); // Legacy 2525C
      expect(isValidSIDC('123')).toBe(false);
    });

    it('should extract affiliation correctly', () => {
      // 2525D
      expect(getAffiliationFromSIDC('10031000001211000000')).toBe('FRIENDLY'); // 4th digit is 3
      expect(getAffiliationFromSIDC('10061000001211000000')).toBe('HOSTILE');  // 4th digit is 6
      expect(getAffiliationFromSIDC('10041000001211000000')).toBe('NEUTRAL');  // 4th digit is 4
      
      // 2525C
      expect(getAffiliationFromSIDC('SFGPUCI---*****')).toBe('FRIENDLY'); // 2nd char is F
      expect(getAffiliationFromSIDC('SHGPUCI---*****')).toBe('HOSTILE');  // 2nd char is H
      expect(getAffiliationFromSIDC('SNGPUCI---*****')).toBe('NEUTRAL');  // 2nd char is N
      
      expect(getAffiliationFromSIDC('invalid')).toBe('UNKNOWN');
    });

    it('should update affiliation in SIDC correctly', () => {
      expect(getAffiliationFromSIDC(setAffiliationInSIDC('10031000001211000000', 'HOSTILE'))).toBe('HOSTILE');
      expect(getAffiliationFromSIDC(setAffiliationInSIDC('SFGPUCI---*****', 'NEUTRAL'))).toBe('NEUTRAL');
      expect(getAffiliationFromSIDC(setAffiliationInSIDC('SNS---------P', 'FRIENDLY'))).toBe('FRIENDLY');
    });
  });
});
