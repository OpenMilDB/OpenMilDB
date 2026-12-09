import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ipcMain } from 'electron';
import { registerIpcHandlers } from '../ipc.ts';
import { IPC_CHANNELS } from '../../shared/constants/ipc.ts';
import { initDb, closeDb, getDb } from '../db.ts';
import * as fs from 'fs';
import * as path from 'path';

// Mock electron
vi.mock('electron', () => ({
  ipcMain: {
    handle: vi.fn(),
  },
  app: {
    getAppPath: vi.fn().mockReturnValue('/mock/app/path'),
  },
}));

describe('Capital Data Retrieval', () => {
  const SCHEMA_PATH = path.join(process.cwd(), 'data-pipeline/builder/schema.sql');
  let registeredHandlers: Record<string, Function> = {};

  beforeEach(() => {
    vi.clearAllMocks();
    registeredHandlers = {};
    
    // Capture handlers when they are registered
    (ipcMain.handle as any).mockImplementation((channel: string, handler: Function) => {
      registeredHandlers[channel] = handler;
    });

    // Initialize DB with real schema
    initDb(':memory:');
    const db = getDb();
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    db?.exec(schemaSql);
    
    registerIpcHandlers();
  });

  afterEach(() => {
    closeDb();
  });

  it('should return precise capital coordinates when available', async () => {
    const db = getDb();
    db?.prepare(`
      INSERT INTO countries (iso_code, name, capital, lat, lon, capital_lat, capital_lon, flag_path, json_data)
      VALUES ('USA', 'United States', 'Washington, D.C.', 38.0, -97.0, 38.89, -77.03, 'flags/us.png', '{}')
    `).run();

    const handler = registeredHandlers[IPC_CHANNELS.GET_CAPITALS];
    const result = await handler();

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      isoCode: 'USA',
      lat: 38.0,        // Centroid
      lon: -97.0,       // Centroid
      capitalLat: 38.89, // Precise
      capitalLon: -77.03 // Precise
    });
  });

  it('should return null for capital coordinates if they are missing', async () => {
    const db = getDb();
    // Insert a record with centroid but NO capital coords (NULL in DB)
    db?.prepare(`
      INSERT INTO countries (iso_code, name, capital, lat, lon, capital_lat, capital_lon, flag_path, json_data)
      VALUES ('XXX', 'No Capital Land', 'None', 10.0, 20.0, NULL, NULL, 'flags/xxx.png', '{}')
    `).run();

    const handler = registeredHandlers[IPC_CHANNELS.GET_CAPITALS];
    const result = await handler();

    expect(result).toHaveLength(1);
    expect(result[0].isoCode).toBe('XXX');
    expect(result[0].capitalLat).toBeNull();
    expect(result[0].capitalLon).toBeNull();
    expect(result[0].lat).toBe(10.0); // Centroid still present
  });

  it('should fall back to centroid for display coordinates when capital is missing', async () => {
    const db = getDb();
    db?.prepare(`
      INSERT INTO countries (iso_code, name, capital, lat, lon, capital_lat, capital_lon, flag_path, json_data)
      VALUES ('FBK', 'Fallback Land', 'Fallback City', 5.0, 5.0, NULL, NULL, 'flags/fbk.png', '{}')
    `).run();

    const handler = registeredHandlers[IPC_CHANNELS.GET_CAPITALS];
    const result = await handler();

    const record = result.find((r: any) => r.isoCode === 'FBK');
    expect(record.displayLat).toBe(5.0);
    expect(record.displayLon).toBe(5.0);
    expect(record.capitalLat).toBeNull();
  });

  it('should filter out countries with no coordinates at all', async () => {
    const db = getDb();
    db?.prepare(`
      INSERT INTO countries (iso_code, name, capital, lat, lon, flag_path, json_data)
      VALUES ('YUK', 'Ghost Land', 'Ghost City', NULL, NULL, 'flags/yuk.png', '{}')
    `).run();

    const handler = registeredHandlers[IPC_CHANNELS.GET_CAPITALS];
    const result = await handler();

    expect(result).toHaveLength(0);
  });
});
