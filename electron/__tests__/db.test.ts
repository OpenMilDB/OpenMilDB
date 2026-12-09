import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { initDb, getDb, closeDb } from '../db';
import Database from 'better-sqlite3';

// Mock electron
vi.mock('electron', () => ({
  app: {
    getAppPath: vi.fn().mockReturnValue('/mock/app/path'),
  },
}));

describe('Database Management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    closeDb();
  });

  it('should initialize an in-memory database for testing', () => {
    const db = initDb(':memory:');
    expect(db).toBeDefined();
    expect(getDb()).toBe(db);
    expect(db?.memory).toBe(true);
  });

  it('should handle connection errors gracefully', () => {
    // Attempting to open a directory as a database should fail
    const db = initDb('./'); 
    expect(db).toBeNull();
    expect(getDb()).toBeNull();
  });
});
