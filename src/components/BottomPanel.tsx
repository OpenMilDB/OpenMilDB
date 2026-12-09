import React from 'react';
import { FactbookProfile, OrbatUnit } from '@shared/types';

interface BottomPanelProps {
  height: number;
  activeTab: string;
  onTabChange: (tab: string) => void;
  selectedUnit: (OrbatUnit & { higherFormation?: string }) | null;
  activeCountryCode: string | null;
  factbookData: FactbookProfile | null;
  orbatData: any[] | null;
  logs: string[];
}

export const BottomPanel: React.FC<BottomPanelProps> = ({
  height, activeTab, onTabChange, selectedUnit, activeCountryCode, factbookData, orbatData, logs,
}) => {
  const tabs = [
    { id: 'details', label: 'Unit Details' },
    { id: 'factbook', label: 'Factbook' },
    { id: 'orbat', label: 'ORBAT' },
    { id: 'logs', label: 'Logs' },
  ];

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
          <div style={{ padding: '10px', color: '#ccc' }}>
            {activeCountryCode ? (
              factbookData ? (
                <div>
                  <h4 style={{ margin: '0 0 10px 0', color: '#fff' }}>{factbookData.name} ({factbookData.isoCode})</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: '8px', fontSize: '13px' }}>
                    <span style={{ color: '#888' }}>Capital:</span><span>{factbookData.capital}</span>
                    <span style={{ color: '#888' }}>Region:</span><span>{factbookData.region}</span>
                    <span style={{ color: '#888' }}>Military Branches:</span><span>{factbookData.militaryBranches || 'N/A'}</span>
                    <span style={{ color: '#888' }}>Military Expenditure:</span><span>{factbookData.militaryExpenditures || 'N/A'}</span>
                    <span style={{ color: '#888' }}>Personnel Strength:</span><span>{factbookData.personnelStrength || 'N/A'}</span>
                  </div>
                  {factbookData.profileMd && <div style={{ marginTop: '10px', borderTop: '1px solid #333', paddingTop: '10px', fontSize: '12px' }}>{factbookData.profileMd}</div>}
                </div>
              ) : <div style={{ color: '#888' }}>Loading Factbook data...</div>
            ) : <div style={{ fontStyle: 'italic', color: '#666' }}>No country selected.</div>}
          </div>
        );
      case 'orbat':
        return (
          <div style={{ padding: '10px', color: '#ccc' }}>
            {activeCountryCode ? (
              orbatData && orbatData.length > 0 ? (
                <div>
                  <h4 style={{ margin: '0 0 10px 0', color: '#fff' }}>ORBAT Scenarios</h4>
                  {orbatData.map((o) => (
                    <div key={o.id} style={{ marginBottom: '8px', padding: '8px', background: '#222', borderRadius: '4px' }}>
                      <div style={{ fontWeight: 'bold', color: '#fff' }}>{o.name}</div>
                      <div style={{ fontSize: '12px', color: '#888' }}>{o.classification} | {o.effectiveDate}</div>
                    </div>
                  ))}
                </div>
              ) : <div style={{ color: '#888' }}>No ORBAT scenarios found.</div>
            ) : <div style={{ fontStyle: 'italic', color: '#666' }}>No country selected.</div>}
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
      <div style={{ display: 'flex', background: '#1a1a1a', borderBottom: '1px solid #333', padding: '0 10px' }}>
        {tabs.map((tab) => (
          <div key={tab.id} onClick={() => onTabChange(tab.id)} style={{ padding: '8px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', color: activeTab === tab.id ? '#fff' : '#888', borderBottom: activeTab === tab.id ? '2px solid #007acc' : '2px solid transparent' }}>{tab.label.toUpperCase()}</div>
        ))}
      </div>
      <div style={{ flex: 1, overflowY: 'auto' }}>{renderTabContent()}</div>
    </div>
  );
};
