// builder/src/parsers/orbat.ts
import * as fs from 'fs';
import * as path from 'path';
import Database from 'better-sqlite3';

const OPENMILDATA_ROOT = path.join(__dirname, '../../../../external/OpenMilData');
const ORBATS_DIR = path.join(OPENMILDATA_ROOT, 'data/orbats');

export function parseOrbats(db: Database.Database): void {
  if (!fs.existsSync(ORBATS_DIR)) {
    console.warn(`⚠ ORBATs directory not found at ${ORBATS_DIR}. Skipping ORBAT import.`);
    return;
  }

  const files = fs.readdirSync(ORBATS_DIR).filter((f) => f.endsWith('.json'));
  if (files.length === 0) {
    console.log('ℹ No ORBAT JSON files found in data/orbats/.');
    return;
  }

  const insertUnitStmt = db.prepare(`
    INSERT OR REPLACE INTO orbat_units (
      id, orbat_id, parent_id, name, sidc, echelon, affiliation, lat, lon, elevation
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertEquipmentStmt = db.prepare(`
    INSERT OR REPLACE INTO unit_equipment (unit_id, equipment_id, quantity)
    VALUES (?, ?, ?)
  `);

  let unitCount = 0;
  let equipmentLinkCount = 0;

  const insertAll = db.transaction(() => {
    for (const file of files) {
      const filePath = path.join(ORBATS_DIR, file);
      let scenario;
      try {
        scenario = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      } catch (e) {
        console.error(`❌ Failed to parse ORBAT JSON at ${filePath}:`, e);
        continue;
      }

      const orbatId = scenario.orbatId || path.basename(file, '.json');

      if (!Array.isArray(scenario.units)) continue;

      for (const unit of scenario.units) {
        insertUnitStmt.run(
          unit.id,
          orbatId,
          unit.parentId || null,
          unit.name,
          unit.sidc,
          unit.echelon || null,
          unit.affiliation || 'FRIENDLY',
          unit.coordinates?.lat ?? null,
          unit.coordinates?.lon ?? null,
          unit.coordinates?.elevationMsl ?? 0
        );
        unitCount++;

        if (Array.isArray(unit.equipment)) {
          for (const eq of unit.equipment) {
            insertEquipmentStmt.run(unit.id, eq.equipmentId, eq.quantity || 1);
            equipmentLinkCount++;
          }
        }
      }
    }
  });

  insertAll();
  console.log(`✔ Imported ${unitCount} ORBAT units and ${equipmentLinkCount} equipment attachments from ${files.length} scenario(s).`);
}