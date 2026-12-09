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
            <div style={{ fontSize: '13px', lineHeight: '1.6', whiteSpace: 'pre-wrap', color: '#ccc', maxWidth: '75ch' }}>
              {data.profileMd}
            </div>
          </CollapsibleSection>
        )}
      </div>
      <style>{`
        .factbook-content {
          font-size: 13px;
          line-height: 1.5;
          color: #ccc;
          max-width: 75ch;
        }
        .factbook-content p { 
          margin: 0 0 8px 0; 
        }
        .factbook-content p:last-child { margin-bottom: 0; }
        .factbook-content strong { color: #fff; font-weight: 600; }
        .factbook-content ul { margin: 8px 0; padding-left: 20px; list-style-type: disc; }
        .factbook-content li { margin-bottom: 4px; }
        .factbook-scroll-container {
          padding-bottom: 32px !important;
        }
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
        <div style={{ padding: '10px 16px', background: '#1a1a1a', borderTop: '1px solid #333' }}>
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
    // Handle standard { text: ... } wrapper from many Factbook entries
    if (value.text && typeof value.text === 'string' && Object.keys(value).length <= 2) {
      return (
        <div style={{ color: '#ccc' }}>
          {value.text.includes('<') && value.text.includes('>') ? (
            <FormattedText html={value.text} />
          ) : (
            value.text
          )}
          {value.date && <span style={{ color: '#666', fontSize: '11px', marginLeft: '8px', fontStyle: 'italic' }}>({value.date})</span>}
        </div>
      );
    }

    const entries = Object.entries(value);
    if (entries.length === 0) return <span style={{ color: '#666' }}>Empty</span>;

    // Check if this object contains "metric" fields (short values, no complex nesting)
    // and potentially a 'note' field.
    const noteEntry = entries.find(([k]) => k.toLowerCase() === 'note');
    const metricEntries = entries.filter(([k]) => k.toLowerCase() !== 'note');
    
    const isMetricLike = level > 0 && metricEntries.length > 0 && metricEntries.every(([_, v]) => {
      if (v === null || v === undefined) return true;
      if (typeof v === 'string' || typeof v === 'number') return String(v).length < 60;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const obj = v as Record<string, any>;
        if (typeof obj.text === 'string') return obj.text.length < 60;
        return false;
      }
      return false;
    });

    if (isMetricLike) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {metricEntries.map(([k, v]) => (
              <div key={k} style={{ 
                background: 'rgba(255,255,255,0.04)', 
                padding: '2px 8px', 
                borderRadius: '4px', 
                fontSize: '12px',
                border: '1px solid rgba(255,255,255,0.08)',
                display: 'inline-flex',
                alignItems: 'baseline'
              }}>
                <span style={{ color: '#888', marginRight: '6px', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }}>{PrettifyKey(k)}:</span>
                <span style={{ color: '#eee' }}><FactbookValue value={v} level={level + 1} /></span>
              </div>
            ))}
          </div>
          {noteEntry && (
            <div style={{ color: '#666', fontSize: '11px', fontStyle: 'italic', marginTop: '2px', paddingLeft: '4px' }}>
              <FactbookValue value={noteEntry[1]} level={level + 1} />
            </div>
          )}
        </div>
      );
    }

    // Top-level fields (level 0) rendered as horizontal rows
    if (level === 0) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {entries.map(([k, v], i) => (
            <div key={k} style={{ 
              display: 'flex', 
              padding: '10px 0', 
              borderBottom: i === entries.length - 1 ? 'none' : '1px solid rgba(255,255,255,0.06)' 
            }}>
              <div style={{ 
                width: '200px', 
                flexShrink: 0, 
                color: '#888', 
                fontSize: '12px', 
                fontWeight: '500', 
                paddingTop: '2px',
                textTransform: 'uppercase',
                letterSpacing: '0.02em'
              }}>
                {PrettifyKey(k)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <FactbookValue value={v} level={level + 1} />
              </div>
            </div>
          ))}
        </div>
      );
    }

    // Default nested object rendering
    return (
      <div style={{ paddingLeft: '12px', borderLeft: '1px solid rgba(255,255,255,0.1)', marginTop: '4px' }}>
        {entries.map(([k, v]) => (
          <div key={k} style={{ marginBottom: '8px' }}>
            <div style={{ color: '#888', fontSize: '11px', fontWeight: 'bold', marginBottom: '2px' }}>{PrettifyKey(k)}</div>
            <FactbookValue value={v} level={level + 1} />
          </div>
        ))}
      </div>
    );
  }

  return <span style={{ color: '#ccc' }}>{JSON.stringify(value)}</span>;
};

