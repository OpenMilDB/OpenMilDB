import { describe, it, expect, vi } from 'vitest';

// Mock electron
vi.mock('electron', () => ({
  app: {
    whenReady: vi.fn().mockReturnValue(Promise.resolve()),
    on: vi.fn(),
    getAppPath: vi.fn().mockReturnValue('/mock/path'),
  },
  BrowserWindow: vi.fn().mockImplementation(() => ({
    loadURL: vi.fn(),
    loadFile: vi.fn(),
    webContents: {
      on: vi.fn(),
      openDevTools: vi.fn(),
    },
    on: vi.fn(),
    isDestroyed: vi.fn().mockReturnValue(false),
  })),
  ipcMain: {
    handle: vi.fn(),
    on: vi.fn(),
  },
}));

describe('Electron Main Process Setup', () => {
  it('should have vitest infrastructure working', () => {
    expect(true).toBe(true);
  });

  it('should be able to mock electron modules', async () => {
    const { app } = await import('electron');
    expect(app.whenReady).toBeDefined();
  });
});
