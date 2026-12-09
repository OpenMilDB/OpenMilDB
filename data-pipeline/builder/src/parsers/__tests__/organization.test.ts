// builder/src/parsers/__tests__/organization.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import { parseOrganization } from '../organization';
import * as fs from 'fs';
import * as path from 'path';

describe('Organization Parser', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = new Database(':memory:');
    const schemaSql = fs.readFileSync(path.join(__dirname, '../../../../builder/schema.sql'), 'utf8');
    db.exec(schemaSql);
    db.exec('PRAGMA foreign_keys = OFF');
    
    // Seed countries to avoid FK failure
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('USA', 'United States', '{}');
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('RUS', 'Russia', '{}');
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('EMU', 'Emutopia', '{}');
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('FRA', 'France', '{}');
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('NZL', 'New Zealand', '{}');
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('KWL', 'Kiwiland', '{}');
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('ARN', 'Arnland', '{}');
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('DON', 'Donovia', '{}');
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('MIN', 'Minaria', '{}');
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('GBR', 'United Kingdom', '{}');
  });

  it('should import templates and national OOBs', () => {
    // 2. expansion...
    parseOrganization(db);

    const templates = db.prepare('SELECT * FROM toe_templates').all();
    console.log('TEMPLATES IN DB:', templates.map(t => t.id));
    const toeUnits = db.prepare('SELECT id, template_id FROM toe_units').all();
    console.log('TOE UNITS IN DB:', toeUnits.map(u => `${u.id} (temp: ${u.template_id})`));

    expect(templates.length).toBeGreaterThan(0);
    
    const oobs = db.prepare('SELECT * FROM national_oobs').all();
    expect(oobs.length).toBeGreaterThan(0);

    const spaceUnit = db.prepare("SELECT * FROM oob_units WHERE name LIKE '%SDA%'").get() as any;
    expect(spaceUnit).toBeDefined();
    const specs = JSON.parse(spaceUnit.specs_json);
    expect(specs.planes_count).toBe(7);
  });
});
