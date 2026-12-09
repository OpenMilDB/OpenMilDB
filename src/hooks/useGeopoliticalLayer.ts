import { useEffect, useRef, useState } from 'react';
import { dbService } from '../services/dbService';
import { CountryCapital } from '@shared/types';

/**
 * Hook to render country flags at centroids and star icons at capitals on the Cesium globe.
 * Managed as a single toggleable layer.
 */
export function useGeopoliticalLayer(viewer: any, isReady: boolean, visible: boolean) {
  const [capitals, setCapitals] = useState<CountryCapital[]>([]);
  const entitiesRef = useRef<any[]>([]);

  useEffect(() => {
    if (!isReady) return;
    
    // Fetch capital/country data from the Electron main process
    dbService.getCapitals().then(data => {
      setCapitals(data);
    }).catch(err => {
      console.error('Failed to fetch geopolitical data:', err);
    });
  }, [isReady]);

  useEffect(() => {
    if (!isReady || !viewer || viewer.isDestroyed()) return;

    const Cesium = (window as any).Cesium;
    if (!Cesium) return;

    // Clear any existing entities before re-adding or if hidden
    entitiesRef.current.forEach(entity => viewer.entities.remove(entity));
    entitiesRef.current = [];

    if (!visible || capitals.length === 0) return;

    // SVG for a gold star icon
    const starSvg = `data:image/svg+xml;base64,${btoa(`
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="#FFD700" stroke="#000000" stroke-width="1.5">
        <path d="M12 .587l3.668 7.431 8.2 1.192-5.934 5.784 1.4 8.168L12 18.896l-7.334 3.866 1.4-8.168L.132 9.21l8.2-1.192z"/>
      </svg>
    `)}`;

    capitals.forEach((cap) => {
      // 1. Render FLAG at Country Centroid (lat/lon)
      // Only render if flagPath is provided
      if (cap.flagPath) {
        const flagEntity = viewer.entities.add({
          id: `flag-${cap.isoCode}`,
          name: `${cap.name} (Flag)`,
          position: Cesium.Cartesian3.fromDegrees(cap.lon, cap.lat),
          billboard: {
            image: cap.flagPath,
            width: 24,
            height: 16,
            horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
            // Show flags more prominently when zoomed out
            scaleByDistance: new Cesium.NearFarScalar(1.5e2, 1.0, 1.5e7, 0.5),
            translucencyByDistance: new Cesium.NearFarScalar(5.0e6, 1.0, 1.5e7, 0.0),
          },
          label: {
            text: cap.name,
            font: '10px Consolas, monospace',
            fillColor: Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            verticalOrigin: Cesium.VerticalOrigin.TOP,
            pixelOffset: new Cesium.Cartesian2(0, 4),
            distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 8.0e6),
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          }
        });
        entitiesRef.current.push(flagEntity);
      }

      // 2. Render STAR at Capital (if distinct and available)
      if (cap.capitalLat !== null && cap.capitalLon !== null) {
        const starEntity = viewer.entities.add({
          id: `capital-${cap.isoCode}`,
          name: `${cap.capital}, ${cap.name}`,
          position: Cesium.Cartesian3.fromDegrees(cap.capitalLon, cap.capitalLat),
          billboard: {
            image: starSvg,
            width: 18,
            height: 18,
            horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
            verticalOrigin: Cesium.VerticalOrigin.CENTER,
            heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
            scaleByDistance: new Cesium.NearFarScalar(1.5e2, 1.2, 8.0e6, 0.4),
            translucencyByDistance: new Cesium.NearFarScalar(1.5e2, 1.0, 1.2e7, 0.0),
          },
          label: {
            text: cap.capital,
            font: '12px Consolas, monospace',
            fillColor: Cesium.Color.YELLOW,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            verticalOrigin: Cesium.VerticalOrigin.TOP,
            pixelOffset: new Cesium.Cartesian2(0, 10),
            distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 4.0e6),
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          }
        });
        entitiesRef.current.push(starEntity);
      }
    });

    return () => {
      if (viewer && !viewer.isDestroyed()) {
        entitiesRef.current.forEach(entity => viewer.entities.remove(entity));
      }
      entitiesRef.current = [];
    };
  }, [viewer, isReady, capitals, visible]);
}
