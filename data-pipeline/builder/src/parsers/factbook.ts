// builder/src/parsers/factbook.ts
import * as fs from 'fs';
import * as path from 'path';
import Database from 'better-sqlite3';
import { resolveIso3 } from '@shared/iso.js';
import { parseFactbookCoordinates } from '@shared/coordinates.js';

const OPENMILDATA_ROOT = path.join(__dirname, '../../../../external/OpenMilData');
const FACTBOOK_ROOT = path.join(OPENMILDATA_ROOT, 'external/factbook.json');
const TRAINING_ROOT = path.join(OPENMILDATA_ROOT, 'data/factbook-training');
const PROFILES_ROOT = path.join(OPENMILDATA_ROOT, 'data/country-profiles');
const FICTIONAL_PATH = path.join(OPENMILDATA_ROOT, 'data/fictional-entities.json');

const IGNORED_JSON_FILES = new Set([
  'package.json',
  'package-lock.json',
  'categories.json',
  'fields.json',
  'meta.json',
  'tsconfig.json'
]);

const dynamicCodeRegistry = new Map<string, string>();

function normalize(str: string | null | undefined): string {
  if (!str) return '';
  return str.toLowerCase().replace(/[^a-z0-9]/g, '').trim();
}

function cleanFactbookText(rawText: string | null | undefined): string | null {
  if (!rawText || typeof rawText !== 'string') return null;

  const cleaned = rawText
    .replace(/&nbsp;/g, ' ')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned.length > 0 ? cleaned : null;
}

function resolveCountryCode(rawFilename: string, countryData: any): string {
  return resolveIso3(rawFilename, countryData);
}

function getAllJsonFiles(dirPath: string, arrayOfFiles: string[] = []): string[] {
  if (!fs.existsSync(dirPath)) return arrayOfFiles;

  const files = fs.readdirSync(dirPath);

  for (const file of files) {
    const fullPath = path.join(dirPath, file);
    const isDirectory = fs.statSync(fullPath).isDirectory();

    if (isDirectory) {
      if (file.toLowerCase() === 'meta') continue;
      getAllJsonFiles(fullPath, arrayOfFiles);
    } else if (file.endsWith('.json')) {
      const fileName = path.basename(file).toLowerCase();
      if (!IGNORED_JSON_FILES.has(fileName)) {
        arrayOfFiles.push(fullPath);
      }
    }
  }

  return arrayOfFiles;
}

function parseMarkdownMetadata(mdContent: string): {
  coords?: string;
  capital?: string;
  shortName?: string;
  longName?: string;
} {
  const result: ReturnType<typeof parseMarkdownMetadata> = {};

  const coordMatch = mdContent.match(/\*\*Geographic coordinates\*\*\s*<br>\s*([^\n<]+)/i);
  if (coordMatch) result.coords = coordMatch[1].trim();

  const capitalMatch = mdContent.match(/_name_:\s*([^\n<]+)/i);
  if (capitalMatch) result.capital = capitalMatch[1].trim();

  const shortMatch = mdContent.match(/_conventional short form_:\s*([^\n<]+)/i);
  if (shortMatch) result.shortName = shortMatch[1].trim();

  const longMatch = mdContent.match(/_conventional long form_:\s*([^\n<]+)/i);
  if (longMatch) result.longName = longMatch[1].trim();

  return result;
}

