import Database from 'better-sqlite3';
import * as path from 'path';
import { app } from 'electron';

let db: Database.Database | null = null;

export function getDbPath(): string {
  if (process.env.VITE_DEV_SERVER_URL) {
    return path.join(process.cwd(), 'data-pipeline/dist/openmil.db');
  }
  // In production, the DB is usually in the app resources or user data
  return path.join(app.getAppPath(), 'dist/openmil.db');
}

export function initDb(dbPath?: string) {
  const targetPath = dbPath || getDbPath();
  try {
    db = new Database(targetPath, { verbose: console.log });
    db.pragma('journal_mode = WAL');
    console.log(`✔ Database connected at: ${targetPath}`);
    return db;
  } catch (err) {
    console.error('❌ Failed to connect to database:', err);
    return null;
  }
}

export function getDb(): Database.Database | null {
  return db;
}

export function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}
