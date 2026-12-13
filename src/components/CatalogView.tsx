import React, { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { CATALOG_ITEMS, formatUZS, MATERIAL_MAP } from '../data/catalog';
import type { CatalogItem, FurnitureCategory } from '../types/studio';
import { CatalogItemIllustration } from './CatalogItemIllustration';

interface CatalogViewProps {
  mode: 'furniture' | 'lighting';
  onAddToStudio: (item: CatalogItem) => void;
}

const FURNITURE_TABS: { id: 'all' | FurnitureCategory; label: string }[] = [
  { id: 'all', label: 'Barchasi' },
  { id: 'seating', label: 'Divan va kreslolar' },
  { id: 'tables', label: 'Stol va stullar' },
  { id: 'bedroom', label: 'Yotoqxona' },
  { id: 'kitchen', label: 'Oshxona' },
  { id: 'office', label: 'Ish xonasi' },
];

const LIGHTING_TABS: { id: 'all' | 'lighting' | 'decor'; label: string }[] = [
  { id: 'all', label: 'Barchasi' },
  { id: 'lighting', label: 'Yoritgichlar' },
  { id: 'decor', label: 'Dekor va gilamlar' },
];

export const CatalogView: React.FC<CatalogViewProps> = ({ mode, onAddToStudio }) => {
  const [furnitureTab, setFurnitureTab] = useState<'all' | FurnitureCategory>('all');
  const [lightingTab, setLightingTab] = useState<'all' | 'lighting' | 'decor'>('all');
  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CATALOG_ITEMS.filter((item) => {
      const isLightingOrDecor = item.category === 'lighting' || item.category === 'decor';
      if (mode === 'furniture' && isLightingOrDecor) return false;
      if (mode === 'lighting' && !isLightingOrDecor) return false;

      if (mode === 'furniture' && furnitureTab !== 'all' && item.category !== furnitureTab) {
        return false;
      }
      if (mode === 'lighting' && lightingTab !== 'all' && item.category !== lightingTab) {
        return false;
      }

      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          item.categoryLabel.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [mode, furnitureTab, lightingTab, query]);

  return (
    <main className="max-w-[1440px] mx-auto px-5 md:px-8 py-10 pb-20">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E5E0D8]">
        <div>
          <p className="text-xs font-medium text-[#5A564E] mb-1">
            {mode === 'furniture' ? 'Mebel katalogi' : 'Yorug‘lik va dekor elementlari'}
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#1C1B18]">
            {mode === 'furniture'
              ? 'Arxitektura mebellari to‘plami'
              : 'Chiroqlar, gilamlar va dekor obyektlari'}
          </h1>
          <p className="text-sm text-[#5A564E] mt-2 max-w-2xl">
            Namunaviy katalog ma’lumotlari va narxlar (server mavjud emas — har bir obyekt
            3D studiyadagi faol variantga qo‘shiladi va localStorage da saqlanadi).
          </p>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#736D63] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nomi bo‘yicha qidirish..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E5E0D8] rounded-lg text-sm text-[#1C1B18] placeholder:text-[#8E877C] focus:outline-none focus:border-[#2D4A3E]"
          />
        </div>
      </div>

      {/* Interactive Filter Segmented Bar */}
      <div className="py-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFECE5] rounded-lg">
          {mode === 'furniture'
            ? FURNITURE_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFurnitureTab(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    furnitureTab === tab.id
                      ? 'bg-white text-[#1C1B18] shadow-xs'
                      : 'text-[#5A564E] hover:text-[#1C1B18]'
                  }`}
                >
                  {tab.label}
                </button>
              ))
            : LIGHTING_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLightingTab(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lightingTab === tab.id
                      ? 'bg-white text-[#1C1B18] shadow-xs'
                      : 'text-[#5A564E] hover:text-[#1C1B18]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
        </div>

        <div className="text-xs text-[#5A564E] tabular-nums">
          Jami {items.length} ta element
        </div>
      </div>

      {items.length === 0 ? (
        <div className="py-16 text-center bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl">
          <p className="text-base font-medium text-[#1C1B18]">Mos elementlar topilmadi</p>
          <p className="text-sm text-[#5A564E] mt-1">
            Qidiruv so‘zini o‘zgartiring yoki barcha toifalarni tanlang.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => {
            const defaultMat = MATERIAL_MAP.get(item.defaultMaterialId);
            const dimText = `${Math.round(item.dimensions.width * 100)} × ${Math.round(
              item.dimensions.depth * 100,
            )} × ${Math.round(item.dimensions.height * 100)} sm`;

            return (
              <article
                key={item.id}
                className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="aspect-[4/3] bg-[#EFECE5] overflow-hidden relative">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <CatalogItemIllustration item={item} />
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#5A564E] flex items-center gap-1.5">
                      <span>{item.categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{dimText}</span>
                    </div>
                    <h2 className="text-lg font-semibold text-[#1C1B18] mt-1">{item.name}</h2>
                    <p className="text-sm text-[#5A564E] mt-1.5 leading-relaxed">
                      {item.description}
                    </p>

                    <div className="mt-3 pt-3 border-t border-[#E5E0D8]/70 flex items-center justify-between text-xs text-[#5A564E]">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3.5 h-3.5 rounded-sm border border-[#1C1B18]/15 shrink-0"
                          style={{ backgroundColor: defaultMat?.color || '#D5CBB9' }}
                        />
                        <span>{defaultMat?.name || 'Tabiiy material'}</span>
                      </div>
                      <span className="text-sm font-semibold text-[#1C1B18] tabular-nums">
                        {formatUZS(item.price)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAddToStudio(item)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#2D4A3E] text-white text-xs font-semibold rounded-lg hover:bg-[#223930] transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>3D sahnaga qo‘shish</span>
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
