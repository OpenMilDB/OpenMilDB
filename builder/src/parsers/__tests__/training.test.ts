// builder/src/parsers/__tests__/training.test.ts
import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import { parseFactbook } from '../factbook';
import { parseOrganization } from '../organization';
import { initDatabase } from '../../db';
import * as fs from 'fs';
import * as path from 'path';

describe('Training Data Integration', () => {
  let db: Database.Database;

  beforeEach(() => {
    // We use the actual initDatabase to get the full schema
    // But we'll use an in-memory version or a test-specific file
    db = new Database(':memory:');
    
    // Load schema
    const schema = fs.readFileSync(path.join(__dirname, '../../../../builder/schema.sql'), 'utf8');
    db.exec(schema);
  });

  afterAll(() => {
    db.close();
  });

  it('should import training countries from data/factbook-training and verify their data', () => {
    parseFactbook(db);

    // Verify EMU (Emutopia)
    const emu = db.prepare('SELECT * FROM countries WHERE iso_code = ?').get('EMU') as any;
    expect(emu).toBeDefined();
    expect(emu.name).toBe('Emutopia');
    expect(emu.capital).toBe('Canberra');
    expect(emu.is_fictional).toBe(1);
  });

  it('should import Kiwiland (KWL) and verify its training OOB', () => {
    // We need to bypass FK checks or ensure all related data is there.
    db.exec('PRAGMA foreign_keys = OFF');
    parseFactbook(db);
    parseOrganization(db);
    db.exec('PRAGMA foreign_keys = ON');

    // Verify KWL Country
    const kwl = db.prepare('SELECT * FROM countries WHERE iso_code = ?').get('KWL') as any;
    expect(kwl).toBeDefined();
    expect(kwl.name).toBe('Kiwiland');

    // Verify OOB
    const oobs = db.prepare('SELECT * FROM national_oobs WHERE iso_code = ?').all('KWL') as any[];
    expect(oobs.length).toBeGreaterThan(0);
    const oob = oobs.find(o => o.id === 'OOB-KWL-AIR-FORCE');
    expect(oob).toBeDefined();

    // Verify OOB Units
    const units = db.prepare('SELECT * FROM oob_units WHERE oob_id = ?').all(oob.id) as any[];
    expect(units.length).toBeGreaterThan(0);
    expect(units.some(u => u.name === "401 Squadron 'The Keas'")).toBe(true);
  });

  it('should verify fictional-entities.json contents are marked as is_fictional=1', () => {
    parseFactbook(db);

    // These are from data/fictional-entities.json
    const entities = db.prepare('SELECT iso_code, name, is_fictional FROM countries WHERE is_fictional = 1').all() as any[];
    
    const isoCodes = entities.map(e => e.iso_code);
    expect(isoCodes).toContain('ARN'); // Arnland
    expect(isoCodes).toContain('DON'); // Donovia
    expect(isoCodes).toContain('KWL'); // Kiwiland
  });
});
