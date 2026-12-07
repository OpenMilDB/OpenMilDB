// builder/src/parsers/equipment.ts
import * as fs from 'fs';
import * as path from 'path';
import Database from 'better-sqlite3';

const EQUIPMENT_DIR = path.join(__dirname, '../../../data/equipment');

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

  const insertStmt = db.prepare(`
    INSERT OR REPLACE INTO equipment (
      id, name, category, subcategory, origin_country_code, default_sidc, specs_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  let count = 0;

  const insertAll = db.transaction(() => {
    for (const file of files) {
      const filePath = path.join(EQUIPMENT_DIR, file);
      const items = JSON.parse(fs.readFileSync(filePath, 'utf8'));

      if (!Array.isArray(items)) continue;

      for (const item of items) {
        insertStmt.run(
          item.id,
          item.name,
          item.category,
          item.subcategory || null,
          item.originCountryCode ? item.originCountryCode.toUpperCase() : null,
          item.defaultSidc || null,
          JSON.stringify(item.specs || {})
        );
        count++;
      }
    }
  });

  insertAll();
  console.log(`✔ Imported ${count} equipment items from ${files.length} file(s).`);
}