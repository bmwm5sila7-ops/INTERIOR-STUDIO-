import { useCallback, useEffect, useRef, useState } from 'react';
import { CatalogView } from './components/CatalogView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { MaterialsView } from './components/MaterialsView';
import { ProjectsView } from './components/ProjectsView';
import { StudioWorkspace } from './components/StudioWorkspace';
import { ROOM_TEMPLATE_MAP } from './data/catalog';
import type {
  AppSection,
  CatalogItem,
  DesignVariant,
  LightingMood,
  PlacedItem,
  RoomTemplateId,
  StudioProject,
} from './types/studio';
import {
  cloneProject,
  cloneVariant,
  createProjectFromTemplate,
  loadActiveProject,
  loadSavedProjects,
  persistActiveProject,
  saveProjectsList,
} from './utils/storage';

const MAX_HISTORY = 40;

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('home');
  const [projects, setProjects] = useState<StudioProject[]>(() => loadSavedProjects());
  const [activeProject, setActiveProject] = useState<StudioProject>(() => loadActiveProject());
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);

  const [past, setPast] = useState<StudioProject[]>([]);
  const [future, setFuture] = useState<StudioProject[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  // Auto-persist active draft in localStorage
  useEffect(() => {
    persistActiveProject(activeProject);
  }, [activeProject]);

  const commitProjectChange = useCallback(
    (updater: (prev: StudioProject) => StudioProject, recordHistory = true) => {
      setActiveProject((prev) => {
        const next = updater(prev);
        if (recordHistory) {
          setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), cloneProject(prev)]);
          setFuture([]);
        }
        return {
          ...next,
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [],
  );

  const updateActiveVariant = useCallback(
    (updater: (v: DesignVariant) => DesignVariant, recordHistory = true) => {
      commitProjectChange((prev) => {
        if (prev.activeVariant === 'A') {
          return { ...prev, variantA: updater(prev.variantA) };
        }
        return { ...prev, variantB: updater(prev.variantB) };
      }, recordHistory);
    },
    [commitProjectChange],
  );

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [cloneProject(activeProject), ...f.slice(0, MAX_HISTORY - 1)]);
    setActiveProject(previous);
    setSelectedInstanceId(null);
  }, [past, activeProject]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), cloneProject(activeProject)]);
    setActiveProject(next);
    setSelectedInstanceId(null);
  }, [future, activeProject]);

  const handleSelectTemplate = (templateId: RoomTemplateId) => {
    const tpl = ROOM_TEMPLATE_MAP.get(templateId);
    if (!tpl) return;
    commitProjectChange(
      (prev) => ({
        ...prev,
        templateId: tpl.id,
        name: `${tpl.name} loyihasi`,
        variantA: cloneVariant(tpl.variantA),
        variantB: cloneVariant(tpl.variantB),
      }),
      true,
    );
    setSelectedInstanceId(null);
    setActiveSection('studio');
    showToast(`${tpl.name} shabloni yuklandi`);
  };

  const handleAddItem = (catalogItem: CatalogItem, switchToStudio = false) => {
    const instanceId = `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const activeVar =
      activeProject.activeVariant === 'A' ? activeProject.variantA : activeProject.variantB;
    const count = activeVar.items.length;

    let pos = { x: ((count % 3) - 1) * 0.55, y: 0, z: (Math.floor(count / 3) % 3 - 1) * 0.45 };
    if (catalogItem.mountType === 'ceiling') {
      pos = { x: 0, y: catalogItem.defaultElevation ?? 2.3, z: 0 };
    } else if (catalogItem.mountType === 'wall') {
      pos = {
        x: ((count % 3) - 1) * 0.8,
        y: catalogItem.defaultElevation ?? 1.5,
        z: -activeVar.roomDimensions.depth / 2 + 0.08,
      };
    } else if (catalogItem.defaultElevation) {
      pos.y = catalogItem.defaultElevation;
    }

    const newItem: PlacedItem = {
      instanceId,
      catalogId: catalogItem.id,
      name: catalogItem.name,
      position: pos,
      rotationY: 0,
      scale: 1,
      materialId: catalogItem.defaultMaterialId,
      lightEnabled: catalogItem.isLightSource ? true : undefined,
    };

    updateActiveVariant((v) => ({
      ...v,
      items: [...v.items, newItem],
    }));

    setSelectedInstanceId(instanceId);
    if (switchToStudio) {
      setActiveSection('studio');
    }
    showToast(`"${catalogItem.name}" sahnaga qo‘shildi`);
  };

  const handleUpdateItem = useCallback(
    (instanceId: string, patch: Partial<PlacedItem>, recordHistory = true) => {
      updateActiveVariant(
        (v) => ({
          ...v,
          items: v.items.map((item) =>
            item.instanceId === instanceId ? { ...item, ...patch } : item,
          ),
        }),
        recordHistory,
      );
    },
    [updateActiveVariant],
  );

  const handleDuplicateItem = (instanceId: string) => {
    const activeVar =
      activeProject.activeVariant === 'A' ? activeProject.variantA : activeProject.variantB;
    const source = activeVar.items.find((i) => i.instanceId === instanceId);
    if (!source) return;

    const newId = `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const copy: PlacedItem = {
      ...source,
      instanceId: newId,
      position: {
        x: Number((source.position.x + 0.45).toFixed(2)),
        y: source.position.y,
        z: Number((source.position.z + 0.35).toFixed(2)),
      },
    };
    updateActiveVariant((v) => ({
      ...v,
      items: [...v.items, copy],
    }));
    setSelectedInstanceId(newId);
    showToast('Obyekt nusxalandi');
  };

  const handleDeleteItem = useCallback(
    (instanceId: string) => {
      updateActiveVariant((v) => ({
        ...v,
        items: v.items.filter((i) => i.instanceId !== instanceId),
      }));
      setSelectedInstanceId((prev) => (prev === instanceId ? null : prev));
      showToast('Obyekt o‘chirildi');
    },
    [updateActiveVariant, showToast],
  );

  const handleCopyVariantAToB = () => {
    commitProjectChange(
      (prev) => ({
        ...prev,
        variantB: {
          ...cloneVariant(prev.variantA),
          id: 'B',
          label: 'Variant B — A dan nusxa',
        },
      }),
      true,
    );
    showToast('Variant A dizayni Variant B ga nusxalandi');
  };

  const handleSaveCurrentProject = () => {
    const updated: StudioProject = {
      ...cloneProject(activeProject),
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      const nextList = exists
        ? prev.map((p) => (p.id === updated.id ? updated : p))
        : [updated, ...prev];
      saveProjectsList(nextList);
      return nextList;
    });
    showToast('Loyiha localStorage xotirasiga saqlandi');
  };

  const handleOpenSavedProject = (project: StudioProject) => {
    setActiveProject(cloneProject(project));
    setPast([]);
    setFuture([]);
    setSelectedInstanceId(null);
    setActiveSection('studio');
    showToast(`"${project.name}" ochildi`);
  };

  const handleDuplicateSavedProject = (project: StudioProject) => {
    const now = new Date().toISOString();
    const copy: StudioProject = {
      ...cloneProject(project),
      id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `${project.name} (nusxa)`,
      createdAt: now,
      updatedAt: now,
    };
    setProjects((prev) => {
      const next = [copy, ...prev];
      saveProjectsList(next);
      return next;
    });
    showToast('Loyiha nusxalandi');
  };

  const handleDeleteSavedProject = (projectId: string) => {
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== projectId);
      saveProjectsList(next);
      return next;
    });
    showToast('Saqlangan loyiha o‘chirildi');
  };

  const handleCreateNewProject = (templateId: RoomTemplateId, name: string) => {
    const fresh = createProjectFromTemplate(templateId, name);
    setProjects((prev) => {
      const next = [fresh, ...prev];
      saveProjectsList(next);
      return next;
    });
    setActiveProject(cloneProject(fresh));
    setPast([]);
    setFuture([]);
    setSelectedInstanceId(null);
    setActiveSection('studio');
    showToast(`"${fresh.name}" yaratildi`);
  };

  const handleExportProjectJSON = (project: StudioProject) => {
    const payload = JSON.stringify(project, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = project.name.toLowerCase().replace(/[^a-z0-9-_]+/gi, '_');
    link.download = `${safeName || 'interior_project'}.json`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Loyiha JSON fayli eksport qilindi');
  };

  const handleImportProjectJSON = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as StudioProject;
      if (!parsed || !parsed.variantA || !parsed.variantB || !Array.isArray(parsed.variantA.items)) {
        showToast('Fayl formati noto‘g‘ri');
        return;
      }
      const imported: StudioProject = {
        ...parsed,
        id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: parsed.name || 'Yuklangan loyiha',
        updatedAt: new Date().toISOString(),
      };
      setProjects((prev) => {
        const next = [imported, ...prev];
        saveProjectsList(next);
        return next;
      });
      setActiveProject(cloneProject(imported));
      setPast([]);
      setFuture([]);
      setSelectedInstanceId(null);
      setActiveSection('studio');
      showToast(`"${imported.name}" muvaffaqiyatli yuklandi`);
    } catch {
      showToast('JSON faylni o‘qishda xatolik yuz berdi');
    }
  };

  const currentVariant =
    activeProject.activeVariant === 'A' ? activeProject.variantA : activeProject.variantB;
  const selectedItem = currentVariant.items.find((i) => i.instanceId === selectedInstanceId);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#1C1B18]">
      <Header activeSection={activeSection} onNavigate={setActiveSection} />

      {activeSection === 'home' && (
        <HomeView
          savedCount={projects.length}
          onSelectTemplate={handleSelectTemplate}
          onNavigate={setActiveSection}
        />
      )}

      {activeSection === 'studio' && (
        <StudioWorkspace
          project={activeProject}
          selectedInstanceId={selectedInstanceId}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          onSelectItem={setSelectedInstanceId}
          onSwitchVariant={(variantId) => {
            setSelectedInstanceId(null);
            setActiveProject((p) => ({ ...p, activeVariant: variantId }));
          }}
          onCopyVariantAToB={handleCopyVariantAToB}
          onChangeTemplate={handleSelectTemplate}
          onRenameProject={(name) =>
            setActiveProject((p) => ({ ...p, name, updatedAt: new Date().toISOString() }))
          }
          onAddItem={(item) => handleAddItem(item, false)}
          onUpdateItem={handleUpdateItem}
          onDuplicateItem={handleDuplicateItem}
          onDeleteItem={handleDeleteItem}
          onChangeWallMaterial={(materialId) => {
            updateActiveVariant((v) => ({ ...v, wallMaterialId: materialId }));
            showToast('Devor materiali yangilandi');
          }}
          onChangeFloorMaterial={(materialId) => {
            updateActiveVariant((v) => ({ ...v, floorMaterialId: materialId }));
            showToast('Pol qoplamasi yangilandi');
          }}
          onChangeLightingMood={(mood: LightingMood) => {
            updateActiveVariant((v) => ({ ...v, lightingMood: mood }));
          }}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onSaveProject={handleSaveCurrentProject}
          onExportJSON={() => handleExportProjectJSON(activeProject)}
          onNotify={showToast}
        />
      )}

      {activeSection === 'catalog' && (
        <CatalogView
          mode="furniture"
          onAddToStudio={(item) => handleAddItem(item, true)}
        />
      )}

      {activeSection === 'lighting' && (
        <CatalogView
          mode="lighting"
          onAddToStudio={(item) => handleAddItem(item, true)}
        />
      )}

      {activeSection === 'materials' && (
        <MaterialsView
          activeVariant={currentVariant}
          selectedItemMaterialId={selectedItem?.materialId}
          selectedItemName={selectedItem?.name}
          onApplyWallMaterial={(materialId) => {
            updateActiveVariant((v) => ({ ...v, wallMaterialId: materialId }));
            showToast('Devor materiali qo‘llandi');
          }}
          onApplyFloorMaterial={(materialId) => {
            updateActiveVariant((v) => ({ ...v, floorMaterialId: materialId }));
            showToast('Pol materiali qo‘llandi');
          }}
          onApplyFurnitureMaterial={(materialId) => {
            if (selectedItem) {
              handleUpdateItem(selectedItem.instanceId, { materialId }, true);
              showToast(`"${selectedItem.name}" materiali yangilandi`);
            } else {
              setActiveSection('studio');
              showToast('Materialni qo‘llash uchun 3D sahnada mebelni tanlang');
            }
          }}
          onOpenStudio={() => setActiveSection('studio')}
        />
      )}

      {activeSection === 'projects' && (
        <ProjectsView
          projects={projects}
          activeProjectId={activeProject.id}
          onOpenProject={handleOpenSavedProject}
          onDuplicateProject={handleDuplicateSavedProject}
          onDeleteProject={handleDeleteSavedProject}
          onCreateNewProject={handleCreateNewProject}
          onExportJSON={handleExportProjectJSON}
          onImportJSON={handleImportProjectJSON}
        />
      )}

      {/* Quiet Editorial Footer on non-studio pages */}
      {activeSection !== 'studio' && (
        <footer className="mt-auto border-t border-[#E5E0D8] bg-[#FAF9F6]">
          <div className="max-w-[1440px] mx-auto px-5 md:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5A564E]">
            <div>
              <span className="font-semibold text-[#1C1B18]">INTERIOR STUDIO</span>
              <span className="mx-2">·</span>
              <span>
                Namunaviy mahsulot katalogi va narxlar (barcha loyihalar brauzerning localStorage
                xotirasida saqlanadi)
              </span>
            </div>
            <div>© {new Date().getFullYear()} INTERIOR STUDIO</div>
          </div>
        </footer>
      )}

      {/* Non-blocking Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#1C1B18] text-white text-xs font-medium rounded-lg shadow-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
