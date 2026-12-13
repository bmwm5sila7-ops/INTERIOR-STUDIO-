import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { formatUZS, MATERIALS } from '../data/catalog';
import type { DesignVariant, MaterialOption, MaterialSurfaceGroup } from '../types/studio';

interface MaterialsViewProps {
  activeVariant: DesignVariant;
  selectedItemMaterialId?: string;
  selectedItemName?: string;
  onApplyWallMaterial: (materialId: string) => void;
  onApplyFloorMaterial: (materialId: string) => void;
  onApplyFurnitureMaterial: (materialId: string) => void;
  onOpenStudio: () => void;
}

const GROUPS: { id: 'all' | MaterialSurfaceGroup; label: string }[] = [
  { id: 'all', label: 'Barcha materiallar' },
  { id: 'wall', label: 'Devor ranglari va suvoq' },
  { id: 'floor', label: 'Pol qoplamalari' },
  { id: 'furniture', label: 'Mebel mato va yog‘ochlari' },
];

export const MaterialsView: React.FC<MaterialsViewProps> = ({
  activeVariant,
  selectedItemMaterialId,
  selectedItemName,
  onApplyWallMaterial,
  onApplyFloorMaterial,
  onApplyFurnitureMaterial,
  onOpenStudio,
}) => {
  const [groupFilter, setGroupFilter] = useState<'all' | MaterialSurfaceGroup>('all');

  const filtered = MATERIALS.filter((m) =>
    groupFilter === 'all' ? true : m.group === groupFilter,
  );

  const handleApply = (mat: MaterialOption) => {
    if (mat.group === 'wall') {
      onApplyWallMaterial(mat.id);
    } else if (mat.group === 'floor') {
      onApplyFloorMaterial(mat.id);
    } else {
      onApplyFurnitureMaterial(mat.id);
    }
  };

  return (
    <main className="max-w-[1440px] mx-auto px-5 md:px-8 py-10 pb-20">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E5E0D8]">
        <div>
          <p className="text-xs font-medium text-[#5A564E] mb-1">
            Material va ranglar katalogi
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#1C1B18]">
            Tabiiy fakturalar va sirt qoplamalari
          </h1>
          <p className="text-sm text-[#5A564E] mt-2 max-w-2xl">
            Devor bo‘yoqlari, eman parketi, travertin toshi, bukle mato va jez metallarini tanlang.
            Faol variant: <strong className="text-[#1C1B18]">{activeVariant.label}</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenStudio}
          className="self-start lg:self-auto px-5 py-2.5 bg-[#2D4A3E] text-white text-xs font-semibold rounded-lg hover:bg-[#223930] transition-colors whitespace-nowrap cursor-pointer"
        >
          3D Studiyada ko‘rish
        </button>
      </div>

      <div className="py-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFECE5] rounded-lg">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroupFilter(g.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                groupFilter === g.id
                  ? 'bg-white text-[#1C1B18] shadow-xs'
                  : 'text-[#5A564E] hover:text-[#1C1B18]'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        {selectedItemName && (
          <div className="text-xs text-[#5A564E]">
            Tanlangan mebel: <strong className="text-[#1C1B18]">{selectedItemName}</strong>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filtered.map((mat) => {
          const isApplied =
            (mat.group === 'wall' && activeVariant.wallMaterialId === mat.id) ||
            (mat.group === 'floor' && activeVariant.floorMaterialId === mat.id) ||
            (mat.group === 'furniture' && selectedItemMaterialId === mat.id);

          const groupLabel =
            mat.group === 'wall' ? 'Devor' : mat.group === 'floor' ? 'Pol' : 'Mebel';

          return (
            <article
              key={mat.id}
              className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div
                  className="h-28 w-full relative border-b border-[#E5E0D8]"
                  style={{
                    background: `linear-gradient(135deg, ${mat.color} 0%, ${
                      mat.secondaryColor || mat.color
                    } 100%)`,
                  }}
                >
                  {isApplied && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 bg-[#1C1B18] text-white text-[11px] font-medium rounded-md">
                      <Check className="w-3 h-3" />
                      Faol
                    </span>
                  )}
                </div>

                <div className="p-4">
                  <div className="text-xs text-[#5A564E] flex items-center gap-1.5">
                    <span>{groupLabel}</span>
                    {mat.pricePerSqm && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatUZS(mat.pricePerSqm)} / m²</span>
                      </>
                    )}
                  </div>
                  <h2 className="text-base font-semibold text-[#1C1B18] mt-1">{mat.name}</h2>
                  <p className="text-xs text-[#5A564E] mt-1.5 leading-relaxed">
                    {mat.description}
                  </p>
                </div>
              </div>

              <div className="px-4 pb-4">
                <button
                  type="button"
                  onClick={() => handleApply(mat)}
                  className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isApplied
                      ? 'bg-[#EFECE5] text-[#1C1B18]'
                      : 'bg-[#1C1B18] text-white hover:bg-[#2D4A3E]'
                  }`}
                >
                  {mat.group === 'wall'
                    ? 'Devorga qo‘llash'
                    : mat.group === 'floor'
                      ? 'Polga qo‘llash'
                      : selectedItemName
                        ? `"${selectedItemName}" ga qo‘llash`
                        : '3D studiyada qo‘llash'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
};
