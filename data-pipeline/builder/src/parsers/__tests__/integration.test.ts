// builder/src/__tests__/integration.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';
import { parseFactbook } from '../factbook';
import { parseEquipment } from '../equipment';
import { parseOrganization } from '../organization';
import { parseOrbats } from '../orbat';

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
    parseOrganization(db);
    parseOrbats(db);

    // 3. Verify Cross-Table Consistency
    
    // Check if USA exists and has equipment linked to its ISO code
    const usa = db.prepare('SELECT * FROM countries WHERE iso_code = ?').get('USA') as any;
    expect(usa).toBeDefined();
    expect(usa.name).toBe('United States');

    const usaPlatforms = db.prepare('SELECT COUNT(*) as count FROM equipment WHERE origin_country_code = ?').get('USA') as any;
    expect(usaPlatforms.count).toBeGreaterThan(0);

    // 4. Verify Organization (Templates & OOBs)
    const templates = db.prepare('SELECT COUNT(*) as count FROM toe_templates').get() as any;
    expect(templates.count).toBeGreaterThan(0);

    const oobs = db.prepare('SELECT COUNT(*) as count FROM national_oobs').get() as any;
    expect(oobs.count).toBeGreaterThan(0);

    // 5. Verify ORBATs
    const orbatUnits = db.prepare('SELECT COUNT(*) as count FROM orbat_units').get() as any;
    expect(orbatUnits.count).toBeGreaterThan(0);

    const testUnit = db.prepare('SELECT * FROM orbat_units WHERE id = ?').get('UNIT-TEST-1') as any;
    expect(testUnit).toBeDefined();
    expect(testUnit.lat).toBe(45.0);

    const unitEq = db.prepare('SELECT * FROM unit_equipment WHERE unit_id = ?').get('UNIT-TEST-1') as any;
    expect(unitEq).toBeDefined();
    expect(unitEq.equipment_id).toBe('USA-V-M1A2-SEPv3');
    expect(unitEq.quantity).toBe(14);

    // 6. Test complex query: Get all radars on American Destroyers
    const radarsOnDestroyers = db.prepare(`
      SELECT 
        e.name AS platform_name,
        c.name AS component_name,
        json_extract(c.specs_json, '$.scanning.type') AS radar_type
      FROM equipment e
      JOIN platform_components pc ON e.id = pc.platform_id
      JOIN components c ON pc.component_id = c.id
      WHERE (e.subcategory = 'DESTROYER' OR e.subcategory = 'GUIDED_MISSILE_DESTROYER')
        AND e.origin_country_code = 'USA'
        AND c.type = 'RADAR'
    `).all() as any[];

    if (radarsOnDestroyers.length > 0) {
      expect(radarsOnDestroyers[0]).toMatchObject({
        platform_name: expect.stringMatching(/Arleigh Burke|DDG/),
        radar_type: expect.stringMatching(/AESA|PESA/)
      });
    }

    // 7. Verify JSON extraction works for simulation parameters
    const longRangeMissiles = db.prepare(`
      SELECT name FROM munitions
      WHERE json_extract(specs_json, '$.kinematics.range_km') >= 150
    `).all() as any[];

    expect(longRangeMissiles.some(m => m.name.includes('AIM-120D') || m.name.includes('SM-6'))).toBe(true);

    // 8. Verify Classification and Caveats with fictional test data
    const fictional = db.prepare('SELECT * FROM equipment WHERE classification = ?').get('SIM-CONFIDENTIAL') as any;
    if (fictional) {
      expect(fictional.name).toBe('SIMULATED X-Wing');
      expect(fictional.caveats).toBe('FICTIONAL-USE-ONLY');
    }
  });
});
