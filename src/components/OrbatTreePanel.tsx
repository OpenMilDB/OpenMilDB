import React, { useState, useMemo, useEffect, useRef } from 'react';
import { TacticalUnit } from '../hooks/useSymbolLayer';
import { createSymbolResource } from '../utils/symbolUtils';

interface OrbatTreePanelProps {
  countries?: { isoCode: string; name: string; flagPath?: string }[];
  oobs?: { id: string; name: string; isoCode: string; classification?: string }[];
  units: (TacticalUnit & { countryCode?: string, parentId?: string | null, orbatId?: string })[];
  selectedUnitId: string | null;
  onUnitClick: (unitId: string) => void;
  onCountryClick?: (countryCode: string) => void;
  countryIncluded?: Record<string, boolean>;
  onToggleCountryInclude?: (isoCode: string) => void;
  onSetAllCountryInclude?: (include: boolean) => void;
  countryAffiliations?: Record<string, 'FRIENDLY' | 'HOSTILE' | 'NEUTRAL'>;
  onCountryAffiliationChange?: (isoCode: string, affiliation: 'FRIENDLY' | 'HOSTILE' | 'NEUTRAL') => void;
}

interface TreeNode {
  id: string;
  name: string;
  type: 'country' | 'orbat' | 'group' | 'unit';
  flagPath?: string;
  sidc?: string;
  children: TreeNode[];
}

const symbolCache = new Map<string, string>();
function getUnitSymbolUrl(sidc: string, name: string): string {
  const cacheKey = `${sidc}`;
  if (symbolCache.has(cacheKey)) {
    return symbolCache.get(cacheKey)!;
  }
  try {
    const { dataUrl } = createSymbolResource({
      sidc,
      size: 48,
    });
    symbolCache.set(cacheKey, dataUrl);
    return dataUrl;
  } catch (e) {
    return '';
  }
}

