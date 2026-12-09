// builder/src/parsers/__tests__/equipment.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';
import { parseEquipment } from '../equipment';

describe('Equipment Parser', () => {
  let db: Database.Database;
  const SCHEMA_PATH = path.join(__dirname, '../../../schema.sql');

  beforeEach(() => {
    db = new Database(':memory:');
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    db.exec(schemaSql);
    
    // Seed countries so foreign key constraints pass
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('USA', 'United States', '{}');
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('EMU', 'Emutopia', '{}');
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('KWL', 'Kiwiland', '{}');
  });

  afterEach(() => {
    db.close();
  });

  it('should import platforms, components, and munitions from the data directory', () => {
    parseEquipment(db);

    // 1. Check Platforms
    const platforms = db.prepare('SELECT * FROM equipment WHERE origin_country_code = ?').all('USA');
    expect(platforms.length).toBeGreaterThan(0);
    
    const abrams = platforms.find((p: any) => p.id === 'USA-V-M1A2-SEPv3') as any;
    expect(abrams).toBeDefined();
    expect(abrams.name).toBe('M1A2 SEPv3 Abrams');
    expect(abrams.category).toBe('LAND_VEHICLE');
    
    const specs = JSON.parse(abrams.specs_json);
    expect(specs.signatures).toBeDefined();
    expect(specs.signatures.radar.rcs_sm_avg).toBe(10.0);

    // 2. Check Components
    const spy6 = db.prepare('SELECT * FROM components WHERE id = ?').get('COMP-AN-SPY-6') as any;
    expect(spy6).toBeDefined();
    expect(spy6.type).toBe('RADAR');
    
    const spy6Specs = JSON.parse(spy6.specs_json);
    expect(spy6Specs.scanning.type).toBe('AESA');

    // 3. Check Platform-Component Mapping
    const mapping = db.prepare(`
      SELECT c.name, pc.quantity 
      FROM platform_components pc 
      JOIN components c ON pc.component_id = c.id 
      WHERE pc.platform_id = ?
    `).all('USA-V-M1A2-SEPv3') as any[];
    
    expect(mapping).toContainEqual({ name: 'M256 120mm Smoothbore Gun', quantity: 1 });
    expect(mapping).toContainEqual({ name: 'M2HB .50 Caliber Machine Gun', quantity: 1 });

    // 4. Check Munitions
    const amraam = db.prepare('SELECT * FROM munitions WHERE id = ?').get('MUN-AIM-120D') as any;
    expect(amraam).toBeDefined();
    expect(amraam.type).toBe('MISSILE');
    
    const amraamSpecs = JSON.parse(amraam.specs_json);
    expect(amraamSpecs.kinematics.range_km).toBe(160);
  });

  it('should handle missing origin country by setting it to NULL (if DB allowed, or test FK)', () => {
    // Current schema has FOREIGN KEY(origin_country_code) REFERENCES countries(iso_code) ON DELETE SET NULL
    // If we try to insert a platform with an unknown country code, it should fail if PRAGMA foreign_keys = ON
    // But our parser doesn't currently check if the country exists before inserting.
    // SQLite with FK enabled will throw.
    
    db.exec("PRAGMA foreign_keys = ON;");
    
    const insertPlatform = db.prepare(`
      INSERT INTO equipment (id, name, category, origin_country_code, specs_json)
      VALUES (?, ?, ?, ?, ?)
    `);

    // This should fail because 'XYZ' is not in countries table
    expect(() => {
      insertPlatform.run('XYZ-T90', 'T-90', 'LAND_VEHICLE', 'XYZ', '{}');
    }).toThrow();
  });
});
