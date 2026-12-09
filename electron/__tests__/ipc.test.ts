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

describe('IPC Handlers Registration and Basic Connectivity', () => {
  const SCHEMA_PATH = path.join(process.cwd(), 'data-pipeline/builder/schema.sql');
  let registeredHandlers: Record<string, Function> = {};

  beforeEach(() => {
    vi.clearAllMocks();
    registeredHandlers = {};
    
    (ipcMain.handle as any).mockImplementation((channel: string, handler: Function) => {
      registeredHandlers[channel] = handler;
    });

    initDb(':memory:');
    const db = getDb();
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    db?.exec(schemaSql);
    
    registerIpcHandlers();
  });

  afterEach(() => {
    closeDb();
  });

  it('should register all database IPC handlers', () => {
    expect(ipcMain.handle).toHaveBeenCalledWith(IPC_CHANNELS.GET_CAPITALS, expect.any(Function));
    expect(ipcMain.handle).toHaveBeenCalledWith(IPC_CHANNELS.GET_FACTBOOK, expect.any(Function));
    expect(ipcMain.handle).toHaveBeenCalledWith(IPC_CHANNELS.GET_ORBATS_BY_COUNTRY, expect.any(Function));
    expect(ipcMain.handle).toHaveBeenCalledWith(IPC_CHANNELS.GET_ORBAT_TREE, expect.any(Function));
    expect(ipcMain.handle).toHaveBeenCalledWith(IPC_CHANNELS.GET_ALL_COUNTRIES_WITH_ORBATS, expect.any(Function));
  });

  it('db:getCapitals should return empty array when DB is empty but schema exists', async () => {
    const handler = registeredHandlers[IPC_CHANNELS.GET_CAPITALS];
    const result = await handler();
    expect(result).toEqual([]);
  });

  it('db:getAllCountriesWithOrbats should return structured collections', async () => {
    const handler = registeredHandlers[IPC_CHANNELS.GET_ALL_COUNTRIES_WITH_ORBATS];
    const result = await handler();
    expect(result).toHaveProperty('countries');
    expect(result).toHaveProperty('oobs');
    expect(result).toHaveProperty('units');
    expect(result).toHaveProperty('scenarioUnits');
  });
});
