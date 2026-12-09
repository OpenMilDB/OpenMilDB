import React, { useState, useMemo } from 'react';
import { FactbookProfile } from '@shared/types';
import DOMPurify from 'dompurify';

interface FactbookPanelProps {
  data: FactbookProfile;
}

const PrettifyKey = (key: string): string => {
  if (key === 'isoCode') return 'ISO Code';
  return key
    .replace(/_/g, ' ')
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
};

export const FactbookPanel: React.FC<FactbookPanelProps> = ({ data }) => {
  const [isAllExpanded, setIsAllExpanded] = useState<boolean | null>(null);

  const dynamicSections = useMemo(() => {
    if (!data.jsonData) return {};
    return data.jsonData;
  }, [data.jsonData]);

  const handleToggleAll = (expand: boolean) => {
    setIsAllExpanded(expand);
    setTimeout(() => setIsAllExpanded(null), 100);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', color: '#ccc', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div style={{ padding: '12px', borderBottom: '1px solid #333', background: '#1a1a1a', flexShrink: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h4 style={{ margin: '0 0 4px 0', color: '#fff', fontSize: '18px' }}>{data.name}</h4>
            <div style={{ fontSize: '12px', color: '#888' }}>
              {data.region} • {data.isoCode}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => handleToggleAll(true)} style={{ background: '#333', border: 'none', color: '#ccc', fontSize: '11px', padding: '4px 8px', borderRadius: '3px', cursor: 'pointer' }}>Expand All</button>
            <button onClick={() => handleToggleAll(false)} style={{ background: '#333', border: 'none', color: '#ccc', fontSize: '11px', padding: '4px 8px', borderRadius: '3px', cursor: 'pointer' }}>Collapse All</button>
          </div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }} className="factbook-scroll-container">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px', marginBottom: '20px' }}>
          <div style={{ background: '#222', padding: '8px', borderRadius: '4px' }}>
            <div style={{ color: '#888', fontSize: '11px', fontWeight: 'bold' }}>CAPITAL</div>
            <div style={{ color: '#fff' }}>{data.capital}</div>
          </div>
          {data.militaryExpenditures && (
            <div style={{ background: '#222', padding: '8px', borderRadius: '4px' }}>
              <div style={{ color: '#888', fontSize: '11px', fontWeight: 'bold' }}>MILITARY EXPENDITURE</div>
              <div style={{ color: '#fff' }}>{data.militaryExpenditures}</div>
            </div>
          )}
          {data.personnelStrength && (
            <div style={{ background: '#222', padding: '8px', borderRadius: '4px' }}>
              <div style={{ color: '#888', fontSize: '11px', fontWeight: 'bold' }}>PERSONNEL STRENGTH</div>
              <div style={{ color: '#fff' }}>{data.personnelStrength}</div>
            </div>
          )}
        </div>

        {Object.entries(dynamicSections).map(([sectionName, sectionData]) => (
          <CollapsibleSection key={sectionName} title={sectionName} isAllExpanded={isAllExpanded}>
            <FactbookValue value={sectionData} level={0} />
          </CollapsibleSection>
        ))}

        {data.profileMd && (
          <CollapsibleSection title="Country Profile (Markdown)" isAllExpanded={isAllExpanded}>
            <div style={{ fontSize: '13px', lineHeight: '1.6', whiteSpace: 'pre-wrap', color: '#ccc' }}>
              {data.profileMd}
            </div>
          </CollapsibleSection>
        )}
      </div>
      <style>{`
        .factbook-content p { margin: 0 0 12px 0; }
        .factbook-content p:last-child { margin-bottom: 0; }
        .factbook-content strong { color: #fff; font-weight: 600; }
        .factbook-content ul { margin: 8px 0; padding-left: 20px; list-style-type: disc; }
        .factbook-content li { margin-bottom: 4px; }
        .factbook-scroll-container::-webkit-scrollbar { width: 8px; }
        .factbook-scroll-container::-webkit-scrollbar-track { background: #1a1a1a; }
        .factbook-scroll-container::-webkit-scrollbar-thumb { background: #333; border-radius: 4px; }
        .factbook-scroll-container::-webkit-scrollbar-thumb:hover { background: #444; }
      `}</style>
    </div>
  );
};

