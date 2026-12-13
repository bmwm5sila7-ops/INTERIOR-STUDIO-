export type AppSection =
  | 'home'
  | 'studio'
  | 'catalog'
  | 'materials'
  | 'lighting'
  | 'projects';

export type RoomTemplateId = 'living' | 'bedroom' | 'kitchen' | 'office';

export type FurnitureCategory =
  | 'seating'
  | 'tables'
  | 'bedroom'
  | 'kitchen'
  | 'office'
  | 'lighting'
  | 'decor';

export type MaterialSurfaceGroup = 'wall' | 'floor' | 'furniture';

export type TexturePatternType =
  | 'plaster'
  | 'matte_paint'
  | 'limewash'
  | 'oak_parquet'
  | 'walnut_plank'
  | 'travertine'
  | 'concrete'
  | 'terrazzo'
  | 'boucle'
  | 'linen'
  | 'leather'
  | 'oak_wood'
  | 'walnut_wood'
  | 'sage_lacquer'
  | 'brass'
  | 'matte_steel'
  | 'wool_rug'
  | 'alabaster';

export interface MaterialOption {
  id: string;
  name: string;
  group: MaterialSurfaceGroup;
  color: string;
  secondaryColor?: string;
  roughness: number;
  metalness: number;
  pattern: TexturePatternType;
  pricePerSqm?: number; // For wall/floor estimation
  description: string;
}

export interface CatalogItem {
  id: string;
  modelType:
    | 'sofa_boucle'
    | 'lounge_chair'
    | 'coffee_table_travertine'
    | 'dining_table_oak'
    | 'dining_chair'
    | 'platform_bed'
    | 'nightstand_walnut'
    | 'wardrobe_oak'
    | 'kitchen_island'
    | 'bar_stool'
    | 'kitchen_cabinet'
    | 'office_desk'
    | 'office_chair'
    | 'bookshelf_oak'
    | 'pendant_lamp'
    | 'floor_lamp'
    | 'desk_lamp'
    | 'wall_sconce'
    | 'olive_plant'
    | 'wool_rug'
    | 'wall_art'
    | 'ceramic_plinth';
  name: string;
  category: FurnitureCategory;
  categoryLabel: string;
  dimensions: {
    width: number; // meters
    depth: number; // meters
    height: number; // meters
  };
  defaultMaterialId: string;
  availableMaterialIds: string[];
  price: number; // UZS (so'm)
  isLightSource?: boolean;
  mountType?: 'floor' | 'wall' | 'ceiling';
  defaultElevation?: number;
  image?: string;
  description: string;
}

export interface PlacedItem {
  instanceId: string;
  catalogId: string;
  name: string;
  position: { x: number; y: number; z: number };
  rotationY: number; // radians
  scale: number; // uniform multiplier (0.6 - 1.6)
  materialId: string;
  lightEnabled?: boolean;
}

export type LightingMood = 'morning' | 'daylight' | 'evening';

export interface DesignVariant {
  id: 'A' | 'B';
  label: string;
  roomDimensions: {
    width: number;
    depth: number;
    height: number;
  };
  wallMaterialId: string;
  floorMaterialId: string;
  lightingMood: LightingMood;
  items: PlacedItem[];
}

export interface RoomTemplate {
  id: RoomTemplateId;
  name: string;
  subtitle: string;
  areaSqm: number;
  dimensions: { width: number; depth: number; height: number };
  image: string;
  description: string;
  variantA: DesignVariant;
  variantB: DesignVariant;
}

export interface StudioProject {
  id: string;
  name: string;
  templateId: RoomTemplateId;
  updatedAt: string;
  createdAt: string;
  activeVariant: 'A' | 'B';
  variantA: DesignVariant;
  variantB: DesignVariant;
}

export type CameraMode = '3d' | 'top';
export type TransformMode = 'translate' | 'rotate' | 'scale';
export type StudioViewMode = 'single' | 'compare';
