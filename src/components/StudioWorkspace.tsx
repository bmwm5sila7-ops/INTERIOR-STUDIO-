import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Columns2,
  Copy,
  Download,
  Eye,
  FileJson,
  Lamp,
  Lightbulb,
  Maximize2,
  Move,
  PaintBucket,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Sofa,
  Sun,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  CATALOG_ITEMS,
  CATALOG_MAP,
  formatUZS,
  MATERIAL_MAP,
  MATERIALS,
  ROOM_TEMPLATES,
} from '../data/catalog';
import { StudioSceneManager } from '../engine/StudioSceneManager';
import type {
  CameraMode,
  CatalogItem,
  DesignVariant,
  LightingMood,
  PlacedItem,
  RoomTemplateId,
  StudioProject,
  StudioViewMode,
  TransformMode,
} from '../types/studio';
import { calculateVariantCost } from '../utils/storage';
import { CatalogItemIllustration } from './CatalogItemIllustration';

interface StudioWorkspaceProps {
  project: StudioProject;
  selectedInstanceId: string | null;
  canUndo: boolean;
  canRedo: boolean;
  onSelectItem: (instanceId: string | null) => void;
  onSwitchVariant: (variantId: 'A' | 'B') => void;
  onCopyVariantAToB: () => void;
  onChangeTemplate: (templateId: RoomTemplateId) => void;
  onRenameProject: (name: string) => void;
  onAddItem: (item: CatalogItem) => void;
  onUpdateItem: (instanceId: string, patch: Partial<PlacedItem>, recordHistory?: boolean) => void;
  onDuplicateItem: (instanceId: string) => void;
  onDeleteItem: (instanceId: string) => void;
  onChangeWallMaterial: (materialId: string) => void;
  onChangeFloorMaterial: (materialId: string) => void;
  onChangeLightingMood: (mood: LightingMood) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSaveProject: () => void;
  onExportJSON: () => void;
  onNotify: (message: string) => void;
}

type DockTab = 'furniture' | 'surfaces' | 'lighting' | 'budget';

