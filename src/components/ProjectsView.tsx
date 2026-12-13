import React, { useRef, useState } from 'react';
import { Copy, Download, FolderOpen, Plus, Trash2, Upload } from 'lucide-react';
import { formatUZS, ROOM_TEMPLATE_MAP } from '../data/catalog';
import type { RoomTemplateId, StudioProject } from '../types/studio';
import { calculateVariantCost } from '../utils/storage';

interface ProjectsViewProps {
  projects: StudioProject[];
  activeProjectId: string;
  onOpenProject: (project: StudioProject) => void;
  onDuplicateProject: (project: StudioProject) => void;
  onDeleteProject: (projectId: string) => void;
  onCreateNewProject: (templateId: RoomTemplateId, name: string) => void;
  onExportJSON: (project: StudioProject) => void;
  onImportJSON: (file: File) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  activeProjectId,
  onOpenProject,
  onDuplicateProject,
  onDeleteProject,
  onCreateNewProject,
  onExportJSON,
  onImportJSON,
}) => {
  const [newName, setNewName] = useState('');
  const [newTemplate, setNewTemplate] = useState<RoomTemplateId>('living');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const tpl = ROOM_TEMPLATE_MAP.get(newTemplate);
    onCreateNewProject(newTemplate, newName.trim() || `${tpl?.name || 'Interyer'} loyihasi`);
    setNewName('');
  };

  return (
    <main className="max-w-[1440px] mx-auto px-5 md:px-8 py-10 pb-20">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E5E0D8]">
        <div>
          <p className="text-xs font-medium text-[#5A564E] mb-1">
            Saqlangan loyihalar (localStorage)
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#1C1B18]">
            Sizning interyer loyihalaringiz
          </h1>
          <p className="text-sm text-[#5A564E] mt-2 max-w-2xl">
            Barcha loyihalar brauzerning localStorage xotirasida saqlanadi. Ularni qayta ochish,
            nusxalash yoki JSON fayl ko‘rinishida to‘liq eksport va import qilish mumkin.
          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportJSON(file);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#EFECE5] text-[#1C1B18] text-xs font-semibold rounded-lg hover:bg-[#E4DFD4] transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>JSON fayldan yuklash</span>
          </button>
        </div>
      </div>

      {/* Create New Project Bar */}
      <form
        onSubmit={handleCreate}
        className="my-8 p-5 bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
      >
        <div className="md:col-span-5">
          <label className="block text-xs font-medium text-[#5A564E] mb-1.5">
            Yangi loyiha nomi
          </label>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Masalan: Chilonzor xonadoni — Mehmonxona"
            className="w-full px-3.5 py-2.5 bg-white border border-[#E5E0D8] rounded-lg text-sm text-[#1C1B18] focus:outline-none focus:border-[#2D4A3E]"
          />
        </div>

        <div className="md:col-span-4">
          <label className="block text-xs font-medium text-[#5A564E] mb-1.5">
            Xona shabloni
          </label>
          <select
            value={newTemplate}
            onChange={(e) => setNewTemplate(e.target.value as RoomTemplateId)}
            className="w-full px-3.5 py-2.5 bg-white border border-[#E5E0D8] rounded-lg text-sm text-[#1C1B18] focus:outline-none focus:border-[#2D4A3E]"
          >
            <option value="living">Mehmonxona (28 m²)</option>
            <option value="bedroom">Yotoqxona (22 m²)</option>
            <option value="kitchen">Oshxona (26 m²)</option>
            <option value="office">Ish xonasi (18 m²)</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#2D4A3E] text-white text-xs font-semibold rounded-lg hover:bg-[#223930] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Yangi loyiha yaratish</span>
          </button>
        </div>
      </form>

      {/* Saved Projects Grid */}
      {projects.length === 0 ? (
        <div className="py-16 text-center bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl">
          <p className="text-base font-medium text-[#1C1B18]">Saqlangan loyihalar yo‘q</p>
          <p className="text-sm text-[#5A564E] mt-1">
            Yuqoridagi shakl orqali yangi loyiha yarating yoki 3D studiyadan saqlang.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((proj) => {
            const tpl = ROOM_TEMPLATE_MAP.get(proj.templateId);
            const costA = calculateVariantCost(proj.variantA);
            const costB = calculateVariantCost(proj.variantB);
            const isCurrent = proj.id === activeProjectId;
            const dateStr = new Date(proj.updatedAt).toLocaleDateString('uz-UZ', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            });

            return (
              <article
                key={proj.id}
                className={`bg-[#FAF9F6] border rounded-xl overflow-hidden flex flex-col justify-between ${
                  isCurrent ? 'border-[#2D4A3E]' : 'border-[#E5E0D8]'
                }`}
              >
                <div>
                  {tpl?.image && (
                    <div className="aspect-[16/9] bg-[#EFECE5] overflow-hidden relative">
                      <img
                        src={tpl.image}
                        alt={proj.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="p-5">
                    <div className="text-xs text-[#5A564E] flex items-center gap-1.5">
                      <span>{tpl?.name || 'Xona'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{dateStr}</span>
                      {isCurrent && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#2D4A3E]">Faol loyiha</span>
                        </>
                      )}
                    </div>

                    <h2 className="text-lg font-semibold text-[#1C1B18] mt-1">{proj.name}</h2>

                    <div className="mt-4 pt-3 border-t border-[#E5E0D8] space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[#5A564E]">
                          Variant A ({costA.itemCount} ta buyum)
                        </span>
                        <span className="font-semibold text-[#1C1B18] tabular-nums">
                          {formatUZS(costA.grandTotal)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#5A564E]">
                          Variant B ({costB.itemCount} ta buyum)
                        </span>
                        <span className="font-semibold text-[#1C1B18] tabular-nums">
                          {formatUZS(costB.grandTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenProject(proj)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#2D4A3E] text-white text-xs font-semibold rounded-lg hover:bg-[#223930] transition-colors cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Ochish</span>
                  </button>

                  <button
                    type="button"
                    title="Nusxalash"
                    onClick={() => onDuplicateProject(proj)}
                    className="p-2 bg-[#EFECE5] text-[#1C1B18] rounded-lg hover:bg-[#E4DFD4] transition-colors cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    title="JSON yuklab olish"
                    onClick={() => onExportJSON(proj)}
                    className="p-2 bg-[#EFECE5] text-[#1C1B18] rounded-lg hover:bg-[#E4DFD4] transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    title="O‘chirish"
                    onClick={() => onDeleteProject(proj.id)}
                    className="p-2 bg-[#EFECE5] text-[#7D352B] rounded-lg hover:bg-[#F3DFDC] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
};
