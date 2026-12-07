// builder/src/utils/validate-schemas.ts
import Ajv, { ValidateFunction } from 'ajv';
import * as fs from 'fs';
import * as path from 'path';

const ajv = new Ajv({ allErrors: true });

const SCHEMAS_DIR = path.join(__dirname, '../../../data/schemas');

let schemas: Record<string, ValidateFunction> = {};

function loadSchemas() {
  if (Object.keys(schemas).length > 0) return;
  
  const schemaFiles = fs.readdirSync(SCHEMAS_DIR).filter(f => f.endsWith('.schema.json'));
  for (const file of schemaFiles) {
    const schemaName = file.replace('.schema.json', '');
    const schemaContent = JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, file), 'utf8'));
    schemas[schemaName] = ajv.compile(schemaContent);
  }
}

export function validateAgainstSchema(schemaName: string, data: any): { valid: boolean, errors?: any } {
  loadSchemas();
  const validate = schemas[schemaName];
  if (!validate) {
    throw new Error(`Schema ${schemaName} not found`);
  }
  const valid = validate(data);
  return { valid: !!valid, errors: validate.errors };
}

export function validateData() {
  loadSchemas();
  const EQUIPMENT_DIR = path.join(__dirname, '../../../data/equipment');
  const dataFiles = fs.readdirSync(EQUIPMENT_DIR).filter(f => f.endsWith('.json'));
  
  let totalErrors = 0;

  for (const file of dataFiles) {
    const content = JSON.parse(fs.readFileSync(path.join(EQUIPMENT_DIR, file), 'utf8'));
    
    const platforms = content.platforms || [];
    for (const platform of platforms) {
      if (platform.specs?.signatures) {
        const { valid, errors } = validateAgainstSchema('signatures', platform.specs.signatures);
        if (!valid) {
          console.error(`❌ Validation failed for platform ${platform.id} signatures:`, errors);
          totalErrors++;
        }
      }
      if (platform.specs?.kinematics) {
        const { valid, errors } = validateAgainstSchema('kinematics', platform.specs.kinematics);
        if (!valid) {
          console.error(`❌ Validation failed for platform ${platform.id} kinematics:`, errors);
          totalErrors++;
        }
      }
    }

    const munitions = content.munitions || [];
    for (const mun of munitions) {
      if (mun.specs?.kinematics) {
        const { valid, errors } = validateAgainstSchema('kinematics', mun.specs.kinematics);
        if (!valid) {
          console.error(`❌ Validation failed for munition ${mun.id} kinematics:`, errors);
          totalErrors++;
        }
      }
      if (mun.specs?.lethality) {
        const { valid, errors } = validateAgainstSchema('lethality', mun.specs.lethality);
        if (!valid) {
          console.error(`❌ Validation failed for munition ${mun.id} lethality:`, errors);
          totalErrors++;
        }
      }
    }

    const components = content.components || [];
    for (const comp of components) {
      if (comp.type === 'RADAR' || comp.type === 'SENSOR') {
        // Some components might have sensor specs
        if (comp.specs?.sensor) {
          const { valid, errors } = validateAgainstSchema('sensor', comp.specs.sensor);
          if (!valid) {
            console.error(`❌ Validation failed for component ${comp.id} sensor:`, errors);
            totalErrors++;
          }
        }
      }
    }
  }

  if (totalErrors > 0) {
    throw new Error(`Data validation failed with ${totalErrors} errors.`);
  }
}

if (require.main === module) {
  validateData();
}
