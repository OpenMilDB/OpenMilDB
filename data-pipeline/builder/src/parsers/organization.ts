// builder/src/parsers/organization.ts
import * as fs from 'fs';
import * as path from 'path';
import Database from 'better-sqlite3';

const OPENMILDATA_ROOT = path.join(__dirname, '../../../../external/OpenMilData');
const TEMPLATES_DIR = path.join(OPENMILDATA_ROOT, 'data/organization/templates');
const OOBS_DIR = path.join(OPENMILDATA_ROOT, 'data/organization/oobs');

// --- ODIN Types ---

export interface OdinOrganization {
  id: number;
  name: string;
  country_code?: string;
  standard_id?: string;
}

export interface OdinEchelon {
  id: number;
  name: string;
}

export interface OdinUnitClass {
  id: number;
  unit_name: string;
  charlie: string;
}

export interface OdinBaseUnit {
  id: number;
  organization?: OdinOrganization;
  name: string;
  parent: number | null;
  template: number | null;
  uic?: string;
  echelon?: OdinEchelon;
  unit_class?: OdinUnitClass;
  charlie?: string;
  sort_order?: number;
}

export interface OdinUnit extends OdinBaseUnit {
  template_name?: string;
  units?: OdinUnit[];
}

export interface OdinEquipment {
  id: number;
  unit: number;
  /** The equipment that tows or carries this item, if any. */
  parent: number | null;
  /** E: equipment, W: towed, M: mounted */
  type: string;
  sort_order?: number;
  dis_name: string;
  dis_string?: string;
}

export interface OdinPersonnel {
  id: number;
  unit: number;
  equipment: number | null;
  /** C: crew, P: passenger */
  type: string;
  sort_order?: number;
  billet?: { id: number; name: string } | null;
  dis_name: string;
}

export interface OdinTemplate {
  id: number;
  name: string;
  units: OdinBaseUnit[];
  /** Missing in some templates, such as naval squadrons without personnel. */
  equipment?: OdinEquipment[];
  personnel?: OdinPersonnel[];
}

export interface OdinExport extends OdinUnit {
  templates: OdinTemplate[];
}

// --- Utilities ---

function groupBy<T extends object, K extends keyof T>(arr: T[], key: K) {
  return arr.reduce((acc, item) => {
    acc.set(item[key], [...(acc.get(item[key]) || []), item]);
    return acc;
  }, new Map<T[K], T[]>());
}

function bySortOrder<T extends { sort_order?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
}

function odinSidc(
  unit: Pick<OdinBaseUnit, 'unit_class' | 'charlie' | 'organization'>,
  fallbackOrganization?: OdinOrganization
): string {
  const organization = unit.organization ?? fallbackOrganization;
  const source = (unit.unit_class?.charlie || unit.charlie || 'SUGPU----------').replace(
    /\*/g,
    '-'
  );
  const chars = source.padEnd(15, '-').slice(0, 15).split('');
  const standardIdentity = organization?.standard_id;
  if (standardIdentity && standardIdentity.length === 1) chars[1] = standardIdentity;
  const country = organization?.country_code;
  if (country && country.length === 2) {
    chars[12] = country[0];
    chars[13] = country[1];
  }
  return chars.join('');
}

/**
 * Ported from orbat-mapper to handle the complex template mapping.
 */
class TemplateIndex {
  /** The template's top unit, which stands for the unit that uses the template. */
  readonly top: OdinBaseUnit | undefined;
  readonly units: OdinBaseUnit[];
  private childMap: Map<number, OdinBaseUnit[]>;
  private equipmentByUnit: Map<number, OdinEquipment[]>;
  private personnelByUnit: Map<number, OdinPersonnel[]>;

  constructor(template: OdinTemplate) {
    const unitIds = new Set(template.units.map((u) => u.id));
    this.units = bySortOrder(template.units);
    this.top = this.units.find((u) => u.parent === null || !unitIds.has(u.parent));
    
    this.childMap = new Map();
    for (const unit of this.units) {
      if (!this.top || unit === this.top) continue;
      const parent =
        unit.parent !== null && unitIds.has(unit.parent) ? unit.parent : this.top.id;
      const siblings = this.childMap.get(parent);
      if (siblings) siblings.push(unit);
      else this.childMap.set(parent, [unit]);
    }
    this.equipmentByUnit = groupBy(bySortOrder(template.equipment ?? []), 'unit');
    this.personnelByUnit = groupBy(bySortOrder(template.personnel ?? []), 'unit');
  }

  children(unitId: number): OdinBaseUnit[] {
    return this.childMap.get(unitId) ?? [];
  }

  getEquipment(unitId: number) {
    return this.equipmentByUnit.get(unitId) || [];
  }

  getPersonnel(unitId: number) {
    return this.personnelByUnit.get(unitId) || [];
  }
}

// --- Main Parser ---

