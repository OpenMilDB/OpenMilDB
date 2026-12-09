import React, { useState } from 'react';
import { CoordinateData } from '../hooks/useCoordinateTracker';

interface CoordinateHUDProps {
  coords: CoordinateData;
  activeBaseMapName: string;
}

export const CoordinateHUD: React.FC<CoordinateHUDProps> = ({
  coords,
  activeBaseMapName,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  const formatDegrees = (val: number | null, positiveDir: string, negativeDir: string) => {
    if (val === null) return '--°--\'--"--';
    const dir = val >= 0 ? positiveDir : negativeDir;
    const abs = Math.abs(val);
    const deg = Math.floor(abs);
    const min = Math.floor((abs - deg) * 60);
    const sec = (((abs - deg) * 60 - min) * 60).toFixed(1);
    return `${deg}°${min.toString().padStart(2, '0')}'${sec.padStart(4, '0')}"${dir}`;
  };

  const formatMeters = (meters: number | null) => {
    if (meters === null) return '-- m';
    return `${meters.toLocaleString()} m`;
  };

  const getElevationColor = (elevation: number | null) => {
    if (elevation === null) return 'var(--color-text-muted)';
    if (elevation < 0) return 'var(--color-danger)';
    return 'var(--color-hud-text)';
  };

  return (
    <div
      className="hud-container"
      style={{
        bottom: '12px',
        left: '12px',
        fontSize: 'var(--font-size-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--spacing-1)',
        minWidth: '280px',
        pointerEvents: 'auto',
      }}
    >
      {/* HUD Header Bar & Collapse Toggle */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: isExpanded ? '1px solid var(--color-hud-border)' : 'none',
          paddingBottom: isExpanded ? 'var(--spacing-1)' : 0,
          marginBottom: isExpanded ? '2px' : 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
          <span className="readout-label" style={{ fontSize: 'var(--font-size-xs)' }}>GRID (MGRS)</span>
          <span style={{ color: 'var(--color-text)', fontWeight: 'bold' }}>{coords.mgrsString}</span>
        </div>
        <button
          onClick={() => setIsExpanded((prev) => !prev)}
          className="btn-ghost"
          style={{
            color: 'var(--color-hud-text)',
            padding: '0 2px',
            marginLeft: 'var(--spacing-3)',
            lineHeight: 1,
            fontSize: 'var(--font-size-sm)',
          }}
          title={isExpanded ? 'Hide HUD Details' : 'Show HUD Details'}
        >
          {isExpanded ? '▼' : '▲'}
        </button>
      </div>

      {/* Collapsible Telemetry & Map Source Readout */}
      {isExpanded && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="readout-label" style={{ fontSize: 'var(--font-size-xs)' }}>SOURCE</span>
            <span style={{ color: 'var(--color-info)', fontWeight: '500' }}>{activeBaseMapName}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="readout-label" style={{ fontSize: 'var(--font-size-xs)' }}>LAT/LON</span>
            <span className="readout-value">
              {formatDegrees(coords.lat, 'N', 'S')} {formatDegrees(coords.lon, 'E', 'W')}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="readout-label" style={{ fontSize: 'var(--font-size-xs)' }}>DEC DEG</span>
            <span className="readout-value">
              {coords.lat !== null ? coords.lat.toFixed(6) : '--.------'},{' '}
              {coords.lon !== null ? coords.lon.toFixed(6) : '--.------'}
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              borderTop: '1px solid var(--color-border)',
              paddingTop: 'var(--spacing-1)',
              marginTop: '2px',
            }}
          >
            <div>
              <span className="readout-label" style={{ fontSize: 'var(--font-size-xs)' }}>ELEV: </span>
              <span
                style={{
                  color: getElevationColor(coords.elevation),
                  fontWeight: coords.elevation && coords.elevation < 0 ? 'bold' : 'normal',
                }}
              >
                {formatMeters(coords.elevation)}
              </span>
            </div>
            <div>
              <span className="readout-label" style={{ fontSize: 'var(--font-size-xs)' }}>ALT (EYE): </span>
              <span style={{ color: 'var(--color-info)' }}>{formatMeters(coords.cameraAlt)}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );

};