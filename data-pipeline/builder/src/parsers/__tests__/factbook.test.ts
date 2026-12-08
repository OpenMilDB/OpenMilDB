// builder/src/parsers/__tests__/factbook.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';
import { parseFactbook } from '../factbook';

describe('Factbook Parser', () => {
  let db: Database.Database;

  beforeEach(() => {
    // Use an in-memory database for testing
    db = new Database(':memory:');
    db.exec(`
      CREATE TABLE countries (
        iso_code TEXT PRIMARY KEY,
        name TEXT,
        region TEXT,
        capital TEXT,
        lat REAL,
        lon REAL,
        flag_path TEXT,
        military_branches TEXT,
        military_expenditures TEXT,
        personnel_strength TEXT,
        profile_md TEXT,
        json_data TEXT,
        data_source TEXT,
        data_license TEXT,
        classification TEXT,
        caveats TEXT,
        is_fictional INTEGER DEFAULT 0
      )
    `);
  });

  it('should import fictional entities from data directory', () => {
    parseFactbook(db);

    const row = db.prepare('SELECT * FROM countries WHERE iso_code = ?').get('KWL') as any;
    expect(row).toBeDefined();
    expect(row.name).toBe('Kiwiland');
    expect(row.is_fictional).toBe(1);

    const row2 = db.prepare('SELECT * FROM countries WHERE iso_code = ?').get('EMU') as any;
    expect(row2).toBeDefined();
    expect(row2.name).toBe('Emutopia');
    expect(row2.is_fictional).toBe(1);
  });

  it('should import a major country with complex military data (USA)', () => {
    // We expect the parser to find the files in the actual external directory
    // or we can mock the filesystem. For integration testing, we use the real files.
    parseFactbook(db);

    const row = db.prepare('SELECT * FROM countries WHERE iso_code = ?').get('USA') as any;
    
    expect(row).toBeDefined();
    expect(row.name).toBe('United States');
    expect(row.capital).toBe('Washington, D.C.');
    expect(row.iso_code).toBe('USA');
    
    // Check military data extraction (most recent)
    expect(row.military_expenditures).toContain('3.2% of GDP');
    expect(row.military_branches).toContain('United States Armed Forces');
  });

  it('should import a minimal/uninhabited territory (Bouvet Island)', () => {
    parseFactbook(db);

    const row = db.prepare('SELECT * FROM countries WHERE iso_code = ?').get('BVT') as any;
    
    expect(row).toBeDefined();
    expect(row.name).toBe('Bouvet Island');
    expect(row.military_expenditures).toBeNull();
    expect(row.personnel_strength).toBeNull();
  });

  it('should skip files in the meta directory', () => {
    parseFactbook(db);
    
    // Check that categories.json was not imported as a country
    const rows = db.prepare('SELECT * FROM countries WHERE iso_code = ?').all('CAT');
    expect(rows.length).toBe(0);
  });
  
  it('should resolve China correctly', () => {
     parseFactbook(db);
     const row = db.prepare('SELECT * FROM countries WHERE iso_code = ?').get('CHN') as any;
     expect(row).toBeDefined();
     expect(row.name).toBe('China');
  });
});
