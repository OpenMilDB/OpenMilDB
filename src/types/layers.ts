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
