// builder/build.ts
import { initDatabase } from './src/db.js';
import { parseFactbook } from './src/parsers/factbook.js';
import { parseEquipment } from './src/parsers/equipment.js';
import { parseOrbats } from './src/parsers/orbat.js';
import { parseOrganization } from './src/parsers/organization.js';
import { syncMediaAssets } from './src/utils/media-sync.js';
import { generateFlatbufferSchemas } from './src/generators/flatbuffers.js';
import { validateData } from './src/utils/validate-schemas.js';
import { exportAssets } from './src/utils/exporter.js';

function runBuild() {
  console.log('==================================================');
  console.log('🚀 Starting OpenMilData Runtime Database Compilation');
  console.log('==================================================\n');

  const startTime = Date.now();

  // 1. Validate Schemas
  console.log('🔍 Validating data against schemas...');
  validateData();

  // 2. Initialize DB and apply schema.sql
  const db = initDatabase();

  try {
    // 3. Run parsers
    parseFactbook(db);
    parseEquipment(db);
    parseOrganization(db);
    parseOrbats(db);

    // 4. Sync media files
    syncMediaAssets();

    // 5. Generate Flatbuffer Schemas
    generateFlatbufferSchemas();

    // 6. Export assets to targets
    exportAssets();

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