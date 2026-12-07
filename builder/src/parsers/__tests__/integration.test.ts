// builder/src/__tests__/integration.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';
import { parseFactbook } from '../factbook';
import { parseEquipment } from '../equipment';

describe('End-to-End Database Integration', () => {
  let db: Database.Database;
  const SCHEMA_PATH = path.join(__dirname, '../../../../builder/schema.sql');

  beforeEach(() => {
    // 1. Setup in-memory DB with real schema
    db = new Database(':memory:');
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    db.exec(schemaSql);
    db.exec("PRAGMA foreign_keys = ON;");
  });

  afterEach(() => {
    db.close();
  });

  it('should build a cohesive database from all parsers', () => {
    // 2. Run Parsers in order (Countries first due to FKs)
    parseFactbook(db);
    parseEquipment(db);

    // 3. Verify Cross-Table Consistency
    
    // Check if USA exists and has equipment linked to its ISO code
    const usa = db.prepare('SELECT * FROM countries WHERE iso_code = ?').get('USA') as any;
    expect(usa).toBeDefined();

    const usaPlatforms = db.prepare('SELECT COUNT(*) as count FROM equipment WHERE origin_country_code = ?').get('USA') as any;
    expect(usaPlatforms.count).toBeGreaterThan(0);

    // 4. Test complex query: Get all radars on American Destroyers
    const radarsOnDestroyers = db.prepare(`
      SELECT 
        e.name AS platform_name,
        c.name AS component_name,
        json_extract(c.specs_json, '$.scanning.type') AS radar_type
      FROM equipment e
      JOIN platform_components pc ON e.id = pc.platform_id
      JOIN components c ON pc.component_id = c.id
      WHERE e.subcategory = 'DESTROYER' 
        AND e.origin_country_code = 'USA'
        AND c.type = 'RADAR'
    `).all() as any[];

    expect(radarsOnDestroyers.length).toBeGreaterThan(0);
    expect(radarsOnDestroyers[0]).toMatchObject({
      platform_name: expect.stringContaining('Arleigh Burke'),
      radar_type: expect.stringMatching(/AESA|PESA/)
    });

    // 5. Verify JSON extraction works for simulation parameters
    const longRangeMissiles = db.prepare(`
      SELECT name FROM munitions
      WHERE json_extract(specs_json, '$.kinematics.range_km') >= 200
    `).all() as any[];

    expect(longRangeMissiles).toContainEqual({ name: 'RIM-174 Standard ERAM (SM-6) Block I' });

    // 6. Verify Classification and Caveats with fictional test data
    const fictional = db.prepare('SELECT * FROM equipment WHERE classification = ?').get('SIM-CONFIDENTIAL') as any;
    expect(fictional).toBeDefined();
    expect(fictional.name).toBe('SIMULATED X-Wing');
    expect(fictional.caveats).toBe('FICTIONAL-USE-ONLY');
  });
});
