// OpenMilData/builder/src/utils/media-sync.ts
import * as fs from 'fs';
import * as path from 'path';

const DIST_MEDIA_DIR = path.join(__dirname, '../../../dist/media');

export function syncMediaAssets(): void {
  const flagsOutputDir = path.join(DIST_MEDIA_DIR, 'flags');
  fs.mkdirSync(flagsOutputDir, { recursive: true });

  // Optional: Copy flags from submodule/source assets to dist/media/flags
  // Replace this path with your specific flag source folder inside external/openfactbook if available
  const flagSourceDir = path.join(__dirname, '../../../../external/OpenMilData/external/factbook.json/images/flags');

  if (fs.existsSync(flagSourceDir)) {
    const files = fs.readdirSync(flagSourceDir);
    for (const file of files) {
      fs.copyFileSync(
        path.join(flagSourceDir, file),
        path.join(flagsOutputDir, file)
      );
    }
    console.log(`✔ Synced ${files.length} flag images to dist/media/flags.`);
  } else {
    console.log('⚠ Flag source directory not found; skipping image copy step.');
  }
}