/**
 * MIL-STD-2525D SIDC Utility functions.
 * SIDC: Symbol Identification Code
 */

/**
 * Validates if a string is a valid 20-digit MIL-STD-2525D SIDC or 15-character legacy SIDC.
 */
export function isValidSIDC(sidc: string): boolean {
  // MIL-STD-2525D uses 20-digit numeric codes.
  // Legacy codes are 15 characters (2525C).
  const modernRegex = /^\d{20}$/;
  const legacyRegex = /^[A-Z0-9\-\*]{15}$/;
  return modernRegex.test(sidc) || legacyRegex.test(sidc);
}

/**
 * Extracts the Standard Identity (Affiliation) from a SIDC.
 * Handles both 20-digit (2525D) and 15-character (legacy) codes.
 */
export function getAffiliationFromSIDC(sidc: string): 'FRIENDLY' | 'HOSTILE' | 'NEUTRAL' | 'UNKNOWN' {
  // 20-digit MIL-STD-2525D
  if (/^\d{20}$/.test(sidc)) {
    const identityDigit = sidc.charAt(3);
    switch (identityDigit) {
      case '1': // Pending
      case '0': // Unknown
        return 'UNKNOWN';
      case '2': // Assumed Friend
      case '3': // Friend
        return 'FRIENDLY';
      case '4': // Neutral
        return 'NEUTRAL';
      case '5': // Suspect/Joker
      case '6': // Hostile/Faker
        return 'HOSTILE';
      default:
        return 'UNKNOWN';
    }
  }

  // Legacy / string SIDC (10 to 15 characters)
  if (sidc && sidc.length >= 10 && sidc.length <= 15) {
    const affiliation = sidc.charAt(1).toUpperCase();
    switch (affiliation) {
      case 'F': // Friend
      case 'A': // Assumed Friend
      case 'D': // Exercise Friend
      case 'M': // Exercise Assumed Friend
      case 'G': // Exercise Friend
        return 'FRIENDLY';
      case 'H': // Hostile
      case 'S': // Suspect
      case 'J': // Joker
      case 'K': // Faker
        return 'HOSTILE';
      case 'N': // Neutral
      case 'L': // Exercise Neutral
        return 'NEUTRAL';
      case 'P': // Pending
      case 'U': // Unknown
      default:
        return 'UNKNOWN';
    }
  }

  return 'UNKNOWN';
}

/**
 * Updates the Standard Identity (Affiliation) in a SIDC string.
 * Supports both 20-digit (2525D) and 15-character (legacy) codes.
 */
export function setAffiliationInSIDC(sidc: string, affiliation: 'FRIENDLY' | 'HOSTILE' | 'NEUTRAL'): string {
  if (!sidc) return sidc;
  // 20-digit MIL-STD-2525D
  if (/^\d{20}$/.test(sidc)) {
    const codeMap = {
      FRIENDLY: '3',
      HOSTILE: '6',
      NEUTRAL: '4'
    };
    return sidc.substring(0, 3) + codeMap[affiliation] + sidc.substring(4);
  }
  // Legacy / string SIDC (10 to 15 characters)
  if (sidc.length >= 10 && sidc.length <= 15) {
    const codeMap = {
      FRIENDLY: 'F',
      HOSTILE: 'H',
      NEUTRAL: 'N'
    };
    return sidc.substring(0, 1) + codeMap[affiliation] + sidc.substring(2);
  }
  return sidc;
}

