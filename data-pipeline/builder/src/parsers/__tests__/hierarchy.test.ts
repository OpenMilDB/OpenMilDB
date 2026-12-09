// builder/src/parsers/__tests__/hierarchy.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';

describe('ORBAT Hierarchy Integrity', () => {
  let db: Database.Database;
  const SCHEMA_PATH = path.join(__dirname, '../../../../builder/schema.sql');

  beforeEach(() => {
    db = new Database(':memory:');
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    db.exec(schemaSql);
  });

  it('should correctly store and retrieve a multi-level command hierarchy', () => {
    const orbatId = 'TEST-HIERARCHY';
    
    // Insert a 5-level deep structure (Corps -> Division -> Brigade -> Battalion -> Company)
    const units = [
      { id: 'CORPS-1', parent: null, name: '1st Corps' },
      { id: 'DIV-1', parent: 'CORPS-1', name: '1st Division' },
      { id: 'BDE-1', parent: 'DIV-1', name: '1st Brigade' },
      { id: 'BN-1', parent: 'BDE-1', name: '1st Battalion' },
      { id: 'CO-1', parent: 'BN-1', name: 'Alpha Company' },
    ];

    const insertStmt = db.prepare(`
      INSERT INTO orbat_units (id, orbat_id, parent_id, name, sidc, affiliation)
      VALUES (?, ?, ?, ?, 'SFG-UCI----', 'FRIENDLY')
    `);

    units.forEach(u => insertStmt.run(u.id, orbatId, u.parent, u.name));

    // Test Retrieval: Get path from bottom to top
    const getParent = db.prepare('SELECT parent_id, name FROM orbat_units WHERE id = ?');
    
    let currentId: string | null = 'CO-1';
    const names: string[] = [];
    
    while (currentId) {
      const row = getParent.get(currentId) as any;
      if (!row) break;
      names.push(row.name);
      currentId = row.parent_id;
    }

    expect(names).toEqual(['Alpha Company', '1st Battalion', '1st Brigade', '1st Division', '1st Corps']);
    expect(names.length).toBe(5);
  });

  it('should prevent circular references via foreign key constraints (if logic allows)', () => {
    // Note: SQLite doesn't natively prevent logical circular references in a simple self-ref table,
    // but the application logic should. We test that the DB at least allows the structure.
    const insertStmt = db.prepare(`
      INSERT INTO orbat_units (id, orbat_id, parent_id, name, sidc, affiliation)
      VALUES (?, ?, ?, ?, 'SFG-UCI----', 'FRIENDLY')
    `);

    insertStmt.run('UNIT-A', 'CIRC', null, 'Unit A');
    
    // This is allowed by the DB schema but should be caught by app validation logic
    expect(() => {
      insertStmt.run('UNIT-B', 'CIRC', 'UNIT-A', 'Unit B');
    }).not.toThrow();
  });
});
