import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import Database from 'better-sqlite3';

// Memory pointer tracking the open window to stop Vite HMR from spawning duplicates
let mainWindow: BrowserWindow | null = null;
let db: Database.Database | null = null;

const DB_PATH = process.env.VITE_DEV_SERVER_URL 
  ? path.join(__dirname, '../data-pipeline/dist/openmil.db')
  : path.join(import.meta.dirname, '../dist/openmil.db');

function initDb() {
  try {
    db = new Database(DB_PATH, { verbose: console.log });
    db.pragma('journal_mode = WAL');
    console.log(`✔ Database connected at: ${DB_PATH}`);
  } catch (err) {
    console.error('❌ Failed to connect to database:', err);
  }
}

function createWindow() {
  // If an application window instance already exists in memory scope, focus it and abort
  if (mainWindow) {
    mainWindow.focus();
    return;
  }

  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    backgroundColor: '#121212', // Stops bright white screen flickers during initial boot frames
    webPreferences: {
      // Securely links your root preload script
      preload: path.join(app.getAppPath(), 'electron', 'preload.js'),
      nodeIntegration: false,    // Turned off for standard security sandbox alignment
      contextIsolation: true     // Essential for rendering window.electron safely
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    // FIX: Explicitly forces the frame to request the numerical IPv4 track directly
    mainWindow.loadURL('http://127.0.0.1:3000');

    // If the Vite dev server isn't warm yet, retry every 500ms instead of showing a blank screen
    mainWindow.webContents.on('did-fail-load', () => {
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.loadURL('http://127.0.0.1:3000');
        }
      }, 500);
    });
  } else {
    mainWindow.loadFile(path.join(import.meta.dirname, '../dist/index.html'));
  }

  // Opens the browser debugger layout split pane natively on launch
  mainWindow.webContents.openDevTools();

  // Clear memory tracking references and trigger application exit when window shuts down
  mainWindow.on('closed', () => {
    mainWindow = null;
    app.quit();
  });
}

// Electron engine launch hook setup orchestration
app.whenReady().then(() => {
  initDb();
  createWindow();
});

// Quit immediately when all windows are closed across all operating systems (including macOS)
app.on('window-all-closed', () => {
  app.quit();
});

// Explicitly terminate the Node process to inform concurrently to shut down sub-services
app.on('before-quit', () => {
  process.exit(0);
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});