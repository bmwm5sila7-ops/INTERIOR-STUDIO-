import { CATALOG_MAP, MATERIAL_MAP, ROOM_TEMPLATES } from '../data/catalog';
import type { DesignVariant, StudioProject } from '../types/studio';

const PROJECTS_STORAGE_KEY = 'interior_studio_projects_v1';
const ACTIVE_PROJECT_KEY = 'interior_studio_active_project_v1';

export function cloneVariant(variant: DesignVariant): DesignVariant {
  return {
    ...variant,
    roomDimensions: { ...variant.roomDimensions },
    items: variant.items.map((item) => ({
      ...item,
      position: { ...item.position },
    })),
  };
}

export function cloneProject(project: StudioProject): StudioProject {
  return {
    ...project,
    variantA: cloneVariant(project.variantA),
    variantB: cloneVariant(project.variantB),
  };
}

export function createProjectFromTemplate(templateId: string, customName?: string): StudioProject {
  const tpl = ROOM_TEMPLATES.find((t) => t.id === templateId) || ROOM_TEMPLATES[0];
  const now = new Date().toISOString();
  return {
    id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: customName || `${tpl.name} loyihasi`,
    templateId: tpl.id,
    createdAt: now,
    updatedAt: now,
    activeVariant: 'A',
    variantA: cloneVariant(tpl.variantA),
    variantB: cloneVariant(tpl.variantB),
  };
}

export function loadSavedProjects(): StudioProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) {
      // Seed initial sample project so Saved Projects is immediately meaningful
      const initial = createProjectFromTemplate('living', 'Toshkent Loft — Mehmonxona');
      saveProjectsList([initial]);
      return [initial];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return [];
  } catch {
    return [];
  }
}

export function saveProjectsList(projects: StudioProject[]): void {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
  } catch (err) {
    console.warn('localStorage saqlashda xatolik:', err);
  }
}

export function loadActiveProject(): StudioProject {
  try {
    const raw = localStorage.getItem(ACTIVE_PROJECT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StudioProject;
      if (parsed && parsed.variantA && parsed.variantB) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  const saved = loadSavedProjects();
  if (saved.length > 0) return cloneProject(saved[0]);
  return createProjectFromTemplate('living', 'Toshkent Loft — Mehmonxona');
}

export function persistActiveProject(project: StudioProject): void {
  try {
    localStorage.setItem(ACTIVE_PROJECT_KEY, JSON.stringify(project));
  } catch (err) {
    console.warn('Faol loyihani saqlashda xatolik:', err);
  }
}

export interface VariantCostBreakdown {
  furnitureTotal: number;
  finishesTotal: number;
  grandTotal: number;
  itemCount: number;
  floorAreaSqm: number;
  wallAreaSqm: number;
}

export function calculateVariantCost(variant: DesignVariant): VariantCostBreakdown {
  let furnitureTotal = 0;
  for (const item of variant.items) {
    const catalog = CATALOG_MAP.get(item.catalogId);
    if (catalog) {
      furnitureTotal += catalog.price;
    }
  }

  const floorAreaSqm = variant.roomDimensions.width * variant.roomDimensions.depth;
  const wallAreaSqm =
    (variant.roomDimensions.width + variant.roomDimensions.depth) * variant.roomDimensions.height;

  const floorMat = MATERIAL_MAP.get(variant.floorMaterialId);
  const wallMat = MATERIAL_MAP.get(variant.wallMaterialId);

  const floorCost = Math.round(floorAreaSqm * (floorMat?.pricePerSqm ?? 380000));
  const wallCost = Math.round(wallAreaSqm * (wallMat?.pricePerSqm ?? 120000));
  const finishesTotal = floorCost + wallCost;

  return {
    furnitureTotal,
    finishesTotal,
    grandTotal: furnitureTotal + finishesTotal,
    itemCount: variant.items.length,
    floorAreaSqm: Number(floorAreaSqm.toFixed(1)),
    wallAreaSqm: Number(wallAreaSqm.toFixed(1)),
  };
}
