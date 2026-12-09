// builder/src/parsers/equipment.ts
import * as fs from 'fs';
import * as path from 'path';
import Database from 'better-sqlite3';

const OPENMILDATA_ROOT = path.join(__dirname, '../../../../external/OpenMilData');
const EQUIPMENT_DIR = path.join(OPENMILDATA_ROOT, 'data/equipment');

export function parseEquipment(db: Database.Database): void {
  if (!fs.existsSync(EQUIPMENT_DIR)) {
    console.warn(`⚠ Equipment directory not found at ${EQUIPMENT_DIR}. Skipping equipment import.`);
    return;
  }

  const files = fs.readdirSync(EQUIPMENT_DIR).filter((f) => f.endsWith('.json'));
  if (files.length === 0) {
    console.log('ℹ No equipment JSON files found in data/equipment/.');
    return;
  }

  const insertPlatformStmt = db.prepare(`
    INSERT OR REPLACE INTO equipment (
      id, name, category, subcategory, origin_country_code, default_sidc, image_path, 
      data_source, data_license, classification, caveats, specs_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertComponentStmt = db.prepare(`
    INSERT OR REPLACE INTO components (
      id, name, type, data_source, data_license, classification, caveats, specs_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertPlatformCompStmt = db.prepare(`
    INSERT OR REPLACE INTO platform_components (platform_id, component_id, quantity)
    VALUES (?, ?, ?)
  `);

  const insertMunitionStmt = db.prepare(`
    INSERT OR REPLACE INTO munitions (
      id, name, type, origin_country_code, image_path, 
      data_source, data_license, classification, caveats, specs_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let platformCount = 0;
  let componentCount = 0;
  let munitionCount = 0;

  const insertAll = db.transaction(() => {
    // 0. Pre-process standalone Components to avoid FK issues later
    for (const file of files) {
      const filePath = path.join(EQUIPMENT_DIR, file);
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const components = data.components || [];
      for (const comp of components) {
        insertComponentStmt.run(
          comp.id,
          comp.name,
          comp.type,
          comp.dataSource || null,
          comp.dataLicense || null,
          comp.classification || 'UNCLASSIFIED',
          comp.caveats || null,
          JSON.stringify(comp.specs || {})
        );
        componentCount++;
      }
    }

    for (const file of files) {
      const filePath = path.join(EQUIPMENT_DIR, file);
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

      // 1. Handle Platforms
      const platforms = Array.isArray(data) ? data : (data.platforms || []);
      for (const item of platforms) {
        insertPlatformStmt.run(
          item.id,
          item.name,
          item.category,
          item.subcategory || null,
          (item.origin_country_code || item.originCountryCode || null)?.toUpperCase(),
          item.defaultSidc || item.default_sidc || null,
          item.imagePath || item.image_path || null,
          item.dataSource || item.data_source || null,
          item.dataLicense || item.data_license || null,
          item.classification || 'UNCLASSIFIED',
          item.caveats || null,
          JSON.stringify(item.specs || {})
        );
        platformCount++;

        if (Array.isArray(item.components)) {
          for (const pc of item.components) {
            try {
              insertPlatformCompStmt.run(item.id, pc.componentId, pc.quantity || 1);
            } catch (e) {
              console.error(`Error inserting component ${pc.componentId} for platform ${item.id}:`, e);
              throw e;
            }
          }
        }
      }

      // 2. Already handled pre-process

      // 3. Handle standalone Munitions
      const munitions = data.munitions || [];
      for (const mun of munitions) {
        insertMunitionStmt.run(
          mun.id,
          mun.name,
          mun.type,
          mun.originCountryCode ? mun.originCountryCode.toUpperCase() : null,
          mun.imagePath || null,
          mun.dataSource || null,
          mun.dataLicense || null,
          mun.classification || 'UNCLASSIFIED',
          mun.caveats || null,
          JSON.stringify(mun.specs || {})
        );
        munitionCount++;
      }
    }
  });

  insertAll();
  console.log(`✔ Imported ${platformCount} platforms, ${componentCount} components, and ${munitionCount} munitions from ${files.length} file(s).`);
}