export const OrbatTreePanel: React.FC<OrbatTreePanelProps> = ({
  countries, oobs, units, selectedUnitId, onUnitClick, onCountryClick,
  countryIncluded, onToggleCountryInclude, onSetAllCountryInclude, countryAffiliations, onCountryAffiliationChange,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [isFilterActive, setIsFilterActive] = useState(false);

  const effectiveCountries = useMemo(() => {
    if (countries && countries.length > 0) return countries;
    const set = new Set<string>();
    units.forEach(u => set.add(u.countryCode || 'COALITION'));
    return Array.from(set).map(isoCode => ({ isoCode, name: isoCode }));
  }, [countries, units]);

  const masterCheckboxRef = useRef<HTMLInputElement>(null);
  const allCount = effectiveCountries.length;
  const includedCount = effectiveCountries.filter(c => countryIncluded ? countryIncluded[c.isoCode] !== false : true).length;
  const allChecked = includedCount === allCount;
  const noneChecked = includedCount === 0;
  const isMixed = !allChecked && !noneChecked;

  useEffect(() => {
    if (masterCheckboxRef.current) {
      masterCheckboxRef.current.indeterminate = isMixed;
    }
  }, [isMixed]);

  const treeData = useMemo(() => {
    let resultNodes: TreeNode[] = [];
    if (countries && countries.length > 0) {
      resultNodes = countries.map(country => {
        const countryOobs = (oobs || []).filter(o => o.isoCode === country.isoCode);
        const countryUnits = units.filter(u => u.countryCode === country.isoCode || countryOobs.some(o => o.id === u.orbatId));

        const orbatNodes: TreeNode[] = countryOobs.map(oob => {
          const oobUnits = units.filter(u => u.orbatId === oob.id);
          const buildSubTree = (unitList: typeof units, parentId: string | null = null): TreeNode[] => 
            unitList.filter(u => (u.parentId || null) === parentId).map(u => ({
              id: u.id, name: u.name, sidc: u.sidc, type: 'unit' as const, children: buildSubTree(unitList, u.id)
            }));
          const rootUnits = buildSubTree(oobUnits, null);
          return {
            id: `orbat-${oob.id}`,
            name: oob.name,
            type: 'orbat' as const,
            children: rootUnits
          };
        });

        const unassignedUnits = countryUnits.filter(u => !u.orbatId && !countryOobs.some(o => o.id === u.orbatId));
        function buildSubTreeUnits(list: typeof units, pid: string): TreeNode[] {
          return list.filter(u => u.parentId === pid).map(u => ({
            id: u.id, name: u.name, sidc: u.sidc, type: 'unit' as const, children: buildSubTreeUnits(list, u.id)
          }));
        }
        const unassignedTree = unassignedUnits.filter(u => !u.parentId).map(u => ({
          id: u.id, name: u.name, sidc: u.sidc, type: 'unit' as const, children: buildSubTreeUnits(unassignedUnits, u.id)
        }));

        const allChildren = [...orbatNodes, ...unassignedTree];

        return {
          id: `country-${country.isoCode}`,
          name: `${country.name} (${country.isoCode})`,
          type: 'country' as const,
          flagPath: country.flagPath,
          children: allChildren
        };
      });
    } else {
      const cMap: Record<string, TreeNode> = {};
      units.forEach(u => {
        const cc = u.countryCode || 'COALITION';
        const countryObj = countries?.find(c => c.isoCode === cc);
        if (!cMap[cc]) {
          cMap[cc] = { 
            id: `country-${cc}`, 
            name: countryObj ? `${countryObj.name} (${countryObj.isoCode})` : cc, 
            type: 'country', 
            flagPath: countryObj?.flagPath, 
            children: [] 
          };
        }
      });

      const buildSubTree = (unitList: typeof units, parentId: string | null = null): TreeNode[] => 
        unitList.filter(u => (u.parentId || null) === parentId).map(u => ({
          id: u.id, name: u.name, sidc: u.sidc, type: 'unit' as const, children: buildSubTree(unitList, u.id)
        }));

      Object.keys(cMap).forEach(cc => {
        const cUnits = units.filter(u => (u.countryCode || 'COALITION') === cc);
        if (cUnits.some(u => u.parentId)) cMap[cc].children = buildSubTree(cUnits, null);
        else {
          const groups: Record<string, TreeNode> = {};
          cUnits.forEach(u => {
            const hf = u.higherFormation || 'UNASSIGNED';
            if (!groups[hf]) {
              groups[hf] = { id: `group-${cc}-${hf}`, name: hf, type: 'group', children: [] };
              cMap[cc].children.push(groups[hf]);
            }
            groups[hf].children.push({ id: u.id, name: u.name, sidc: u.sidc, type: 'unit', children: [] });
          });
        }
      });
      resultNodes = Object.values(cMap);
    }

    return resultNodes.filter(node => {
      if (node.type === 'country') {
        const isoCode = node.id.replace('country-', '');
        if (countryIncluded && countryIncluded[isoCode] === false) {
          return false;
        }
      }
      return true;
    });
  }, [countries, oobs, units, countryIncluded]);

  useEffect(() => {
    if (selectedUnitId) {
      const path: string[] = [];
      const findPath = (ns: TreeNode[], tid: string): boolean => {
        for (const n of ns) {
          if (n.id === tid) return true;
          if (findPath(n.children, tid)) { path.push(n.id); return true; }
        }
        return false;
      };
      findPath(treeData, selectedUnitId);
      if (path.length) setExpandedNodes(prev => {
        const next = new Set(prev);
        path.forEach(id => next.add(id));
        return next;
      });
    }
  }, [selectedUnitId, treeData]);

  const filterNodes = (ns: TreeNode[]): TreeNode[] => ns.map(n => {
    const matches = n.name.toLowerCase().includes(searchTerm.toLowerCase());
    const fChildren = filterNodes(n.children);
    return (matches || fChildren.length > 0) ? { ...n, children: fChildren } : null;
  }).filter((n): n is TreeNode => n !== null);

  const renderNode = (node: TreeNode, depth: number = 0) => {
    const isExpanded = expandedNodes.has(node.id) || !!searchTerm;
    const hasChildren = node.children.length > 0;
    const isSelected = selectedUnitId === node.id;
    const unitSymbolUrl = node.type === 'unit' ? getUnitSymbolUrl(node.sidc || 'SFGPUCI---*****', node.name) : null;

    return (
      <div key={node.id} style={{ marginLeft: depth * 10 }}>
        <div
          style={{
            display: 'flex', alignItems: 'center', padding: '4px 6px', cursor: 'pointer', borderRadius: '4px',
            backgroundColor: isSelected ? '#094771' : 'transparent', color: isSelected ? '#fff' : '#ccc',
            fontSize: '12px', userSelect: 'none', border: isSelected ? '1px solid #1177bb' : '1px solid transparent',
            whiteSpace: 'nowrap', overflow: 'hidden'
          }}
          onClick={() => {
            if (node.type === 'unit') {
              onUnitClick(node.id);
            }
            if (hasChildren) {
              const next = new Set(expandedNodes);
              next.has(node.id) ? next.delete(node.id) : next.add(node.id);
              setExpandedNodes(next);
            }
            if (node.type === 'country' && onCountryClick) {
              onCountryClick(node.id.replace('country-', ''));
            }
          }}
        >
          {hasChildren ? <span style={{ marginRight: 4, width: 10, fontSize: 10, color: '#888', flexShrink: 0 }}>{isExpanded ? '▼' : '▶'}</span> : <span style={{ marginRight: 4, width: 10, flexShrink: 0 }} />}
          
          {node.type === 'country' && (
            node.flagPath ? (
              <img
                src={node.flagPath}
                alt=""
                style={{ width: '20px', height: '14px', verticalAlign: 'middle', marginRight: '6px', flexShrink: 0, objectFit: 'cover', borderRadius: '2px' }}
              />
            ) : (
              <span style={{ width: '20px', textAlign: 'center', marginRight: '6px', flexShrink: 0 }}>⚐</span>
            )
          )}

          {node.type === 'orbat' && (
            <span style={{ width: '16px', textAlign: 'center', marginRight: '6px', flexShrink: 0 }}>📋</span>
          )}

          {node.type === 'unit' && unitSymbolUrl && (
            <img
              src={unitSymbolUrl}
              alt=""
              style={{ width: '20px', height: '20px', verticalAlign: 'middle', marginRight: '6px', flexShrink: 0, objectFit: 'contain' }}
            />
          )}

          <span style={{ 
            fontWeight: node.type === 'country' ? '600' : (node.type === 'orbat' ? '500' : '400'), 
            color: node.type === 'country' ? (() => {
              const isoCode = node.id.replace('country-', '');
              const affiliation = countryAffiliations ? countryAffiliations[isoCode] || 'NEUTRAL' : 'NEUTRAL';
              switch (affiliation) {
                case 'FRIENDLY': return '#00aaff';
                case 'HOSTILE': return '#ff3333';
                case 'NEUTRAL': return '#00dc82';
                default: return '#00aaff';
              }
            })() : (node.type === 'orbat' ? '#dcdcaa' : (node.type === 'group' ? '#999' : 'inherit')),
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            minWidth: 0,
            flex: 1
          }}
          title={node.name}
          >
            {node.name}
          </span>
        </div>
        {hasChildren && isExpanded && <div>{node.children.map(child => renderNode(child, depth + 1))}</div>}
      </div>
    );
  };

  const filteredTree = searchTerm ? filterNodes(treeData) : treeData;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', color: '#eee', overflow: 'hidden' }}>
      <div style={{ padding: '0 4px 8px 4px', borderBottom: '1px solid #333', marginBottom: 8 }}>
        <input type="text" placeholder="Search..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
          style={{ width: '100%', padding: '5px 10px', backgroundColor: '#252526', border: '1px solid #444', borderRadius: '3px', color: '#fff', fontSize: '12px' }} />
        <div style={{ display: 'flex', gap: '4px', marginTop: 6 }}>
          <button onClick={() => {
            const all = new Set<string>();
            const col = (ns: TreeNode[]) => ns.forEach(n => { if(n.children.length) { all.add(n.id); col(n.children); } });
            col(treeData);
            setExpandedNodes(all);
          }} style={{ flex: 1, padding: '2px', fontSize: '10px', background: '#333', border: '1px solid #444', color: '#aaa', cursor: 'pointer' }}>Expand All</button>
          <button onClick={() => setExpandedNodes(new Set())} style={{ flex: 1, padding: '2px', fontSize: '10px', background: '#333', border: '1px solid #444', color: '#aaa', cursor: 'pointer' }}>Collapse All</button>
          <button onClick={() => setIsFilterActive(!isFilterActive)} style={{ flex: 1, padding: '2px', fontSize: '10px', background: isFilterActive ? '#007acc' : '#333', border: '1px solid #444', color: isFilterActive ? '#fff' : '#aaa', cursor: 'pointer' }}>Filter</button>
        </div>
        {isFilterActive && effectiveCountries.length > 0 && (
          <div style={{ marginTop: 8, padding: '6px', background: '#252526', border: '1px solid #444', borderRadius: '3px', fontSize: '11px', maxHeight: '180px', overflowY: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 6, borderBottom: '1px solid #444', paddingBottom: 4 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: '600', color: '#ccc' }}>
                <input
                  ref={masterCheckboxRef}
                  type="checkbox"
                  checked={allChecked}
                  onChange={() => {
                    if (onSetAllCountryInclude) {
                      onSetAllCountryInclude(!allChecked && !isMixed);
                    }
                  }}
                />
                <span>
                  {allChecked ? 'Country Filters & Affiliation (All)' : noneChecked ? 'Country Filters & Affiliation (None)' : 'Country Filters & Affiliation (Mixed)'}
                </span>
              </label>
            </div>
            {effectiveCountries.map(c => {
              const included = countryIncluded ? countryIncluded[c.isoCode] !== false : true;
              const affiliation = countryAffiliations ? countryAffiliations[c.isoCode] || 'NEUTRAL' : 'NEUTRAL';
              return (
                <div key={c.isoCode} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4, gap: 4 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, color: '#ddd' }}>
                    <input
                      type="checkbox"
                      checked={included}
                      onChange={() => onToggleCountryInclude && onToggleCountryInclude(c.isoCode)}
                    />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }} title={c.name}>{c.name} ({c.isoCode})</span>
                  </label>
                  <select
                    value={affiliation}
                    onChange={e => onCountryAffiliationChange && onCountryAffiliationChange(c.isoCode, e.target.value as any)}
                    style={{ background: '#1e1e1e', color: '#ccc', border: '1px solid #555', fontSize: '10px', borderRadius: '2px', padding: '1px' }}
                  >
                    <option value="FRIENDLY">Allied</option>
                    <option value="HOSTILE">Enemy</option>
                    <option value="NEUTRAL">Neutral</option>
                  </select>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {filteredTree.length > 0 ? filteredTree.map(node => renderNode(node)) : <div style={{ padding: '20px', textAlign: 'center', color: '#666', fontSize: '12px' }}>No matches</div>}
      </div>
    </div>
  );
};
