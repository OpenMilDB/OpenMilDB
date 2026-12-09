import { useEffect, useRef, useState } from 'react';
import { dbService } from '../services/dbService';
import { CountryCapital } from '@shared/types';

/**
 * Hook to render capital city star icons and labels on the Cesium globe.
 * Only renders stars for records where precise capital coordinates are available.
 */
export function useCapitalLayer(viewer: any, isReady: boolean) {
  const [capitals, setCapitals] = useState<CountryCapital[]>([]);
  const entitiesRef = useRef<any[]>([]);

  useEffect(() => {
    if (!isReady) return;
    
    // Fetch capital data from the Electron main process
    dbService.getCapitals().then(data => {
      setCapitals(data);
    }).catch(err => {
      console.error('Failed to fetch capitals:', err);
    });
  }, [isReady]);

  useEffect(() => {
    if (!isReady || !viewer || viewer.isDestroyed() || capitals.length === 0) return;

    const Cesium = (window as any).Cesium;
    if (!Cesium) return;

    // SVG for a gold star icon
    const starSvg = `data:image/svg+xml;base64,${btoa(`
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="#FFD700" stroke="#000000" stroke-width="1.5">
        <path d="M12 .587l3.668 7.431 8.2 1.192-5.934 5.784 1.4 8.168L12 18.896l-7.334 3.866 1.4-8.168L.132 9.21l8.2-1.192z"/>
      </svg>
    `)}`;

    // Clear any existing entities before re-adding
    entitiesRef.current.forEach(entity => viewer.entities.remove(entity));
    entitiesRef.current = [];

    capitals.forEach((cap) => {
      // REQUIREMENT: Render star icon at the location of each capital unless its null.
      // We check capitalLat/Lon explicitly rather than displayLat/Lon.
      if (cap.capitalLat !== null && cap.capitalLon !== null) {
        const entity = viewer.entities.add({
          id: `capital-${cap.isoCode}`,
          name: `${cap.capital}, ${cap.name}`,
          position: Cesium.Cartesian3.fromDegrees(cap.capitalLon, cap.capitalLat),
          
          billboard: {
            image: starSvg,
            width: 20,
            height: 20,
            horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
            verticalOrigin: Cesium.VerticalOrigin.CENTER,
            heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
            // Fade out and shrink as we zoom out
            scaleByDistance: new Cesium.NearFarScalar(1.5e2, 1.5, 8.0e6, 0.5),
            translucencyByDistance: new Cesium.NearFarScalar(1.5e2, 1.0, 1.2e7, 0.0),
          },

          label: {
            text: cap.capital,
            font: '12px Consolas, monospace',
            fillColor: Cesium.Color.WHITE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            verticalOrigin: Cesium.VerticalOrigin.TOP,
            pixelOffset: new Cesium.Cartesian2(0, 12),
            // Only show labels when zoomed in reasonably close
            distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 5.0e6),
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          }
        });
        
        entitiesRef.current.push(entity);
      }
    });

    return () => {
      if (viewer && !viewer.isDestroyed()) {
        entitiesRef.current.forEach(entity => viewer.entities.remove(entity));
      }
      entitiesRef.current = [];
    };
  }, [viewer, isReady, capitals]);
}