export const StudioWorkspace: React.FC<StudioWorkspaceProps> = ({
  project,
  selectedInstanceId,
  canUndo,
  canRedo,
  onSelectItem,
  onSwitchVariant,
  onCopyVariantAToB,
  onChangeTemplate,
  onRenameProject,
  onAddItem,
  onUpdateItem,
  onDuplicateItem,
  onDeleteItem,
  onChangeWallMaterial,
  onChangeFloorMaterial,
  onChangeLightingMood,
  onUndo,
  onRedo,
  onSaveProject,
  onExportJSON,
  onNotify,
}) => {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const managerRef = useRef<StudioSceneManager | null>(null);

  const [viewMode, setViewMode] = useState<StudioViewMode>('single');
  const [cameraMode, setCameraMode] = useState<CameraMode>('3d');
  const [transformMode, setTransformMode] = useState<TransformMode>('translate');
  const [dockOpen, setDockOpen] = useState(true);
  const [dockTab, setDockTab] = useState<DockTab>('furniture');
  const [catalogCategory, setCatalogCategory] = useState<string>('all');
  const [contextLost, setContextLost] = useState(false);

  // Refs for stable callbacks inside Three.js event listeners
  const callbacksRef = useRef({
    onSelectItem,
    onUpdateItem,
    activeVariant: project.activeVariant,
  });
  callbacksRef.current = {
    onSelectItem,
    onUpdateItem,
    activeVariant: project.activeVariant,
  };

  // Mount Three.js SceneManager once
  useEffect(() => {
    const el = canvasMountRef.current;
    if (!el) return;

    const mgr = new StudioSceneManager(el, {
      onSelectItem: (id) => {
        callbacksRef.current.onSelectItem(id);
      },
      onTransformCommit: (_variantId, instanceId, patch) => {
        callbacksRef.current.onUpdateItem(instanceId, patch, true);
      },
      onContextLost: (lost) => setContextLost(lost),
    });

    managerRef.current = mgr;
    mgr.syncVariant(project.variantA);
    mgr.syncVariant(project.variantB);
    mgr.setActiveVariant(project.activeVariant);

    return () => {
      mgr.dispose();
      managerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync Variant A & B to Three.js whenever state changes
  useEffect(() => {
    const mgr = managerRef.current;
    if (!mgr) return;
    mgr.syncVariant(project.variantA);
    mgr.syncVariant(project.variantB);
  }, [project.variantA, project.variantB]);

  useEffect(() => {
    managerRef.current?.setActiveVariant(project.activeVariant);
  }, [project.activeVariant]);

  useEffect(() => {
    managerRef.current?.setSelectedItem(selectedInstanceId);
  }, [selectedInstanceId]);

  useEffect(() => {
    managerRef.current?.setViewMode(viewMode);
  }, [viewMode]);

  useEffect(() => {
    managerRef.current?.setCameraMode(cameraMode);
  }, [cameraMode]);

  useEffect(() => {
    managerRef.current?.setTransformMode(transformMode);
  }, [transformMode]);

  // Keyboard shortcuts: H toggle dock, Ctrl/Cmd+Z undo, Ctrl/Cmd+Y redo, Delete remove item
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        onUndo();
      } else if (
        ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') ||
        ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        onRedo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedInstanceId) {
        e.preventDefault();
        onDeleteItem(selectedInstanceId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onUndo, onRedo, onDeleteItem, selectedInstanceId]);

  const activeVariant: DesignVariant =
    project.activeVariant === 'A' ? project.variantA : project.variantB;

  const selectedItem = useMemo(
    () => activeVariant.items.find((i) => i.instanceId === selectedInstanceId) || null,
    [activeVariant.items, selectedInstanceId],
  );

  const selectedCatalog = selectedItem ? CATALOG_MAP.get(selectedItem.catalogId) : undefined;

  const costA = useMemo(() => calculateVariantCost(project.variantA), [project.variantA]);
  const costB = useMemo(() => calculateVariantCost(project.variantB), [project.variantB]);
  const activeCost = project.activeVariant === 'A' ? costA : costB;

  const wallMaterials = useMemo(() => MATERIALS.filter((m) => m.group === 'wall'), []);
  const floorMaterials = useMemo(() => MATERIALS.filter((m) => m.group === 'floor'), []);
  const furnitureMaterials = useMemo(() => MATERIALS.filter((m) => m.group === 'furniture'), []);

  const filteredCatalog = useMemo(() => {
    if (catalogCategory === 'all') return CATALOG_ITEMS;
    return CATALOG_ITEMS.filter((i) => i.category === catalogCategory);
  }, [catalogCategory]);

  const lightingAndDecor = useMemo(
    () => CATALOG_ITEMS.filter((i) => i.category === 'lighting' || i.category === 'decor'),
    [],
  );

  const handleExportPNG = () => {
    const mgr = managerRef.current;
    if (!mgr) return;
    const dataUrl = mgr.exportPNG();
    const link = document.createElement('a');
    const safeName = project.name.toLowerCase().replace(/[^a-z0-9-_]+/gi, '_');
    link.download = `${safeName || 'interior_studio'}.png`;
    link.href = dataUrl;
    link.click();
    onNotify('Dizayn PNG formatida yuklab olindi');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] min-h-[580px] bg-[#F2EFE8] overflow-hidden">
      {/* Studio Top Control Bar */}
      <div className="bg-[#FAF9F6] border-b border-[#E5E0D8] px-3 md:px-5 py-2 flex flex-wrap items-center justify-between gap-2.5 z-20">
        {/* Left: Project Name + Room Template */}
        <div className="flex items-center gap-2 min-w-0">
          <input
            type="text"
            value={project.name}
            onChange={(e) => onRenameProject(e.target.value)}
            aria-label="Loyiha nomi"
            className="w-36 sm:w-48 px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#E5E0D8] rounded-md text-[#1C1B18] truncate focus:outline-none focus:border-[#2D4A3E]"
          />

          <select
            value={project.templateId}
            onChange={(e) => onChangeTemplate(e.target.value as RoomTemplateId)}
            aria-label="Xona shabloni"
            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-[#E5E0D8] rounded-md text-[#1C1B18] focus:outline-none focus:border-[#2D4A3E] cursor-pointer"
          >
            {ROOM_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {/* Center: Variant A / B / Compare + View & Transform Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Variant Switcher */}
          <div className="flex items-center p-0.5 bg-[#EFECE5] rounded-lg">
            <button
              type="button"
              onClick={() => onSwitchVariant('A')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                project.activeVariant === 'A'
                  ? 'bg-white text-[#1C1B18] shadow-xs'
                  : 'text-[#5A564E] hover:text-[#1C1B18]'
              }`}
            >
              Variant A
            </button>
            <button
              type="button"
              onClick={() => onSwitchVariant('B')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                project.activeVariant === 'B'
                  ? 'bg-white text-[#1C1B18] shadow-xs'
                  : 'text-[#5A564E] hover:text-[#1C1B18]'
              }`}
            >
              Variant B
            </button>
          </div>

          {/* Single vs Side-by-Side Compare */}
          <button
            type="button"
            onClick={() => setViewMode((v) => (v === 'single' ? 'compare' : 'single'))}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'compare'
                ? 'bg-[#2D4A3E] text-white border-[#2D4A3E]'
                : 'bg-white text-[#1C1B18] border-[#E5E0D8] hover:bg-[#EFECE5]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>Solishtirish</span>
          </button>

          {/* 3D vs Top-Down */}
          <div className="flex items-center p-0.5 bg-[#EFECE5] rounded-lg">
            <button
              type="button"
              onClick={() => setCameraMode('3d')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                cameraMode === '3d'
                  ? 'bg-white text-[#1C1B18] shadow-xs'
                  : 'text-[#5A564E] hover:text-[#1C1B18]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>3D</span>
            </button>
            <button
              type="button"
              onClick={() => setCameraMode('top')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                cameraMode === 'top'
                  ? 'bg-white text-[#1C1B18] shadow-xs'
                  : 'text-[#5A564E] hover:text-[#1C1B18]'
              }`}
            >
              Yuqoridan
            </button>
          </div>

          {/* Transform Mode */}
          <div className="hidden sm:flex items-center p-0.5 bg-[#EFECE5] rounded-lg">
            <button
              type="button"
              title="Ko‘chirish"
              onClick={() => setTransformMode('translate')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                transformMode === 'translate'
                  ? 'bg-white text-[#1C1B18] shadow-xs'
                  : 'text-[#5A564E]'
              }`}
            >
              <Move className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Ko‘chirish</span>
            </button>
            <button
              type="button"
              title="Aylantirish"
              onClick={() => setTransformMode('rotate')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                transformMode === 'rotate'
                  ? 'bg-white text-[#1C1B18] shadow-xs'
                  : 'text-[#5A564E]'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Aylantirish</span>
            </button>
            <button
              type="button"
              title="O‘lcham"
              onClick={() => setTransformMode('scale')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                transformMode === 'scale'
                  ? 'bg-white text-[#1C1B18] shadow-xs'
                  : 'text-[#5A564E]'
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">O‘lcham</span>
            </button>
          </div>
        </div>

        {/* Right: Undo/Redo, Cost, Save & Export */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Ortga qaytarish (Ctrl+Z)"
            className="p-1.5 rounded-md bg-white border border-[#E5E0D8] text-[#1C1B18] disabled:opacity-40 hover:bg-[#EFECE5] cursor-pointer disabled:cursor-not-allowed"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Oldinga qaytarish (Ctrl+Y)"
            className="p-1.5 rounded-md bg-white border border-[#E5E0D8] text-[#1C1B18] disabled:opacity-40 hover:bg-[#EFECE5] cursor-pointer disabled:cursor-not-allowed"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => managerRef.current?.resetCamera()}
            title="Kamerani tiklash"
            className="p-1.5 rounded-md bg-white border border-[#E5E0D8] text-[#1C1B18] hover:bg-[#EFECE5] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <div className="hidden md:block px-2.5 py-1 bg-[#EFECE5] rounded-md text-xs font-semibold text-[#1C1B18] tabular-nums whitespace-nowrap">
            {formatUZS(activeCost.grandTotal)}
          </div>

          <button
            type="button"
            onClick={onSaveProject}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#2D4A3E] text-white text-xs font-medium rounded-md hover:bg-[#223930] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Saqlash</span>
          </button>

          <button
            type="button"
            onClick={handleExportPNG}
            title="PNG rasmga eksport qilish"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#E5E0D8] text-[#1C1B18] text-xs font-medium rounded-md hover:bg-[#EFECE5] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>

          <button
            type="button"
            onClick={onExportJSON}
            title="To‘liq loyiha JSON eksport"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#E5E0D8] text-[#1C1B18] text-xs font-medium rounded-md hover:bg-[#EFECE5] transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Main 3D Viewport Area */}
      <div className="relative flex-1 w-full overflow-hidden">
        {/* Isolated WebGL Canvas Mount */}
        <div ref={canvasMountRef} className="w-full h-full" />

        {/* WebGL Context Lost Recovery Banner */}
        {contextLost && (
          <div className="absolute inset-0 bg-[#F2EFE8] flex items-center justify-center p-6 z-30">
            <div className="max-w-md text-center bg-white border border-[#E5E0D8] rounded-xl p-6">
              <p className="text-base font-semibold text-[#1C1B18]">
                3D grafik konteksti vaqtincha to‘xtatildi
              </p>
              <p className="text-sm text-[#5A564E] mt-2">
                Brauzer WebGL xotirasini tiklagach sahna avtomatik qayta ishga tushadi.
              </p>
            </div>
          </div>
        )}

        {/* Comparison Split Divider & Variant Cost Overlay */}
        {viewMode === 'compare' && (
          <>
            <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-[#1C1B18]/25 z-10" />
            <div className="absolute top-3 left-3 z-10 bg-[#FAF9F6] border border-[#E5E0D8] rounded-lg px-3 py-2 text-xs">
              <div className="font-semibold text-[#1C1B18]">
                Variant A {project.activeVariant === 'A' ? '· Faol' : ''}
              </div>
              <div className="text-[#5A564E] tabular-nums mt-0.5">
                {formatUZS(costA.grandTotal)} · {costA.itemCount} buyum
              </div>
            </div>

            <div className="absolute top-3 right-3 z-10 bg-[#FAF9F6] border border-[#E5E0D8] rounded-lg px-3 py-2 text-xs text-right">
              <div className="font-semibold text-[#1C1B18]">
                Variant B {project.activeVariant === 'B' ? '· Faol' : ''}
              </div>
              <div className="text-[#5A564E] tabular-nums mt-0.5">
                {formatUZS(costB.grandTotal)} · {costB.itemCount} buyum
              </div>
            </div>

            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 bg-[#FAF9F6] border border-[#E5E0D8] rounded-lg px-3 py-1.5 text-xs">
              <span className="text-[#5A564E]">Farq:</span>
              <span className="font-semibold text-[#1C1B18] tabular-nums">
                {formatUZS(Math.abs(costA.grandTotal - costB.grandTotal))}
              </span>
              <button
                type="button"
                onClick={onCopyVariantAToB}
                className="ml-1 px-2 py-0.5 bg-[#EFECE5] text-[#1C1B18] rounded hover:bg-[#E2DDD2] font-medium cursor-pointer whitespace-nowrap"
              >
                A → B nusxalash
              </button>
            </div>
          </>
        )}

        {/* Single-mode subtle corner helper */}
        {viewMode === 'single' && !selectedItem && (
          <div className="pointer-events-none absolute top-3 left-3 z-10 bg-[#FAF9F6]/95 border border-[#E5E0D8] rounded-lg px-3 py-1.5 text-xs text-[#5A564E]">
            {activeVariant.label} · {activeVariant.roomDimensions.width} ×{' '}
            {activeVariant.roomDimensions.depth} m · Tahrirlash uchun mebelga bosing
          </div>
        )}

        {/* Selected Object Properties Inspector Panel */}
        {selectedItem && selectedCatalog && (
          <aside
            aria-label="Tanlangan obyekt xususiyatlari"
            className="absolute top-3 right-3 z-20 w-72 sm:w-80 max-h-[calc(100%-80px)] overflow-y-auto studio-scroll bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E5E0D8]">
              <div>
                <div className="text-[11px] text-[#5A564E]">{selectedCatalog.categoryLabel}</div>
                <h2 className="text-sm font-semibold text-[#1C1B18] mt-0.5">
                  {selectedItem.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectItem(null)}
                aria-label="Panelni yopish"
                className="p-1 text-[#5A564E] hover:text-[#1C1B18] rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Required Fields: Nomi, O‘lcham, Material, Narx */}
            <div className="py-3 border-b border-[#E5E0D8] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#5A564E]">O‘lcham (E × Ch × B)</span>
                <span className="font-medium text-[#1C1B18] tabular-nums">
                  {Math.round(selectedCatalog.dimensions.width * 100 * selectedItem.scale)} ×{' '}
                  {Math.round(selectedCatalog.dimensions.depth * 100 * selectedItem.scale)} ×{' '}
                  {Math.round(selectedCatalog.dimensions.height * 100 * selectedItem.scale)} sm
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5A564E]">Material</span>
                <span className="font-medium text-[#1C1B18]">
                  {MATERIAL_MAP.get(selectedItem.materialId)?.name || 'Standart'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5A564E]">Narx (katalog)</span>
                <span className="font-semibold text-[#1C1B18] tabular-nums">
                  {formatUZS(selectedCatalog.price)}
                </span>
              </div>
            </div>

            {/* Material Swatches */}
            <div className="py-3 border-b border-[#E5E0D8]">
              <div className="text-xs font-medium text-[#1C1B18] mb-2">
                Materialni almashtirish
              </div>
              <div className="flex flex-wrap gap-2">
                {(selectedCatalog.availableMaterialIds.length > 0
                  ? selectedCatalog.availableMaterialIds
                  : furnitureMaterials.map((m) => m.id)
                ).map((matId) => {
                  const mat = MATERIAL_MAP.get(matId);
                  if (!mat) return null;
                  const active = selectedItem.materialId === matId;
                  return (
                    <button
                      key={matId}
                      type="button"
                      title={mat.name}
                      onClick={() => onUpdateItem(selectedItem.instanceId, { materialId: matId }, true)}
                      className={`w-7 h-7 rounded-md border transition-transform cursor-pointer ${
                        active
                          ? 'border-[#2D4A3E] ring-2 ring-[#2D4A3E]/30 scale-105'
                          : 'border-[#1C1B18]/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: mat.color }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Position, Rotation & Scale Controls */}
            <div className="py-3 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[#5A564E] mb-1">X o‘qi (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={selectedItem.position.x}
                    onChange={(e) =>
                      onUpdateItem(
                        selectedItem.instanceId,
                        {
                          position: {
                            ...selectedItem.position,
                            x: Number(e.target.value) || 0,
                          },
                        },
                        true,
                      )
                    }
                    className="w-full px-2 py-1.5 bg-white border border-[#E5E0D8] rounded-md tabular-nums text-[#1C1B18]"
                  />
                </div>
                <div>
                  <label className="block text-[#5A564E] mb-1">Z o‘qi (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={selectedItem.position.z}
                    onChange={(e) =>
                      onUpdateItem(
                        selectedItem.instanceId,
                        {
                          position: {
                            ...selectedItem.position,
                            z: Number(e.target.value) || 0,
                          },
                        },
                        true,
                      )
                    }
                    className="w-full px-2 py-1.5 bg-white border border-[#E5E0D8] rounded-md tabular-nums text-[#1C1B18]"
                  />
                </div>
              </div>

              {(selectedCatalog.mountType === 'wall' || selectedCatalog.mountType === 'ceiling') && (
                <div>
                  <div className="flex justify-between text-[#5A564E] mb-1">
                    <span>Balandlik (Y)</span>
                    <span className="tabular-nums">{selectedItem.position.y.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min="0.3"
                    max="2.7"
                    step="0.05"
                    value={selectedItem.position.y}
                    onChange={(e) =>
                      onUpdateItem(
                        selectedItem.instanceId,
                        {
                          position: {
                            ...selectedItem.position,
                            y: Number(e.target.value),
                          },
                        },
                        true,
                      )
                    }
                    className="w-full accent-[#2D4A3E]"
                  />
                </div>
              )}

              <div>
                <div className="flex justify-between text-[#5A564E] mb-1">
                  <span>Burilish burchagi</span>
                  <span className="tabular-nums">
                    {Math.round(((selectedItem.rotationY * 180) / Math.PI) % 360)}°
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min="0"
                    max="360"
                    step="5"
                    value={Math.round(((selectedItem.rotationY * 180) / Math.PI + 360) % 360)}
                    onChange={(e) =>
                      onUpdateItem(
                        selectedItem.instanceId,
                        { rotationY: (Number(e.target.value) * Math.PI) / 180 },
                        true,
                      )
                    }
                    className="flex-1 accent-[#2D4A3E]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateItem(
                        selectedItem.instanceId,
                        { rotationY: selectedItem.rotationY + Math.PI / 4 },
                        true,
                      )
                    }
                    className="px-2 py-1 bg-[#EFECE5] rounded text-[11px] font-medium hover:bg-[#E2DDD2] cursor-pointer"
                  >
                    +45°
                  </button>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[#5A564E] mb-1">
                  <span>O‘lcham masshtabi</span>
                  <span className="tabular-nums">{Math.round(selectedItem.scale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.6"
                  max="1.6"
                  step="0.05"
                  value={selectedItem.scale}
                  onChange={(e) =>
                    onUpdateItem(selectedItem.instanceId, { scale: Number(e.target.value) }, true)
                  }
                  className="w-full accent-[#2D4A3E]"
                />
              </div>

              {selectedCatalog.isLightSource && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateItem(
                      selectedItem.instanceId,
                      { lightEnabled: selectedItem.lightEnabled === false },
                      true,
                    )
                  }
                  className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg font-medium transition-colors cursor-pointer ${
                    selectedItem.lightEnabled !== false
                      ? 'bg-[#2D4A3E] text-white'
                      : 'bg-[#EFECE5] text-[#1C1B18]'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>
                    {selectedItem.lightEnabled !== false ? 'Chiroq yoqilgan' : 'Chiroq o‘chirilgan'}
                  </span>
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-[#E5E0D8] flex items-center gap-2">
              <button
                type="button"
                onClick={() => onDuplicateItem(selectedItem.instanceId)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#EFECE5] text-[#1C1B18] text-xs font-medium rounded-lg hover:bg-[#E4DFD4] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Nusxa</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteItem(selectedItem.instanceId)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#F4E3E0] text-[#7D352B] text-xs font-medium rounded-lg hover:bg-[#ECD2CD] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>O‘chirish</span>
              </button>
            </div>
          </aside>
        )}

        {/* Collapsible Bottom Control Dock */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 bottom-3 z-20 w-[min(980px,95vw)] transition-transform duration-200 ${
            dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-36px)]'
          }`}
        >
          {/* Toggle Handle */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setDockOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#FAF9F6] border border-b-0 border-[#E5E0D8] rounded-t-lg text-xs font-medium text-[#1C1B18] hover:bg-[#EFECE5] cursor-pointer"
            >
              {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              <span>{dockOpen ? 'Panelni yashirish (H)' : 'Panelni ochish (H)'}</span>
            </button>
          </div>

          <div className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl shadow-sm overflow-hidden">
            {/* Dock Tabs */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#E5E0D8] bg-[#F4F1EA]">
              <div className="flex items-center gap-1 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setDockTab('furniture')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                    dockTab === 'furniture'
                      ? 'bg-white text-[#1C1B18] shadow-xs'
                      : 'text-[#5A564E] hover:text-[#1C1B18]'
                  }`}
                >
                  <Sofa className="w-3.5 h-3.5" />
                  <span>Mebel qo‘shish</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab('surfaces')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                    dockTab === 'surfaces'
                      ? 'bg-white text-[#1C1B18] shadow-xs'
                      : 'text-[#5A564E] hover:text-[#1C1B18]'
                  }`}
                >
                  <PaintBucket className="w-3.5 h-3.5" />
                  <span>Devor va pol</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab('lighting')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                    dockTab === 'lighting'
                      ? 'bg-white text-[#1C1B18] shadow-xs'
                      : 'text-[#5A564E] hover:text-[#1C1B18]'
                  }`}
                >
                  <Lamp className="w-3.5 h-3.5" />
                  <span>Yorug‘lik va dekor</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab('budget')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                    dockTab === 'budget'
                      ? 'bg-white text-[#1C1B18] shadow-xs'
                      : 'text-[#5A564E] hover:text-[#1C1B18]'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Ro‘yxat va xarajat ({activeCost.itemCount})</span>
                </button>
              </div>

              <div className="hidden sm:block text-xs font-semibold text-[#1C1B18] tabular-nums whitespace-nowrap">
                {formatUZS(activeCost.grandTotal)}
              </div>
            </div>

            {/* Dock Content Body */}
            <div className="p-3 h-44 overflow-y-auto studio-scroll">
              {dockTab === 'furniture' && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {[
                      { id: 'all', label: 'Barchasi' },
                      { id: 'seating', label: 'Divan va kreslo' },
                      { id: 'tables', label: 'Stollar' },
                      { id: 'bedroom', label: 'Yotoqxona' },
                      { id: 'kitchen', label: 'Oshxona' },
                      { id: 'office', label: 'Ish xonasi' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCatalogCategory(cat.id)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md whitespace-nowrap cursor-pointer ${
                          catalogCategory === cat.id
                            ? 'bg-[#2D4A3E] text-white'
                            : 'bg-[#EFECE5] text-[#5A564E] hover:text-[#1C1B18]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {filteredCatalog.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onAddItem(item)}
                        className="w-40 shrink-0 text-left bg-white border border-[#E5E0D8] rounded-lg overflow-hidden hover:border-[#2D4A3E] transition-colors cursor-pointer group"
                      >
                        <div className="h-16 bg-[#EFECE5] overflow-hidden">
                          <CatalogItemIllustration item={item} />
                        </div>
                        <div className="p-2">
                          <div className="text-xs font-medium text-[#1C1B18] truncate">
                            {item.name}
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-[11px] text-[#5A564E] tabular-nums">
                              {formatUZS(item.price)}
                            </span>
                            <Plus className="w-3.5 h-3.5 text-[#2D4A3E]" />
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {dockTab === 'surfaces' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs font-semibold text-[#1C1B18] mb-2">
                      Devor rangi va suvoq ({activeCost.wallAreaSqm} m²)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {wallMaterials.map((m) => {
                        const active = activeVariant.wallMaterialId === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => onChangeWallMaterial(m.id)}
                            className={`flex items-center gap-2 p-2 rounded-lg border text-left text-xs cursor-pointer ${
                              active
                                ? 'border-[#2D4A3E] bg-[#EFECE5]'
                                : 'border-[#E5E0D8] bg-white hover:bg-[#EFECE5]/50'
                            }`}
                          >
                            <span
                              className="w-5 h-5 rounded shrink-0 border border-[#1C1B18]/15"
                              style={{ backgroundColor: m.color }}
                            />
                            <span className="truncate font-medium text-[#1C1B18]">{m.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-[#1C1B18] mb-2">
                      Pol qoplamasi ({activeCost.floorAreaSqm} m²)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {floorMaterials.map((m) => {
                        const active = activeVariant.floorMaterialId === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => onChangeFloorMaterial(m.id)}
                            className={`flex items-center gap-2 p-2 rounded-lg border text-left text-xs cursor-pointer ${
                              active
                                ? 'border-[#2D4A3E] bg-[#EFECE5]'
                                : 'border-[#E5E0D8] bg-white hover:bg-[#EFECE5]/50'
                            }`}
                          >
                            <span
                              className="w-5 h-5 rounded shrink-0 border border-[#1C1B18]/15"
                              style={{ backgroundColor: m.color }}
                            />
                            <span className="truncate font-medium text-[#1C1B18]">{m.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {dockTab === 'lighting' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A564E] mr-1">
                      <Sun className="w-3.5 h-3.5" />
                      Xona yoritilishi:
                    </span>
                    {[
                      { id: 'morning' as LightingMood, label: 'Tonggi quyosh' },
                      { id: 'daylight' as LightingMood, label: 'Kunduzgi yorug‘lik' },
                      { id: 'evening' as LightingMood, label: 'Kechki iliq muhit' },
                    ].map((mood) => (
                      <button
                        key={mood.id}
                        type="button"
                        onClick={() => onChangeLightingMood(mood.id)}
                        className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                          activeVariant.lightingMood === mood.id
                            ? 'bg-[#2D4A3E] text-white'
                            : 'bg-[#EFECE5] text-[#1C1B18] hover:bg-[#E4DFD4]'
                        }`}
                      >
                        {mood.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {lightingAndDecor.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onAddItem(item)}
                        className="w-40 shrink-0 text-left bg-white border border-[#E5E0D8] rounded-lg overflow-hidden hover:border-[#2D4A3E] transition-colors cursor-pointer"
                      >
                        <div className="h-14 bg-[#EFECE5] overflow-hidden">
                          <CatalogItemIllustration item={item} />
                        </div>
                        <div className="p-2">
                          <div className="text-xs font-medium text-[#1C1B18] truncate">
                            {item.name}
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-[11px] text-[#5A564E] tabular-nums">
                              {formatUZS(item.price)}
                            </span>
                            <Plus className="w-3.5 h-3.5 text-[#2D4A3E]" />
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {dockTab === 'budget' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                  <div className="md:col-span-8 space-y-1.5">
                    {activeVariant.items.length === 0 ? (
                      <p className="text-[#5A564E] py-4">
                        Hozircha bu variantga mebel qo‘shilmagan.
                      </p>
                    ) : (
                      activeVariant.items.map((item) => {
                        const cat = CATALOG_MAP.get(item.catalogId);
                        const mat = MATERIAL_MAP.get(item.materialId);
                        const isSel = item.instanceId === selectedInstanceId;
                        return (
                          <div
                            key={item.instanceId}
                            className={`flex items-center justify-between px-3 py-1.5 rounded-md border ${
                              isSel
                                ? 'bg-[#EFECE5] border-[#2D4A3E]'
                                : 'bg-white border-[#E5E0D8]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => onSelectItem(item.instanceId)}
                              className="text-left flex-1 truncate font-medium text-[#1C1B18] hover:underline cursor-pointer"
                            >
                              {item.name}{' '}
                              <span className="text-[#5A564E] font-normal">
                                · {mat?.name || 'Standart'}
                              </span>
                            </button>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-semibold text-[#1C1B18] tabular-nums">
                                {formatUZS(cat?.price || 0)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onDeleteItem(item.instanceId)}
                                title="O‘chirish"
                                className="text-[#7D352B] hover:opacity-75 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="md:col-span-4 bg-white border border-[#E5E0D8] rounded-lg p-3 space-y-2 h-fit">
                    <div className="font-semibold text-[#1C1B18]">
                      Taxminiy xarajat hisobi ({activeVariant.id})
                    </div>
                    <div className="flex justify-between text-[#5A564E]">
                      <span>Mebel va dekor ({activeCost.itemCount})</span>
                      <span className="tabular-nums text-[#1C1B18]">
                        {formatUZS(activeCost.furnitureTotal)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#5A564E]">
                      <span>Devor va pol materiallari</span>
                      <span className="tabular-nums text-[#1C1B18]">
                        {formatUZS(activeCost.finishesTotal)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-[#E5E0D8] flex justify-between font-semibold text-[#1C1B18]">
                      <span>Jami taxminiy narx</span>
                      <span className="tabular-nums">{formatUZS(activeCost.grandTotal)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