export function parseFactbook(db: Database.Database): void {
  // 0. Import Fictional Entities
  if (fs.existsSync(FICTIONAL_PATH)) {
    const fictionalData = JSON.parse(fs.readFileSync(FICTIONAL_PATH, 'utf8'));
    const insertFictional = db.prepare(`
      INSERT OR REPLACE INTO countries (
        iso_code, name, region, capital, is_fictional, json_data, data_source, data_license,
        lat, lon, capital_lat, capital_lon
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    for (const entity of fictionalData.fictional_entities || []) {
      insertFictional.run(
        entity.iso_code,
        entity.name,
        entity.region || null,
        entity.capital || null,
        1,
        entity.json_data || '{}',
        entity.data_source || 'Unknown',
        entity.data_license || 'Unknown',
        entity.lat || null,
        entity.lon || null,
        entity.capital_lat || null,
        entity.capital_lon || null
      );
    }
    console.log(`🎭 Imported ${fictionalData.fictional_entities?.length || 0} fictional entities.`);
  }

  if (!fs.existsSync(FACTBOOK_ROOT)) {
    console.warn(`⚠ Factbook directory not found at ${FACTBOOK_ROOT}. Skipping Factbook import.`);
    return;
  }

  console.log('📦 Scanning Factbook directory trees...');
  const jsonFiles = getAllJsonFiles(FACTBOOK_ROOT);
  
  if (fs.existsSync(TRAINING_ROOT)) {
    console.log(`📦 Adding training data from ${TRAINING_ROOT}...`);
    getAllJsonFiles(TRAINING_ROOT, jsonFiles);
  }

  if (jsonFiles.length === 0) {
    console.warn('⚠ No valid JSON files found inside external/openfactbook.');
    return;
  }

  console.log(`🔍 Found ${jsonFiles.length} Factbook JSON file(s). Pre-indexing registry...`);

  // Index maps for matching Markdown profiles to ISO codes
  const profileMap = new Map<string, string>(); // iso_code -> mdContent
  const coordMap = new Map<string, string>();   // normalized coords -> iso_code
  const capitalMap = new Map<string, string>(); // normalized capital -> iso_code
  const nameMap = new Map<string, string>();    // normalized name -> iso_code

  // Cache processed JSON payloads before database insertion
  const countryPayloads: Array<{
    isoCode: string;
    rawFileName: string;
    name: string;
    region: string | null;
    capital: string | null;
    capitalCoords: { lat: number; lon: number } | null;
    rawCoords: string | undefined;
    parsedCoords: { lat: number; lon: number } | null;
    branches: string | null;
    expenditures: string | null;
    strength: string | null;
    rawContent: string;
    isFictional: number;
  }> = [];

  for (const filePath of jsonFiles) {
    try {
      const isFictional = filePath.includes('factbook-training') ? 1 : 0;
      const rawContent = fs.readFileSync(filePath, 'utf8');
      const countryData = JSON.parse(rawContent);

      if (!countryData['Government'] && !countryData['Geography'] && !countryData['Introduction']) {
        continue;
      }

      const rawFileName = path.basename(filePath, '.json').toLowerCase();
      const isoCode = resolveCountryCode(rawFileName, countryData);

      const rawName =
        countryData['Government']?.['Country name']?.['conventional short form']?.text ||
        countryData['Government']?.['Country name']?.['conventional long form']?.text ||
        countryData['Name'] ||
        isoCode;
      const name = cleanFactbookText(rawName) || isoCode;
      const longName = cleanFactbookText(countryData['Government']?.['Country name']?.['conventional long form']?.text);

      const region = cleanFactbookText(countryData['Geography']?.['Map references']?.text);
      const capital = cleanFactbookText(countryData['Government']?.['Capital']?.['name']?.text);
      const rawCapitalCoords = countryData['Government']?.['Capital']?.['geographic coordinates']?.text;
      const capitalCoords = parseFactbookCoordinates(rawCapitalCoords);

      const rawCoords = countryData['Geography']?.['Geographic coordinates']?.text;
      const parsedCoords = parseFactbookCoordinates(rawCoords);

      const militarySec = countryData['Military and Security'];
      const branches = cleanFactbookText(militarySec?.['Military and security forces']?.text);

      // Extract the most recent expenditure entry if the standard text field is missing
      let expenditures = cleanFactbookText(militarySec?.['Military expenditures']?.text);
      if (!expenditures && militarySec?.['Military expenditures']) {
        const keys = Object.keys(militarySec['Military expenditures']);
        const mostRecentKey = keys.filter(k => k.includes('20')).sort().reverse()[0];
        if (mostRecentKey) {
          expenditures = cleanFactbookText(militarySec['Military expenditures'][mostRecentKey]?.text);
        }
      }

      const strength = cleanFactbookText(militarySec?.['Military and security service personnel strengths']?.text);

      // Populate lookup maps for Markdown file matching
      if (rawCoords) coordMap.set(normalize(rawCoords), isoCode);
      if (capital) capitalMap.set(normalize(capital), isoCode);
      if (name) nameMap.set(normalize(name), isoCode);
      if (longName) nameMap.set(normalize(longName), isoCode);
      nameMap.set(normalize(rawFileName), isoCode);

      countryPayloads.push({
        isoCode,
        rawFileName,
        name,
        region,
        capital,
        capitalCoords,
        rawCoords,
        parsedCoords,
        branches,
        expenditures,
        strength,
        rawContent,
        isFictional
      });
    } catch (err) {
      console.error(`❌ Error scanning JSON file ${filePath}:`, err);
    }
  }

  // Read and match country-profiles Markdown files
  if (fs.existsSync(PROFILES_ROOT)) {
    console.log('📖 Scanning Country Profiles Markdown directory...');
    const mdFiles = fs.readdirSync(PROFILES_ROOT).filter(f => f.endsWith('.md'));

    for (const file of mdFiles) {
      const fullPath = path.join(PROFILES_ROOT, file);
      const mdContent = fs.readFileSync(fullPath, 'utf8');
      const mdMeta = parseMarkdownMetadata(mdContent);

      let matchedIso: string | undefined;

      // Tier 1: Match by Geographic Coordinates
      if (mdMeta.coords) matchedIso = coordMap.get(normalize(mdMeta.coords));

      // Tier 2: Match by Capital City
      if (!matchedIso && mdMeta.capital) matchedIso = capitalMap.get(normalize(mdMeta.capital));

      // Tier 3: Match by Conventional Short/Long Name
      if (!matchedIso && mdMeta.shortName) matchedIso = nameMap.get(normalize(mdMeta.shortName));
      if (!matchedIso && mdMeta.longName) matchedIso = nameMap.get(normalize(mdMeta.longName));

      // Tier 4: Match by Filename
      if (!matchedIso) matchedIso = nameMap.get(normalize(path.basename(file, '.md')));

      if (matchedIso) {
        profileMap.set(matchedIso, mdContent);
      } else {
        console.warn(`⚠️ Could not match Markdown profile: ${file}`);
      }
    }
  }

  // Insert combined records into SQLite
  const insertStmt = db.prepare(`
    INSERT OR REPLACE INTO countries (
      iso_code, name, region, capital, capital_lat, capital_lon, lat, lon, flag_path,
      military_branches, military_expenditures, personnel_strength,
      profile_md, json_data, data_source, data_license, classification,
      is_fictional
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?
    )
  `);

  let importedCount = 0;

  const insertMany = db.transaction(() => {
    for (const country of countryPayloads) {
      const flagPath = `media/flags/${country.rawFileName}.png`;
      const profileMd = profileMap.get(country.isoCode) || null;

      insertStmt.run(
        country.isoCode,
        country.name,
        country.region,
        country.capital,
        country.capitalCoords?.lat ?? null,
        country.capitalCoords?.lon ?? null,
        country.parsedCoords?.lat ?? null,
        country.parsedCoords?.lon ?? null,
        flagPath,
        country.branches,
        country.expenditures,
        country.strength,
        profileMd,
        country.rawContent,
        'CIA World Factbook / OpenFactbook JSON',
        'CC0',
        'UNCLASSIFIED',
        country.isFictional
      );

      importedCount++;
    }
  });

  insertMany();
  console.log(`✅ Successfully imported/updated ${importedCount} country records into openmil.db.`);
}

// builder/src/utils/iso.ts
// ... (implementation)
