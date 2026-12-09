// builder/src/utils/exporter.ts
import * as fs from 'fs';
import * as path from 'path';

interface ExportTarget {
  name: string;
  path: string;
  types: string[];
}

interface ExportConfig {
  targets: ExportTarget[];
}

export function exportAssets(): void {
  const configPath = path.join(__dirname, '../../../builder-config.json');
  if (!fs.existsSync(configPath)) {
    console.warn('⚠ No builder-config.json found. Skipping asset export.');
    return;
  }

  const config: ExportConfig = JSON.parse(fs.readFileSync(configPath, 'utf8')).export;
  const distDir = path.join(__dirname, '../../../dist');

  console.log('📦 Starting asset export to targets...');

  for (const target of config.targets) {
    const targetPath = path.resolve(__dirname, '../../../', target.path);
    
    if (!fs.existsSync(targetPath)) {
      console.warn(`  ⚠ Target path does not exist: ${targetPath}. Skipping ${target.name}.`);
      continue;
    }

    console.log(`  -> Exporting to ${target.name} (${targetPath})`);

    if (target.types.includes('db')) {
      const dbSrc = path.join(distDir, 'openmil.db');
      const schemaSrc = path.join(__dirname, '../../schema.sql');
      const docSrc = path.join(__dirname, '../../../../docs/design/data-pipeline/DATABASE_SCHEMA.md');

      if (fs.existsSync(dbSrc)) {
        const dbDest = path.join(targetPath, 'openmil.db');
        fs.copyFileSync(dbSrc, dbDest);
        console.log(`    [DB] Copied openmil.db`);

        // Also copy documentation and schema for transparency
        fs.copyFileSync(schemaSrc, path.join(targetPath, 'schema.sql'));
        fs.copyFileSync(docSrc, path.join(targetPath, 'DATABASE_SCHEMA.md'));
        console.log(`    [DOCS] Copied schema.sql and DATABASE_SCHEMA.md`);
      }
    }

    if (target.types.includes('fbs')) {
      const fbsSrcDir = path.join(distDir, 'schemas/fbs');
      const fbsDestDir = path.join(targetPath, 'fbs');
      
      if (fs.existsSync(fbsSrcDir)) {
        if (!fs.existsSync(fbsDestDir)) {
          fs.mkdirSync(fbsDestDir, { recursive: true });
        }
        
        const files = fs.readdirSync(fbsSrcDir).filter(f => f.endsWith('.fbs'));
        for (const file of files) {
          fs.copyFileSync(path.join(fbsSrcDir, file), path.join(fbsDestDir, file));
        }
        console.log(`    [FBS] Copied ${files.length} schema files`);
      }
    }
  }
}
