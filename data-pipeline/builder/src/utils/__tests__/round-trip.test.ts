// builder/src/utils/__tests__/round-trip.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';
import { parseEquipment } from '../../parsers/equipment';

// We will simulate a small export function since the full exporter is a CLI-ish tool
function exportPlatformToJson(db: Database.Database, platformId: string) {
  const row = db.prepare('SELECT * FROM equipment WHERE id = ?').get(platformId) as any;
  if (!row) return null;

  const specs = JSON.parse(row.specs_json);
  
  // Deterministic sorting of keys
  const sortObject = (obj: any): any => {
    if (typeof obj !== 'object' || obj === null) return obj;
    if (Array.isArray(obj)) return obj.map(sortObject);
    return Object.keys(obj).sort().reduce((acc: any, key) => {
      acc[key] = sortObject(obj[key]);
      return acc;
    }, {});
  };

  const exportObj = {
    id: row.id,
    name: row.name,
    category: row.category,
    origin_country_code: row.origin_country_code,
    specs: specs
  };

  return JSON.stringify(sortObject(exportObj), null, 2);
}

describe('Round-Trip Data Integrity', () => {
  let db: Database.Database;
  const SCHEMA_PATH = path.join(__dirname, '../../../../builder/schema.sql');

  beforeEach(() => {
    db = new Database(':memory:');
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    db.exec(schemaSql);
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('USA', 'United States', '{}');
  });

  afterEach(() => {
    db.close();
  });

  it('should maintain deterministic formatting and data integrity through a round-trip', () => {
    // 1. Initial State
    const originalJson = {
      id: "USA-V-M1A1",
      name: "M1A1 Abrams",
      category: "LAND_VEHICLE",
      origin_country_code: "USA",
      specs: {
        weight_tons: 60,
        speed_kmh: 72
      }
    };

    // 2. Load into DB
    const insertPlatform = db.prepare(`
      INSERT INTO equipment (id, name, category, origin_country_code, specs_json)
      VALUES (?, ?, ?, ?, ?)
    `);
    insertPlatform.run(
      originalJson.id,
      originalJson.name,
      originalJson.category,
      originalJson.origin_country_code,
      JSON.stringify(originalJson.specs)
    );

    // 3. Edit in DB (Simulating GUI Edit)
    db.prepare('UPDATE equipment SET name = ? WHERE id = ?').run("M1A1 Abrams Modernized", "USA-V-M1A1");

    // 4. Export back to JSON
    const exportedJsonStr = exportPlatformToJson(db, "USA-V-M1A1");
    const exportedJson = JSON.parse(exportedJsonStr!);

    // 5. Assertions
    expect(exportedJson.name).toBe("M1A1 Abrams Modernized");
    expect(exportedJson.specs.weight_tons).toBe(60);
    
    // Verify deterministic key order (weight_tons should come after speed_kmh alphabetically if sorted)
    const lines = exportedJsonStr!.split('\n');
    const speedIndex = lines.findIndex(l => l.includes('speed_kmh'));
    const weightIndex = lines.findIndex(l => l.includes('weight_tons'));
    expect(speedIndex).toBeLessThan(weightIndex);
  });
});
