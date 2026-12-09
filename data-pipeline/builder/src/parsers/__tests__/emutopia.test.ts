import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';
import { parseFactbook } from '../factbook';
import { parseEquipment } from '../equipment';
import { parseOrganization } from '../organization';

describe('Emutopia End-to-End Validation', () => {
  let db: Database.Database;
  const SCHEMA_PATH = path.join(__dirname, '../../../../builder/schema.sql');

  beforeEach(() => {
    db = new Database(':memory:');
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    db.exec(schemaSql);
    db.exec("PRAGMA foreign_keys = ON;");
  });

  afterEach(() => {
    db.close();
  });

  it('should validate Emutopia factbook, equipment, and OOB data', () => {
    // 1. Run parsers
    parseFactbook(db);
    parseEquipment(db);
    parseOrganization(db);

    // 2. Validate Factbook Round-Trip (Import -> DB -> Retrieval)
    const emu = db.prepare('SELECT * FROM countries WHERE iso_code = ?').get('EMU') as any;
    expect(emu).toBeDefined();
    expect(emu.name).toMatch(/Emutopia/);
    expect(emu.capital).toBe('Emugrad');
    expect(emu.is_fictional).toBe(1);
    
    // Test JSON extraction from the factbook payload
    const jsonPayload = JSON.parse(emu.json_data);
    expect(jsonPayload.Geography.Location.text).toContain('Indian Ocean');

    // 3. Validate Equipment Round-Trip (Import -> DB -> Retrieval)
    const redback = db.prepare('SELECT * FROM equipment WHERE id = ?').get('EMU-V-ET-99-REDBACK') as any;
    expect(redback).toBeDefined();
    expect(redback.origin_country_code).toBe('EMU');
    expect(redback.category).toBe('LAND');
    
    const specs = JSON.parse(redback.specs_json);
    expect(specs.main_gun).toBe('125mm Smoothbore');

    // Verify component linking
    const components = db.prepare(`
      SELECT c.name, pc.quantity
      FROM platform_components pc
      JOIN components c ON pc.component_id = c.id
      WHERE pc.platform_id = ?
    `).all('EMU-V-ET-99-REDBACK') as any[];
    
    expect(components).toContainEqual({ name: '125mm Smoothbore Gun', quantity: 1 });

    // 4. Validate OOB and Organization Round-Trip (Import -> DB -> Retrieval)
    // Check hierarchical retrieval
    const army71 = db.prepare('SELECT * FROM oob_units WHERE name = ?').get('71st Continental Army') as any;
    expect(army71).toBeDefined();
    expect(army71.echelon).toBe('CORPS');

    const brigade1 = db.prepare('SELECT * FROM oob_units WHERE parent_id = ?').get(army71.id) as any;
    expect(brigade1).toBeDefined();
    expect(brigade1.name).toBe('1st Combined Arms Brigade');
    // The parser resolves the template ID to the actual root unit ID of that template
    expect(brigade1.template_unit_id).toBe('TUNIT-EMU-BDE-ROOT');

    // Verify template equipment link (The "Heavy Combined Arms Brigade" template has Redbacks)
    const templateEquipment = db.prepare(`
      SELECT te.equipment_name, te.quantity
      FROM toe_equipment te
      JOIN toe_units tu ON te.toe_unit_id = tu.id
      WHERE tu.template_id = ? AND te.equipment_id = 'EMU-V-ET-99-REDBACK'
    `).all('TEMPLATE-EMU-COMBINED-ARMS-BRIGADE-HEAVY') as any[];

    expect(templateEquipment.length).toBeGreaterThan(0);
    expect(templateEquipment[0].quantity).toBe(40);

    // 5. Cross-Table Join: Get all MBTs assigned to Emutopian units via their templates
    const unitTanks = db.prepare(`
      WITH RECURSIVE 
      -- 1. All units in the OOB
      all_oob_units AS (
        SELECT id, name, template_unit_id, parent_id
        FROM oob_units
        WHERE oob_id = 'ORBAT-EMU-NORTHERN-THEATER'
      ),
      -- 2. Expand templates recursively
      expanded_toe(oob_unit_id, oob_unit_name, toe_unit_id) AS (
        -- Base case: The template unit directly assigned to the OOB unit
        SELECT id, name, template_unit_id
        FROM all_oob_units
        WHERE template_unit_id IS NOT NULL
        UNION ALL
        -- Recursive case: Children of template units
        SELECT et.oob_unit_id, et.oob_unit_name, tu.id
        FROM expanded_toe et
        JOIN toe_units tu ON tu.parent_id = et.toe_unit_id
      )
      SELECT 
        et.oob_unit_name as unit_name,
        e.name as tank_model,
        te.quantity
      FROM expanded_toe et
      JOIN toe_equipment te ON et.toe_unit_id = te.toe_unit_id
      JOIN equipment e ON te.equipment_id = e.id
      WHERE e.subcategory = 'TANK'
    `).all() as any[];

    expect(unitTanks).toContainEqual(expect.objectContaining({
      unit_name: '1st Combined Arms Brigade',
      tank_model: 'ET-99 Redback MBT'
    }));
  });
});
