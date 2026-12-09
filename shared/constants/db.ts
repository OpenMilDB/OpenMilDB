/**
 * SQLite table names used in the OpenMilDB database.
 * Adheres to data-pipeline/builder/schema.sql.
 */
export const DB_TABLES = {
  COUNTRIES: 'countries',
  EQUIPMENT: 'equipment',
  COMPONENTS: 'components',
  PLATFORM_COMPONENTS: 'platform_components',
  MUNITIONS: 'munitions',
  ORBAT_UNITS: 'orbat_units',
  UNIT_EQUIPMENT: 'unit_equipment',
  TOE_TEMPLATES: 'toe_templates',
  TOE_UNITS: 'toe_units',
  TOE_EQUIPMENT: 'toe_equipment',
  TOE_PERSONNEL: 'toe_personnel',
  NATIONAL_OOBS: 'national_oobs',
  OOB_UNITS: 'oob_units',
} as const;

export type DbTable = typeof DB_TABLES[keyof typeof DB_TABLES];
