/**
 * MIL-STD-2525D SIDC Utility functions.
 * SIDC: Symbol Identification Code
 */

/**
 * Validates if a string is a valid 20-digit MIL-STD-2525D SIDC.
 */
export function isValidSIDC(sidc: string): boolean {
  // MIL-STD-2525D uses 20-digit numeric codes.
  // Legacy codes might be 15 characters (2525C).
  const sidcRegex = /^\d{20}$/;
  return sidcRegex.test(sidc);
}

/**
 * Extracts the Standard Identity (Affiliation) from a 20-digit SIDC.
 * Position 4 represents the Standard Identity in 2525D.
 */
export function getAffiliationFromSIDC(sidc: string): 'FRIENDLY' | 'HOSTILE' | 'NEUTRAL' | 'UNKNOWN' {
  if (!isValidSIDC(sidc)) return 'UNKNOWN';
  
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
