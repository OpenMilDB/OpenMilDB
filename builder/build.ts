// builder/build.ts
import { initDatabase } from './src/db.js';
import { parseFactbook } from './src/parsers/factbook.js';
import { parseEquipment } from './src/parsers/equipment.js';
import { parseOrbats } from './src/parsers/orbat.js';
import { syncMediaAssets } from './src/utils/media-sync.js';

function runBuild() {
  console.log('==================================================');
  console.log('🚀 Starting OpenMilData Runtime Database Compilation');
  console.log('==================================================\n');

  const startTime = Date.now();

  // 1. Initialize DB and apply schema.sql
  const db = initDatabase();

  try {
    // 2. Run parsers
    parseFactbook(db);
    parseEquipment(db);
    parseOrbats(db);

    // 3. Sync media files
    syncMediaAssets();

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`\n==================================================`);
    console.log(`✅ Build Complete in ${elapsed}s! Database ready at dist/openmil.db`);
    console.log(`==================================================`);
  } catch (err) {
    console.error('\n❌ Build failed with errors:', err);
    process.exit(1);
  } finally {
    db.close();
  }
}

runBuild();