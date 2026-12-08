// OpenMilData/builder/src/db.ts
import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';

const DB_PATH = path.join(__dirname, '../../dist/openmil.db');
const SCHEMA_PATH = path.join(__dirname, '../schema.sql');

export function initDatabase(): Database.Database {
  // Ensure output directory exists
  fs.mkdirSync(path.join(__dirname, '../../dist'), { recursive: true });

  // Remove existing DB file for a clean rebuild
  if (fs.existsSync(DB_PATH)) {
    fs.unlinkSync(DB_PATH);
  }

  const db = new Database(DB_PATH);
  
  // Apply schema definition
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);

  console.log('✔ Initialized SQLite database with schema.');
  return db;
}