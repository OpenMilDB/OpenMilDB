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
    
    // Seed countries to avoid FK failure
    db.prepare('INSERT INTO countries (iso_code, name, json_data) VALUES (?, ?, ?)').run('USA', 'United States', '{}');
  });

  it('should import templates and national OOBs', () => {
    // This test relies on the sample data files we created. 
    // In a real test, we would mock the filesystem or use temporary files.
    parseOrganization(db);

    const templates = db.prepare('SELECT * FROM toe_templates').all();
    expect(templates.length).toBeGreaterThan(0);
    
    const oobs = db.prepare('SELECT * FROM national_oobs').all();
    expect(oobs.length).toBeGreaterThan(0);

    const spaceUnit = db.prepare("SELECT * FROM oob_units WHERE name LIKE '%SDA%'").get() as any;
    expect(spaceUnit).toBeDefined();
    const specs = JSON.parse(spaceUnit.specs_json);
    expect(specs.planes_count).toBe(7);
  });
});
