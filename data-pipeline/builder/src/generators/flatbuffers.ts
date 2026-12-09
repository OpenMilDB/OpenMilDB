// builder/src/generators/flatbuffers.ts
import * as fs from 'fs';
import * as path from 'path';

/**
 * Flatbuffers (.fbs) Schema Generator
 * 
 * Generates .fbs files based on the JSON schemas in data/schemas/.
 */

const OPENMILDATA_ROOT = path.join(__dirname, '../../../../external/OpenMilData');
const SCHEMAS_DIR = path.join(OPENMILDATA_ROOT, 'schemas');
const OUTPUT_DIR = path.join(__dirname, '../../../dist/schemas/fbs');

export function generateFlatbufferSchemas(): void {
  console.log('🚧 Flatbuffer schema generator: Scanning specs for .fbs generation...');

  if (!fs.existsSync(SCHEMAS_DIR)) {
    console.error(`❌ Schemas directory not found: ${SCHEMAS_DIR}`);
    return;
  }

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const schemaFiles = fs.readdirSync(SCHEMAS_DIR).filter(f => f.endsWith('.schema.json'));

  for (const file of schemaFiles) {
    const schemaName = file.replace('.schema.json', '');
    const schemaContent = JSON.parse(fs.readFileSync(path.join(SCHEMAS_DIR, file), 'utf8'));
    
    const fbsContent = generateFbs(schemaName, schemaContent);
    const outputPath = path.join(OUTPUT_DIR, `${schemaName}.fbs`);
    fs.writeFileSync(outputPath, fbsContent);
    console.log(`  - Generated ${schemaName}.fbs`);
  }
}

function generateFbs(name: string, schema: any): string {
  const className = name.charAt(0).toUpperCase() + name.slice(1);
  let fields = '';

  if (schema.properties) {
    for (const [propName, propDetails] of Object.entries<any>(schema.properties)) {
      const fbsType = mapJsonTypeToFbs(propDetails);
      fields += `  ${propName}:${fbsType};\n`;
    }
  }

  return `namespace OpenMil.Specs;

table ${className} {
${fields}}

root_type ${className};
`;
}

function mapJsonTypeToFbs(details: any): string {
  if (details.type === 'number') return 'float';
  if (details.type === 'integer') return 'int';
  if (details.type === 'boolean') return 'bool';
  if (details.type === 'string') return 'string';
  if (details.type === 'object') {
      // For nested objects, we'd ideally generate another table or use a struct
      // Simplified for now
      return 'string'; 
  }
  return 'string';
}
