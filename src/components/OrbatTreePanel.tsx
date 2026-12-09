import React, { useState, useMemo, useEffect } from 'react';
import { TacticalUnit } from '../hooks/useSymbolLayer';

interface OrbatTreePanelProps {
  units: (TacticalUnit & { countryCode?: string, parentId?: string | null })[];
  selectedUnitId: string | null;
  onUnitClick: (unitId: string) => void;
  onCountryClick?: (countryCode: string) => void;
}

interface TreeNode {
  id: string;
  name: string;
  type: 'country' | 'group' | 'unit';
  children: TreeNode[];
}

export const OrbatTreePanel: React.FC<OrbatTreePanelProps> = ({
  units, selectedUnitId, onUnitClick, onCountryClick,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  const treeData = useMemo(() => {
    const countries: Record<string, TreeNode> = {};
    units.forEach(u => {
      const cc = u.countryCode || 'COALITION';
      if (!countries[cc]) countries[cc] = { id: `country-${cc}`, name: cc, type: 'country', children: [] };
    });

    const buildSubTree = (unitList: typeof units, parentId: string | null = null): TreeNode[] => 
      unitList.filter(u => (u.parentId || null) === parentId).map(u => ({
        id: u.id, name: u.name, type: 'unit', children: buildSubTree(unitList, u.id)
      }));

    Object.keys(countries).forEach(cc => {
      const cUnits = units.filter(u => (u.countryCode || 'COALITION') === cc);
      if (cUnits.some(u => u.parentId)) countries[cc].children = buildSubTree(cUnits, null);
      else {
        const groups: Record<string, TreeNode> = {};
        cUnits.forEach(u => {
          const hf = u.higherFormation || 'UNASSIGNED';
          if (!groups[hf]) {
            groups[hf] = { id: `group-${cc}-${hf}`, name: hf, type: 'group', children: [] };
            countries[cc].children.push(groups[hf]);
          }
          groups[hf].children.push({ id: u.id, name: u.name, type: 'unit', children: [] });
        });
      }
    });
    return Object.values(countries);
  }, [units]);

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
    return (
      <div key={node.id} style={{ marginLeft: depth * 10 }}>
        <div
          style={{
            display: 'flex', alignItems: 'center', padding: '4px 6px', cursor: 'pointer', borderRadius: '4px',
            backgroundColor: isSelected ? '#094771' : 'transparent', color: isSelected ? '#fff' : '#ccc',
            fontSize: '12px', userSelect: 'none', border: isSelected ? '1px solid #1177bb' : '1px solid transparent'
          }}
          onClick={() => {
            if (node.type === 'unit') onUnitClick(node.id);
            else {
              const next = new Set(expandedNodes);
              next.has(node.id) ? next.delete(node.id) : next.add(node.id);
              setExpandedNodes(next);
              if (node.type === 'country' && onCountryClick) onCountryClick(node.id.replace('country-', ''));
            }
          }}
        >
          {hasChildren ? <span style={{ marginRight: 6, width: 10, fontSize: 10, color: '#888' }}>{isExpanded ? '▼' : '▶'}</span> : <span style={{ marginRight: 6, width: 10 }} />}
          <span style={{ fontWeight: node.type === 'country' ? '600' : '400', color: node.type === 'country' ? '#5eb7ff' : (node.type === 'group' ? '#999' : 'inherit') }}>
            {node.type === 'country' ? `⚐ ${node.name}` : node.name}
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
        </div>
      </div>
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {filteredTree.length > 0 ? filteredTree.map(node => renderNode(node)) : <div style={{ padding: '20px', textAlign: 'center', color: '#666', fontSize: '12px' }}>No matches</div>}
      </div>
    </div>
  );
};