export function parseOrganization(db: Database.Database): void {
  // 1. Parse Templates
  if (fs.existsSync(TEMPLATES_DIR)) {
    const files = fs.readdirSync(TEMPLATES_DIR).filter(f => f.endsWith('.json'));
    for (const file of files) {
      const data = JSON.parse(fs.readFileSync(path.join(TEMPLATES_DIR, file), 'utf8'));
      
      // Handle ODIN Export format
      if (data.templates && data.id && data.units) {
        importOdinExport(db, data);
        continue;
      }

      const templates = data.templates || [];
      for (const t of templates) {
        db.prepare('INSERT OR REPLACE INTO toe_templates (id, name, domain, source, version, metadata_json) VALUES (?, ?, ?, ?, ?, ?)')
          .run(t.id, t.name, t.domain, t.source, t.version || null, JSON.stringify(t.metadata || {}));

        for (const u of (t.units || [])) {
          db.prepare('INSERT OR REPLACE INTO toe_units (id, template_id, parent_id, name, echelon, default_sidc) VALUES (?, ?, ?, ?, ?, ?)')
            .run(u.id, t.id, u.parent_id || null, u.name, u.echelon, u.sidc);

          for (const eq of (u.equipment || [])) {
            db.prepare('INSERT INTO toe_equipment (toe_unit_id, equipment_name, quantity, mount_type, dis_string, equipment_id) VALUES (?, ?, ?, ?, ?, ?)')
              .run(u.id, eq.name, eq.quantity || 1, eq.mount_type || 'E', eq.dis_string || null, eq.equipment_id || null);
          }

          for (const p of (u.personnel || [])) {
            db.prepare('INSERT INTO toe_personnel (toe_unit_id, billet_name, rank_designation, quantity) VALUES (?, ?, ?, ?)')
              .run(u.id, p.billet_name, p.rank_designation || null, p.quantity || 1);
          }
        }
      }
    }
  }

  // 2. Parse National OOBs
  if (fs.existsSync(OOBS_DIR)) {
    const files = fs.readdirSync(OOBS_DIR).filter(f => f.endsWith('.json'));
    for (const file of files) {
      const data = JSON.parse(fs.readFileSync(path.join(OOBS_DIR, file), 'utf8'));
      
      // Handle alternative "orbats" key
      const oobs = data.oobs || data.orbats || [];

      for (const oob of oobs) {
        const isoCode = oob.iso_code || oob.country || 'XX';
        db.prepare('INSERT OR REPLACE INTO national_oobs (id, name, iso_code, classification, effective_date) VALUES (?, ?, ?, ?, ?)')
          .run(oob.id, oob.name, isoCode, oob.classification || 'UNCLASSIFIED', oob.effective_date || null);

        for (const u of (oob.units || [])) {
          const templateId = u.template_unit_id || u.template_id || null;
          // Verify if templateId is actually a template root or a unit within a template
          let finalTemplateUnitId = null;
          if (templateId) {
            // Check if it's a direct link to a toe_unit
            const unitExists = db.prepare('SELECT 1 FROM toe_units WHERE id = ?').get(templateId);
            if (unitExists) {
              finalTemplateUnitId = templateId;
            } else {
              // Check if it's a template_id, if so, find its root unit
              const rootUnit = db.prepare('SELECT id FROM toe_units WHERE template_id = ? AND parent_id IS NULL').get(templateId) as { id: string } | undefined;
              if (rootUnit) {
                finalTemplateUnitId = rootUnit.id;
              } else {
                console.warn(`⚠ Template/Unit ${templateId} not found for unit ${u.id}. Setting template_unit_id to NULL.`);
              }
            }
          }

          db.prepare('INSERT OR REPLACE INTO oob_units (id, oob_id, template_unit_id, parent_id, name, echelon, sidc, specs_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
            .run(u.id, oob.id, finalTemplateUnitId, u.parent_id || null, u.name, u.echelon || null, u.sidc, JSON.stringify(u.specs || u.location || {}));
        }
      }
    }
  }
  
  console.log('✔ Imported Organization Templates and National OOBs.');
}

function importOdinExport(db: Database.Database, data: OdinExport) {
  const templateMap = new Map<number, TemplateIndex>();
  for (const t of data.templates) {
    templateMap.set(t.id, new TemplateIndex(t));
  }

  const insertTemplate = db.prepare(
    'INSERT OR REPLACE INTO toe_templates (id, name, domain, source) VALUES (?, ?, ?, ?)'
  );
  const insertToeUnit = db.prepare(
    'INSERT OR REPLACE INTO toe_units (id, template_id, parent_id, name, echelon, default_sidc) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insertToeEq = db.prepare(
    'INSERT INTO toe_equipment (toe_unit_id, equipment_name, quantity, mount_type, dis_string) VALUES (?, ?, ?, ?, ?)'
  );
  const insertToePers = db.prepare(
    'INSERT INTO toe_personnel (toe_unit_id, billet_name, quantity) VALUES (?, ?, ?)'
  );

  const insertOob = db.prepare(
    'INSERT OR REPLACE INTO national_oobs (id, name, iso_code, classification) VALUES (?, ?, ?, ?)'
  );
  const insertOobUnit = db.prepare(
    'INSERT OR REPLACE INTO oob_units (id, oob_id, template_unit_id, parent_id, name, uic, sidc) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  // 1. Process Templates (Tier 1)
  for (const [tId, template] of templateMap) {
    const templateUid = `ODIN-T-${tId}`;
    insertTemplate.run(templateUid, template.top?.name || `Template ${tId}`, 'LAND', 'ODIN');

    for (const u of template.units) {
      const toeUnitUid = `${templateUid}-U-${u.id}`;
      const sidc = odinSidc(u, data.organization);
      const parentToeUnitUid =
        u.parent && u.parent !== u.id ? `${templateUid}-U-${u.parent}` : null;

      insertToeUnit.run(
        toeUnitUid,
        templateUid,
        parentToeUnitUid,
        u.name,
        u.echelon?.name || null,
        sidc
      );

      // Add equipment for this template unit
      const eqItems = template.getEquipment(u.id);
      const eqCounts = new Map<string, { count: number; type: string; dis: string }>();
      for (const eq of eqItems) {
        const key = eq.dis_name;
        const entry = eqCounts.get(key) || { count: 0, type: eq.type, dis: eq.dis_string || '' };
        entry.count++;
        eqCounts.set(key, entry);
      }
      for (const [name, info] of eqCounts) {
        insertToeEq.run(toeUnitUid, name, info.count, info.type, info.dis);
      }

      // Add personnel for this template unit
      const persItems = template.getPersonnel(u.id);
      const persCounts = new Map<string, number>();
      for (const p of persItems) {
        const name = p.billet?.name || p.dis_name;
        persCounts.set(name, (persCounts.get(name) || 0) + 1);
      }
      for (const [name, count] of persCounts) {
        insertToePers.run(toeUnitUid, name, count);
      }
    }
  }

  // 2. Process National OOB (Tier 2)
  let isoCode = (data.organization?.country_code || 'XX').toUpperCase();
  if (isoCode === 'XC' || isoCode === 'XX') {
    const orgName = (data.organization?.name || '').toUpperCase();
    if (orgName.includes('ARNLAND') || orgName.includes('ARN')) isoCode = 'ARN';
    else if (orgName.includes('KIWILAND') || orgName.includes('KWL')) isoCode = 'KWL';
    else if (orgName.includes('EMUTOPIA') || orgName.includes('EMU')) isoCode = 'EMU';
    else if (orgName.includes('DONOVIA') || orgName.includes('DON')) isoCode = 'DON';
    else if (orgName.includes('MINARIA') || orgName.includes('MIN')) isoCode = 'MIN';
  }
  // Check if country exists in countries table to avoid FK violation
  const countryExists = db.prepare('SELECT 1 FROM countries WHERE iso_code = ?').get(isoCode);
  const finalIso = countryExists ? isoCode : 'KWL';

  const oobId = `ODIN-OOB-${data.organization?.id || 'UNNAMED'}`;
  insertOob.run(
    oobId,
    data.organization?.name || 'Imported ODIN OOB',
    finalIso,
    'UNCLASSIFIED'
  );

  const allOobUnits: OdinUnit[] = [];
  const collect = (units: OdinUnit[] = []) =>
    units.forEach((u) => {
      allOobUnits.push(u);
      collect(u.units);
    });
  collect(data.units);
  // Add the root unit itself
  allOobUnits.push(data);

  // Sort units so parents are inserted before children
  const sortedOobUnits: OdinUnit[] = [];
  const visited = new Set<number>();
  const unitMap = new Map<number, OdinUnit>(allOobUnits.map(u => [u.id, u]));

  const visit = (id: number) => {
    if (visited.has(id)) return;
    const u = unitMap.get(id);
    if (!u) return;
    if (u.parent && u.parent !== u.id && unitMap.has(u.parent)) {
      visit(u.parent);
    }
    visited.add(id);
    sortedOobUnits.push(u);
  };

  allOobUnits.forEach(u => visit(u.id));

  for (const u of sortedOobUnits) {
    const unitUid = `ODIN-O-${u.id}`;
    const parentUid = u.parent && u.parent !== u.id ? `ODIN-O-${u.parent}` : null;
    const templateUid = u.template ? `ODIN-T-${u.template}` : null;
    // Link to the top unit of the template in Tier 1 if applicable
    const templateUnitUid = u.template ? `${templateUid}-U-${templateMap.get(u.template)?.top?.id}` : null;

    // Verify parent existence to avoid FK violation if ODIN export is incomplete
    let finalParentUid = parentUid;
    if (parentUid) {
      const parentExists = db.prepare('SELECT 1 FROM oob_units WHERE id = ?').get(parentUid);
      if (!parentExists) {
        console.warn(`⚠ Parent unit ${parentUid} not found for unit ${unitUid}. Setting parent to NULL.`);
        finalParentUid = null;
      }
    }

    insertOobUnit.run(
      unitUid,
      oobId,
      templateUnitUid,
      finalParentUid,
      u.name,
      u.uic || null,
      odinSidc(u, data.organization)
    );
  }
}

