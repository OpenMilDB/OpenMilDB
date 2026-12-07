// builder/src/utils/validate-schemas.ts
import Ajv from 'ajv';
import * as fs from 'fs';
import * as path from 'path';

const ajv = new Ajv();

const SCHEMAS_DIR = path.join(__dirname, '../../../data/schemas');
const DATA_DIR = path.join(__dirname, '../../../data/equipment');

export function validateData() {
  const schemaFiles = fs.readdirSync(SCHEMAS_DIR).filter(f => f.endsWith('.schema.json'));
  const schemas: Record<string, any> = {};

  for (const file of schemaFiles) {
    const schemaName = file.replace('.schema.json', '');
    const schemaContent = JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, file), 'utf8'));
    schemas[schemaName] = ajv.compile(schemaContent);
    console.log(`Loaded schema: ${schemaName}`);
  }

  const dataFiles = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json'));
  
  for (const file of dataFiles) {
    const content = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
    
    // This is a simplified validation logic. 
    // In a real scenario, we'd traverse the JSON and validate sub-objects against specific schemas.
    if (content.platforms) {
      for (const platform of content.platforms) {
        if (platform.specs?.signatures && schemas.signatures) {
          const valid = schemas.signatures(platform.specs.signatures);
          if (!valid) {
            console.error(`❌ Validation failed for platform ${platform.id} signatures:`, schemas.signatures.errors);
          }
        }
      }
    }
  }
}

if (require.main === module) {
  validateData();
}
