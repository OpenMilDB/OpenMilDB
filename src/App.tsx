import React, { useState, useCallback, useEffect } from 'react';
import { BASE_MAPS, DEFAULT_OVERLAYS } from './config/mapConfig';
import { INITIAL_TACTICAL_UNITS } from './config/mockUnits';
import { useCesiumViewer } from './hooks/useCesiumViewer';
import { useMapCamera } from './hooks/useMapCamera';
import { useMapLayers } from './hooks/useMapLayers';
import { useMapTerrain } from './hooks/useMapTerrain';
import { useCoordinateTracker } from './hooks/useCoordinateTracker';
import { useSymbolLayer, TacticalUnit } from './hooks/useSymbolLayer';
import { useGeopoliticalLayer } from './hooks/useGeopoliticalLayer';
import { usePanelLayout } from './hooks/usePanelLayout';

import { LayerPicker } from './components/LayerPicker';
import { Compass } from './components/Compass';
import { CoordinateHUD } from './components/CoordinateHUD';
import { BottomPanel } from './components/BottomPanel';
import { OrbatTreePanel } from './components/OrbatTreePanel';
import { getCesiumIonToken, getCartoApiKey } from './utils/keys';
import { dbService } from './services/dbService';
import { FactbookProfile } from '@shared/types';
import { setAffiliationInSIDC } from '@shared/utils/sidc';

