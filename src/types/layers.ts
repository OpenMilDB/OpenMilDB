export interface BaseMapOption {
  id: string;
  name: string;
  category: 'map' | 'imagery';
  type: string;
  url?: string;
  assetId?: number;
}

export interface OverlayOption {
  id: string;
  name: string;
  type: string;
  url: string;
  visible: boolean;
  requiresCartoKey?: boolean;
  alpha?: number;
}

export interface LayerPickerProps {
  baseMaps: BaseMapOption[];
  activeBaseMapId: string;
  onSelectBaseMap: (id: string) => void;
  overlays: OverlayOption[];
  onToggleOverlay: (id: string) => void;
  terrainEnabled: boolean;
  onToggleTerrain: () => void;
  sunlightEnabled: boolean;
  onToggleSunlight: () => void;
  hillshadingEnabled: boolean;
  onToggleHillshading: () => void;
  onTiltChange: (deltaDegrees: number) => void;
  onResetTilt: () => void;
  onResetNorthNadir: () => void;
}