const CollapsibleSection: React.FC<{
  title: string;
  children: React.ReactNode;
  initiallyExpanded?: boolean;
  isAllExpanded: boolean | null;
}> = ({ title, children, initiallyExpanded = true, isAllExpanded }) => {
  const [isExpanded, setIsExpanded] = useState(initiallyExpanded);
  React.useEffect(() => {
    if (isAllExpanded !== null) setIsExpanded(isAllExpanded);
  }, [isAllExpanded]);

  return (
    <div style={{ marginBottom: '8px', border: '1px solid #333', borderRadius: '4px', overflow: 'hidden' }}>
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        style={{
          padding: '8px 12px', background: '#222', cursor: 'pointer', display: 'flex',
          justifyContent: 'space-between', alignItems: 'center', fontWeight: 'bold', fontSize: '13px',
          userSelect: 'none', color: '#eee'
        }}
      >
        <span>{title.toUpperCase()}</span>
        <span style={{ fontSize: '10px', color: '#888' }}>{isExpanded ? '▼' : '▶'}</span>
      </div>
      {isExpanded && (
        <div style={{ padding: '10px', background: '#1a1a1a', borderTop: '1px solid #333' }}>
          {children}
        </div>
      )}
    </div>
  );
};

const FormattedText: React.FC<{ html: string }> = ({ html }) => {
  const sanitized = useMemo(() => DOMPurify.sanitize(html), [html]);
  return (
    <div 
      className="factbook-content"
      style={{ fontSize: '13px', lineHeight: '1.5', color: '#ccc' }}
      dangerouslySetInnerHTML={{ __html: sanitized }} 
    />
  );
};

const FactbookValue: React.FC<{ value: any; level: number }> = ({ value, level }) => {
  if (value === null || value === undefined) return <span style={{ color: '#666' }}>N/A</span>;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    const strValue = String(value);
    if (strValue.includes('<') && strValue.includes('>')) {
      return <FormattedText html={strValue} />;
    }
    return <span style={{ color: '#ccc' }}>{strValue}</span>;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return <span style={{ color: '#666' }}>None</span>;
    return (
      <ul style={{ margin: '4px 0', paddingLeft: '20px', listStyleType: 'disc', color: '#ccc' }}>
        {value.map((item, i) => (
          <li key={i} style={{ marginBottom: '4px' }}>
            <FactbookValue value={item} level={level + 1} />
          </li>
        ))}
      </ul>
    );
  }
  if (typeof value === 'object') {
    if (value.text && typeof value.text === 'string') {
      return (
        <div style={{ color: '#ccc' }}>
          {value.text.includes('<') && value.text.includes('>') ? (
            <FormattedText html={value.text} />
          ) : (
            value.text
          )}
          {value.date && <span style={{ color: '#666', fontSize: '11px', marginLeft: '8px' }}>({value.date})</span>}
        </div>
      );
    }
    const entries = Object.entries(value);
    if (entries.length === 0) return <span style={{ color: '#666' }}>Empty</span>;
    return (
      <div style={{ paddingLeft: level > 0 ? '12px' : '0', borderLeft: level > 0 ? '1px solid #333' : 'none' }}>
        {entries.map(([k, v]) => (
          <div key={k} style={{ marginBottom: '6px' }}>
            <div style={{ color: '#888', fontSize: '12px', fontWeight: 'bold', marginBottom: '2px' }}>{PrettifyKey(k)}</div>
            <FactbookValue value={v} level={level + 1} />
          </div>
        ))}
      </div>
    );
  }
  return <span style={{ color: '#ccc' }}>{JSON.stringify(value)}</span>;
};

