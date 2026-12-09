import React from 'react';
import { FactbookProfile, OrbatUnit } from '@shared/types';
import { FactbookPanel } from './FactbookPanel';

interface BottomPanelProps {
  height: number;
  setHeight: (height: number) => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
  selectedUnit: (OrbatUnit & { higherFormation?: string }) | null;
  activeCountryCode: string | null;
  factbookData: FactbookProfile | null;
  orbatData: any[] | null;
  logs: string[];
}

export const BottomPanel: React.FC<BottomPanelProps> = ({
  height, setHeight, activeTab, onTabChange, selectedUnit, activeCountryCode, factbookData, orbatData, logs,
}) => {
  const tabs = [
    { id: 'details', label: 'Unit Details' },
    { id: 'factbook', label: 'Factbook' },
    { id: 'orbat', label: 'ORBAT' },
    { id: 'logs', label: 'Logs' },
  ];

  const toggleMaximize = () => {
    const maxHeight = window.innerHeight * 0.75;
    // If already maximized (within a 10px buffer), restore to default height (200px)
    if (height >= maxHeight - 10) {
      setHeight(200);
    } else {
      setHeight(maxHeight);
    }
  };

  const [activeOrbatId, setActiveOrbatId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (orbatData && orbatData.length > 0 && !activeOrbatId) {
      setActiveOrbatId(orbatData[0].id);
    }
  }, [orbatData, activeOrbatId]);

  const renderOrbatContent = () => {
    if (!orbatData || orbatData.length === 0) return <div style={{ color: '#888' }}>No ORBAT scenarios found.</div>;
    
    const selectedOrbat = orbatData.find(o => o.id === activeOrbatId) || orbatData[0];

    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {orbatData.length > 1 && (
          <div style={{ display: 'flex', gap: '4px', marginBottom: '12px', borderBottom: '1px solid #333', overflowX: 'auto' }}>
            {orbatData.map(o => (
              <div 
                key={o.id} 
                onClick={() => setActiveOrbatId(o.id)}
                style={{ 
                  padding: '4px 12px', 
                  cursor: 'pointer', 
                  fontSize: '11px', 
                  whiteSpace: 'nowrap',
                  color: activeOrbatId === o.id ? '#fff' : '#888',
                  borderBottom: activeOrbatId === o.id ? '2px solid #007acc' : '2px solid transparent'
                }}
              >
                {o.name.toUpperCase()}
              </div>
            ))}
          </div>
        )}
        
        <div>
          <h4 style={{ margin: '0 0 4px 0', color: '#fff' }}>{selectedOrbat.name}</h4>
          <div style={{ fontSize: '12px', color: '#888', marginBottom: '12px' }}>
            {selectedOrbat.classification} | Effective: {selectedOrbat.effectiveDate}
          </div>
          <div style={{ padding: '12px', background: 'rgba(255,255,255,0.03)', borderRadius: '4px', fontSize: '13px', border: '1px solid #333' }}>
            <p style={{ margin: '0 0 8px 0' }}>This {orbatData.length > 1 ? 'scenario' : 'Order of Battle'} contains the command structure for {activeCountryCode}.</p>
            <p style={{ margin: 0, color: '#888' }}>Select units in the left ORBAT tree to view specific details, historical records, and equipment readiness for this formation.</p>
          </div>
        </div>
      </div>
    );
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'details':
        return (
          <div style={{ padding: '10px', color: '#ccc' }}>
            {selectedUnit ? (
              <div>
                <h4 style={{ margin: '0 0 10px 0', color: '#fff' }}>{selectedUnit.name}</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '8px', fontSize: '13px' }}>
                  <span style={{ color: '#888' }}>SIDC:</span><span style={{ fontFamily: 'monospace' }}>{selectedUnit.sidc}</span>
                  <span style={{ color: '#888' }}>Affiliation:</span><span>{selectedUnit.affiliation || 'Unknown'}</span>
                  <span style={{ color: '#888' }}>Echelon:</span><span>{selectedUnit.echelon || 'Unknown'}</span>
                  <span style={{ color: '#888' }}>Higher Formation:</span><span>{selectedUnit.higherFormation || 'None'}</span>
                  <span style={{ color: '#888' }}>Location:</span><span>{selectedUnit.lat.toFixed(4)}, {selectedUnit.lon.toFixed(4)}</span>
                </div>
              </div>
            ) : <div style={{ fontStyle: 'italic', color: '#666' }}>No unit selected.</div>}
          </div>
        );
      case 'factbook':
        return (
          <div style={{ height: '100%', color: '#ccc' }}>
            {activeCountryCode ? (
              factbookData ? (
                <FactbookPanel data={factbookData} />
              ) : <div style={{ padding: '10px', color: '#888' }}>Loading Factbook data...</div>
            ) : <div style={{ padding: '10px', fontStyle: 'italic', color: '#666' }}>No country selected.</div>}
          </div>
        );
      case 'orbat':
        return (
          <div style={{ padding: '10px', color: '#ccc' }}>
            {activeCountryCode ? renderOrbatContent() : <div style={{ fontStyle: 'italic', color: '#666' }}>No country selected.</div>}
          </div>
        );
      case 'logs':
      default:
        return (
          <div style={{ padding: '10px' }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: 14, color: '#888' }}>TELEMETRY LOG</h4>
            <div style={{ fontSize: 12, fontFamily: 'monospace', color: '#0adb6b' }}>
              {logs.map((log, i) => <div key={i}>{log}</div>)}
            </div>
          </div>
        );
    }
  };

  return (
    <div style={{ height: `${height}px`, flexShrink: 0, borderTop: '1px solid #333', background: '#161616', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#1a1a1a', borderBottom: '1px solid #333', padding: '0 10px' }}>
        <div style={{ display: 'flex' }}>
          {tabs.map((tab) => (
            <div key={tab.id} onClick={() => onTabChange(tab.id)} style={{ padding: '8px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', color: activeTab === tab.id ? '#fff' : '#888', borderBottom: activeTab === tab.id ? '2px solid #007acc' : '2px solid transparent' }}>{tab.label.toUpperCase()}</div>
          ))}
        </div>
        <button 
          onClick={toggleMaximize} 
          style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: '16px', padding: '0 10px', display: 'flex', alignItems: 'center' }} 
          title="Maximize/Restore"
        >
          ⤢
        </button>
      </div>
      <div style={{ flex: 1, overflowY: 'auto' }}>{renderTabContent()}</div>
    </div>
  );
};
