// OpenMilData/builder/src/utils/coordinates.ts

export interface GeoPoint {
  lat: number;
  lon: number;
}

/**
 * Converts strings like "38 00 N, 97 00 W" to decimal degrees.
 */
export function parseFactbookCoordinates(coordStr?: string): GeoPoint | null {
  if (!coordStr) return null;

  // Regex captures: Deg, Min, Dir (Lat), Deg, Min, Dir (Lon)
  const regex = /(\d+)\s+(\d+)\s+([NS]),?\s+(\d+)\s+(\d+)\s+([EW])/i;
  const match = coordStr.match(regex);

  if (!match) return null;

  const [, latDeg, latMin, latDir, lonDeg, lonMin, lonDir] = match;

  let lat = parseInt(latDeg, 10) + parseInt(latMin, 10) / 60;
  if (latDir.toUpperCase() === 'S') lat = -lat;

  let lon = parseInt(lonDeg, 10) + parseInt(lonMin, 10) / 60;
  if (lonDir.toUpperCase() === 'W') lon = -lon;

  return { lat, lon };
}