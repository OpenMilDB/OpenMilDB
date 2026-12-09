// builder/src/utils/validate-schemas.ts
import Ajv, { ValidateFunction } from 'ajv';
import * as fs from 'fs';
import * as path from 'path';

const ajv = new Ajv({ allErrors: true });

const OPENMILDATA_ROOT = path.join(__dirname, '../../../../external/OpenMilData');
const SCHEMAS_DIR = path.join(OPENMILDATA_ROOT, 'schemas');

let schemas: Record<string, ValidateFunction> = {};

function loadSchemas() {
  if (Object.keys(schemas).length > 0) return;
  
  if (!fs.existsSync(SCHEMAS_DIR)) {
    console.warn(`⚠ Schemas directory not found at ${SCHEMAS_DIR}. Skipping validation.`);
    return;
  }
  
  const schemaFiles = fs.readdirSync(SCHEMAS_DIR).filter(f => f.endsWith('.schema.json'));
  const schemaObjects: any[] = [];
  
  // First pass: load all schema objects
  for (const file of schemaFiles) {
    const schemaContent = JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, file), 'utf8'));
    // Use the exact filename as the ID so references like "common.schema.json#/..." work
    schemaContent.$id = file;
    schemaObjects.push(schemaContent);
  }
  
  // Add all schemas to ajv so they can reference each other
  ajv.addSchema(schemaObjects);

  // Second pass: compile them into the schemas record
  for (const file of schemaFiles) {
    const schemaName = file.replace('.schema.json', '');
    schemas[schemaName] = ajv.getSchema(file)!;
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
  const EQUIPMENT_DIR = path.join(OPENMILDATA_ROOT, 'data/equipment');
  if (!fs.existsSync(EQUIPMENT_DIR)) {
    console.warn(`⚠ Equipment directory not found at ${EQUIPMENT_DIR}. Skipping data validation.`);
    return;
  }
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