export default function App() {
  const { viewer, isReady } = useCesiumViewer('cesiumContainer');
  const { adjustTilt, resetTilt, resetNorthNadir } = useMapCamera(viewer);
  const coords = useCoordinateTracker(viewer, isReady);

  const {
    treeWidth,
    telemetryHeight,
    setTelemetryHeight,
    isResizingTree,
    isResizingTelemetry,
    setIsResizingTree,
    setIsResizingTelemetry,
    appRef
  } = usePanelLayout(viewer);

  const [keysTimestamp, setKeysTimestamp] = useState(Date.now());
  const hasIonToken = Boolean(getCesiumIonToken());
  const hasCartoKey = Boolean(getCartoApiKey());
  const INITIAL_BASEMAP = hasIonToken ? 'bing_aerial' : 'blue_marble_nasa';

  const [activeBaseMapId, setActiveBaseMapId] = useState(INITIAL_BASEMAP);
  const [overlays, setOverlays] = useState(DEFAULT_OVERLAYS);
  const [terrainEnabled, setTerrainEnabled] = useState(true);
  const [sunlightEnabled, setSunlightEnabled] = useState(false);
  const [hillshadingEnabled, setHillshadingEnabled] = useState(true);

  const [dbCountries, setDbCountries] = useState<any[]>([]);
  const [dbOobs, setDbOobs] = useState<any[]>([]);
  const [units, setUnits] = useState<(TacticalUnit & { countryCode?: string })[]>([]);
  const [countryIncluded, setCountryIncluded] = useState<Record<string, boolean>>({});
  const [countryAffiliations, setCountryAffiliations] = useState<Record<string, 'FRIENDLY' | 'HOSTILE' | 'NEUTRAL'>>({});
  const [activeTab, setActiveTab] = useState<string>('logs');
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [activeCountryCode, setActiveCountryCode] = useState<string | null>(null);
  const [factbookData, setFactbookData] = useState<FactbookProfile | null>(null);
  const [orbatData, setOrbatData] = useState<any[] | null>(null);
  const [logs, setLogs] = useState<string[]>(['[OK] Map terrain, lighting, and MIL-STD-2525 unit layers online.']);

  const handleToggleCountryInclude = useCallback((isoCode: string) => {
    setCountryIncluded(prev => ({
      ...prev,
      [isoCode]: prev[isoCode] === false ? true : false
    }));
  }, []);

  const handleSetAllCountryInclude = useCallback((include: boolean) => {
    const next: Record<string, boolean> = {};
    dbCountries.forEach(c => {
      next[c.isoCode] = include;
    });
    setCountryIncluded(next);
  }, [dbCountries]);

  const handleCountryAffiliationChange = useCallback((isoCode: string, affiliation: 'FRIENDLY' | 'HOSTILE' | 'NEUTRAL') => {
    setCountryAffiliations(prev => ({
      ...prev,
      [isoCode]: affiliation
    }));
    setUnits(prevUnits => prevUnits.map(u => {
      const unitCountry = u.countryCode || dbOobs.find(o => o.id === u.orbatId)?.isoCode;
      if (unitCountry === isoCode || (!unitCountry && isoCode === 'COALITION')) {
        return {
          ...u,
          sidc: setAffiliationInSIDC(u.sidc, affiliation)
        };
      }
      return u;
    }));
  }, [dbOobs]);

  const visibleUnits = React.useMemo(() => {
    return units.filter(u => {
      const cc = u.countryCode || 'COALITION';
      return countryIncluded[cc] !== false;
    });
  }, [units, countryIncluded]);

  useEffect(() => {
    dbService.getAllCountriesWithOrbats().then(data => {
      if (data && data.countries && data.countries.length > 0) {
        setDbCountries(data.countries);
        setDbOobs(data.oobs || []);
        const allUnits = [...(data.units || []), ...(data.scenarioUnits || [])];
        if (allUnits.length > 0) {
          const mappedUnits = allUnits.map(u => ({
            id: u.id,
            name: u.name,
            sidc: u.sidc || 'SFGPUCI---*****',
            echelon: u.echelon || 'UNIT',
            lat: u.lat !== undefined ? u.lat : 0,
            lon: u.lon !== undefined ? u.lon : 0,
            elevation: u.elevation !== undefined ? u.elevation : 0,
            affiliation: u.affiliation || 'FRIENDLY',
            parentId: u.parentId || null,
            orbatId: u.orbatId || undefined,
            countryCode: u.countryCode || (data.oobs || []).find((o: any) => o.id === u.orbatId)?.isoCode || undefined
          }));
          setUnits(mappedUnits);
          setLogs(prev => [...prev, `[OK] Loaded ${data.countries.length} countries and ${allUnits.length} ORBAT units from database.`]);
        }
      }
    }).catch(err => {
      console.warn('Failed to load database ORBAT tree, using mock units:', err);
    });
  }, []);

  useMapLayers(viewer, isReady, activeBaseMapId, overlays);
  useMapTerrain(viewer, isReady, terrainEnabled, sunlightEnabled, hillshadingEnabled);
  const geopoliticalVisible = overlays.find(o => o.id === 'geopolitical_layer')?.visible ?? true;
  useGeopoliticalLayer(viewer, isReady, geopoliticalVisible);
  useSymbolLayer(viewer, isReady, visibleUnits);
  const activeBaseMap = BASE_MAPS.find((m) => m.id === activeBaseMapId) || BASE_MAPS[0];

  const handleUnitClick = useCallback((unitId: string) => {
    const unit = units.find(u => u.id === unitId);
    if (unit) {
      setSelectedUnitId(unitId);
      setActiveTab('details');
      if (unit.countryCode) setActiveCountryCode(unit.countryCode);
      setLogs(prev => [...prev, `[INFO] Selected unit: ${unit.name}`]);
    }
  }, [units]);

  const handleCountryClick = useCallback((isoCode: string) => {
    setActiveCountryCode(isoCode);
    setActiveTab('factbook');
    setLogs(prev => [...prev, `[INFO] Selected country: ${isoCode}`]);
  }, []);

  useEffect(() => {
    if (!isReady || !viewer) return;
    const Cesium = (window as any).Cesium;
    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction((click: any) => {
      const pickedObject = viewer.scene.pick(click.position);
      if (Cesium.defined(pickedObject)) {
        const id = pickedObject.id?.id || pickedObject.id;
        if (typeof id === 'string') {
          if (id.startsWith('flag-') || id.startsWith('capital-')) {
            handleCountryClick(id.split('-')[1]);
          } else if (units.some(u => u.id === id)) {
            handleUnitClick(id);
          }
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
    return () => handler.destroy();
  }, [isReady, viewer, handleUnitClick, handleCountryClick, units]);

  useEffect(() => {
    if (activeCountryCode) {
      setFactbookData(null);
      setOrbatData(null);
      dbService.getFactbook(activeCountryCode).then(data => {
        if (data) setFactbookData(data);
        else setFactbookData({
          isoCode: activeCountryCode, name: activeCountryCode, region: 'Unknown', capital: 'Unknown',
          lat: 0, lon: 0, capitalLat: null, capitalLon: null, displayLat: 0, displayLon: 0,
          profileMd: `Mock profile for ${activeCountryCode}.`, jsonData: {}
        });
      }).catch(console.error);
      dbService.getOrbatsByCountry(activeCountryCode).then(data => {
        if (data && data.length > 0) setOrbatData(data);
        else setOrbatData([{ id: 'mock-orbat-1', name: `Default ${activeCountryCode} OOB`, classification: 'UNCLASSIFIED', effectiveDate: new Date().toISOString().split('T')[0] }]);
      }).catch(console.error);
    }
  }, [activeCountryCode]);

  return (
    <div ref={appRef} style={{ display: 'flex', height: '100vh', width: '100vw', flexDirection: 'column', backgroundColor: '#121212', overflow: 'hidden', userSelect: isResizingTree || isResizingTelemetry ? 'none' : 'auto' }}>
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <div style={{ width: `${treeWidth}px`, flexShrink: 0, borderRight: '1px solid #333', padding: '15px 10px', background: '#1a1a1a', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ margin: '0 0 10px 0', fontSize: 14, color: '#888', flexShrink: 0 }}>ORBAT TREE</h3>
          <OrbatTreePanel 
            countries={dbCountries}
            oobs={dbOobs}
            units={units} 
            selectedUnitId={selectedUnitId} 
            onUnitClick={handleUnitClick}
            onCountryClick={handleCountryClick}
            countryIncluded={countryIncluded}
            onToggleCountryInclude={handleToggleCountryInclude}
            onSetAllCountryInclude={handleSetAllCountryInclude}
            countryAffiliations={countryAffiliations}
            onCountryAffiliationChange={handleCountryAffiliationChange}
          />
        </div>
        <div onMouseDown={() => setIsResizingTree(true)} style={{ width: '6px', cursor: 'col-resize', backgroundColor: isResizingTree ? '#007acc' : '#222222', zIndex: 10 }} />
        <div style={{ flex: 1, position: 'relative', background: '#000', overflow: 'hidden' }}>
          <LayerPicker baseMaps={BASE_MAPS} activeBaseMapId={activeBaseMapId} onSelectBaseMap={setActiveBaseMapId} overlays={overlays} onToggleOverlay={(id) => setOverlays((prev) => prev.map((o) => (o.id === id ? { ...o, visible: !o.visible } : o)))} terrainEnabled={terrainEnabled} onToggleTerrain={() => setTerrainEnabled((prev) => !prev)} sunlightEnabled={sunlightEnabled} onToggleSunlight={() => setSunlightEnabled((prev) => !prev)} hillshadingEnabled={hillshadingEnabled} onToggleHillshading={() => setHillshadingEnabled((prev) => !prev)} onTiltChange={adjustTilt} onResetTilt={resetTilt} onResetNorthNadir={resetNorthNadir} hasIonToken={hasIonToken} hasCartoKey={hasCartoKey} onRefreshKeys={() => setKeysTimestamp(Date.now())} />
          {isReady && viewer && <Compass viewer={viewer} onResetNorth={resetNorthNadir} />}
          <div id="cesiumContainer" style={{ width: '100%', height: '100%' }} />
          <CoordinateHUD coords={coords} activeBaseMapName={activeBaseMap.name} />
        </div>
      </div>
      <div onMouseDown={() => setIsResizingTelemetry(true)} style={{ height: '6px', cursor: 'row-resize', backgroundColor: isResizingTelemetry ? '#007acc' : '#222222', zIndex: 10 }} />
      <BottomPanel height={telemetryHeight} setHeight={setTelemetryHeight} activeTab={activeTab} onTabChange={setActiveTab} selectedUnit={units.find(u => u.id === selectedUnitId) ? { ...units.find(u => u.id === selectedUnitId)!, parentId: null, elevation: units.find(u => u.id === selectedUnitId)!.elevation || 0, affiliation: 'FRIENDLY', echelon: units.find(u => u.id === selectedUnitId)!.echelon || 'Unknown' } : null} activeCountryCode={activeCountryCode} factbookData={factbookData} orbatData={orbatData} logs={logs} />
    </div>
  );
}


