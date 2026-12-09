// builder/src/utils/iso.ts

/**
 * Mapping of CIA FIPS 10-4 / GEC codes (used as filenames) to ISO 3166-1 alpha-3 codes.
 */
const FIPS_TO_ISO3: Record<string, string> = {
  af: 'AFG', al: 'ALB', ag: 'DZA', an: 'AND', ao: 'AGO', av: 'AIA', ay: 'ATA', ac: 'ATG', ar: 'ARG', am: 'ARM',
  aa: 'ABW', at: 'AUS', au: 'AUT', aj: 'AZE', bf: 'BHS', ba: 'BHR', bg: 'BGD', bb: 'BRB', bo: 'BLR', be: 'BEL',
  bh: 'BLZ', bn: 'BEN', bd: 'BMU', bt: 'BTN', bl: 'BOL', bk: 'BIH', bc: 'BWA', bv: 'BVT', br: 'BRA', io: 'IOT',
  vi: 'VGB', bx: 'BRN', bu: 'BGR', uv: 'BFA', bm: 'MMR', by: 'BDI', cb: 'CPV', cm: 'CMR', ca: 'CAN', cj: 'CYM',
  ct: 'CAF', cd: 'TCD', ci: 'CHL', ch: 'CHN', kt: 'CXR', ck: 'CCK', co: 'COL', cn: 'COM', cg: 'COD', cf: 'COG',
  cw: 'COK', cs: 'CRI', iv: 'CIV', hr: 'HRV', cu: 'CUB', uc: 'CUW', cy: 'CYP', ez: 'CZE', da: 'DNK', dj: 'DJI',
  do: 'DMA', dr: 'DOM', ec: 'ECU', eg: 'EGY', es: 'SLV', ek: 'GNQ', er: 'ERI', en: 'EST', et: 'ETH', eu: 'REU',
  fk: 'FLK', fo: 'FRO', fj: 'FJI', fi: 'FIN', fr: 'FRA', fp: 'PYF', fs: 'ATF', ga: 'GAB', gz: 'PSE', gb: 'GMB',
  gg: 'GEO', gm: 'DEU', gh: 'GHA', gi: 'GIB', gr: 'GRC', gl: 'GRL', gj: 'GRD', gp: 'GLP', gq: 'GUM', gt: 'GTM',
  gk: 'GGY', gv: 'GIN', pu: 'GNB', gy: 'GUY', ha: 'HTI', hm: 'HMD', ho: 'HND', hk: 'HKG', hu: 'HUN', ic: 'ISL',
  in: 'IND', id: 'IDN', ir: 'IRN', iz: 'IRQ', ei: 'IRL', im: 'IMN', is: 'ISR', it: 'ITA', jm: 'JAM', jn: 'SJM',
  ja: 'JPN', je: 'JEY', jo: 'JOR', kz: 'KAZ', ke: 'KEN', kr: 'KIR', kn: 'PRK', ks: 'KOR', kv: 'KOS', ku: 'KWT',
  kg: 'KGZ', la: 'LAO', lg: 'LVA', le: 'LBN', lt: 'LSO', li: 'LBR', ly: 'LBY', ls: 'LIE', lh: 'LTU', lu: 'LUX',
  mc: 'MAC', mk: 'MKD', ma: 'MDG', mi: 'MWI', my: 'MYS', mv: 'MDV', ml: 'MLI', mt: 'MLT', rm: 'MHL', mb: 'MTQ',
  mr: 'MRT', mp: 'MUS', mf: 'MYT', mx: 'MEX', fm: 'FSM', md: 'MDA', mn: 'MCO', mg: 'MNG', mj: 'MNE', mh: 'MSR',
  mo: 'MAR', mz: 'MOZ', wa: 'NAM', nr: 'NRU', np: 'NPL', nl: 'NLD', nc: 'NCL', nz: 'NZL', nu: 'NIC', ng: 'NER',
  ni: 'NGA', ne: 'NIU', nf: 'NFK', cq: 'MNP', no: 'NOR', mu: 'OMN', pk: 'PAK', ps: 'PLW', pm: 'PAN', pp: 'PNG',
  pa: 'PRY', pe: 'PER', rp: 'PHL', pc: 'PCN', pl: 'POL', po: 'PRT', rq: 'PRI', qa: 'QAT', ro: 'ROU', rs: 'RUS',
  rw: 'RWA', tb: 'BLM', sh: 'SHN', sc: 'KNA', st: 'LCA', rn: 'MAF', sb: 'SPM', vc: 'VCT', ws: 'WSM', sm: 'SMR',
  tp: 'STP', sa: 'SAU', sg: 'SEN', ri: 'SRB', se: 'SYC', sl: 'SLE', sn: 'SGP', nn: 'SXM', lo: 'SVK', si: 'SVN',
  bp: 'SLB', so: 'SOM', sf: 'ZAF', sx: 'SGS', ss: 'SSD', sp: 'ESP', ce: 'LKA', su: 'SDN', ns: 'SUR', sv: 'SJW',
  wz: 'SWZ', sw: 'SWE', sz: 'CHE', sy: 'SYR', tw: 'TWN', ti: 'TJK', tz: 'TZA', th: 'THA', tl: 'TLS', to: 'TGO',
  tk: 'TKL', tn: 'TON', td: 'TTO', ts: 'TUN', tu: 'TUR', tx: 'TKM', tk_ca: 'TCA', tv: 'TUV', ug: 'UGA', up: 'UKR',
  ae: 'ARE', uk: 'GBR', us: 'USA', uy: 'URY', uz: 'UZB', nh: 'VUT', vt: 'VAT', ve: 'VEN', vm: 'VNM', vq: 'VIR',
  wq: 'WLF', we: 'PSE', wi: 'ESH', ym: 'YEM', za: 'ZMB', zi: 'ZWE', xx: 'WLD'
};

/**
 * Resolves a CIA FIPS code to an ISO alpha-3 code.
 * Falls back to name-based lookup if available, then normalization.
 */
export function resolveIso3(fipsCode: string, countryData?: any): string {
  const code = fipsCode.toLowerCase();
  
  // 1. Check FIPS mapping
  if (FIPS_TO_ISO3[code]) {
    return FIPS_TO_ISO3[code];
  }

  // 2. Check JSON data for explicit ISO code (if any)
  const jsonIso = countryData?.['Government']?.['Country name']?.['iso_code']?.text;
  if (jsonIso && jsonIso.trim().length === 3) {
    return jsonIso.trim().toUpperCase();
  }

  // 3. Fallback: Normalized FIPS code
  // If 2 chars, append underscore; if more, take first 3
  if (code.length === 2) return code.toUpperCase() + '_';
  return code.substring(0, 3).toUpperCase();
}
