import React from 'react';
import { ArrowRight, Box, Layers, Sparkles } from 'lucide-react';
import { CATALOG_ITEMS, formatUZS, MATERIALS, ROOM_TEMPLATES, STUDIO_IMAGES } from '../data/catalog';
import type { AppSection, RoomTemplateId } from '../types/studio';

interface HomeViewProps {
  savedCount: number;
  onSelectTemplate: (templateId: RoomTemplateId) => void;
  onNavigate: (section: AppSection) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  savedCount,
  onSelectTemplate,
  onNavigate,
}) => {
  const featuredSofa = CATALOG_ITEMS.find((i) => i.id === 'chair_boucle_lounge');
  const featuredLamp = CATALOG_ITEMS.find((i) => i.id === 'lamp_alabaster_pendant');

  return (
    <main className="max-w-[1440px] mx-auto px-5 md:px-8 pb-20">
      {/* Editorial Hero Split */}
      <section className="pt-8 md:pt-12 pb-12 border-b border-[#E5E0D8]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div className="space-y-5">
              <p className="text-xs font-medium tracking-wider text-[#5A564E]">
                Arxitektura va interyer loyihalash platformasi
              </p>
              <h1 className="font-display text-4xl md:text-5xl lg:text-[3.5rem] leading-[1.08] font-semibold text-[#1C1B18] text-balance">
                Makoningizni uch o‘lchamda loyihalang va solishtiring
              </h1>
              <p className="text-base text-[#5A564E] leading-relaxed max-w-xl">
                Tayyor xona shablonlarini tanlang, mebel va tabiiy materiallarni joylashtiring,
                Variant A va Variant B dizaynlarini yonma-yon ko‘rib taxminiy byudjetni
                hisoblang.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('studio')}
                  className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#2D4A3E] text-white text-sm font-medium rounded-lg hover:bg-[#223930] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>3D Studiyani ochish</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog')}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#EFECE5] text-[#1C1B18] text-sm font-medium rounded-lg hover:bg-[#E4DFD4] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Mebel katalogi</span>
                </button>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-[#E5E0D8] grid grid-cols-3 gap-4">
              <div>
                <div className="text-2xl font-display font-semibold text-[#1C1B18] tabular-nums">
                  {ROOM_TEMPLATES.length} ta
                </div>
                <div className="text-xs text-[#5A564E] mt-0.5">Xona shablonlari</div>
              </div>
              <div>
                <div className="text-2xl font-display font-semibold text-[#1C1B18] tabular-nums">
                  {CATALOG_ITEMS.length} xil
                </div>
                <div className="text-xs text-[#5A564E] mt-0.5">3D mebel va dekor</div>
              </div>
              <div>
                <div className="text-2xl font-display font-semibold text-[#1C1B18] tabular-nums">
                  {MATERIALS.length} ta
                </div>
                <div className="text-xs text-[#5A564E] mt-0.5">Material fakturalari</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative h-full min-h-[320px] lg:min-h-[480px] rounded-xl overflow-hidden bg-[#EAE4D8] border border-[#E5E0D8]">
              <img
                src={STUDIO_IMAGES.living}
                alt="Zamonaviy mehmonxona interyer namunasi"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 md:p-6 bg-gradient-to-t from-[#1C1B18]/80 via-[#1C1B18]/35 to-transparent text-white flex items-end justify-between gap-4">
                <div>
                  <div className="text-xs text-white/80">
                    Mehmonxona shabloni · 28 m² · Emanuel parket
                  </div>
                  <div className="font-display text-xl md:text-2xl font-medium mt-0.5">
                    Issiq minimalizm va tabiiy travertin
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTemplate('living')}
                  className="px-4 py-2 bg-white text-[#1C1B18] text-xs font-semibold rounded-lg hover:bg-[#EFECE5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  3D da ochish
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1 & 2: Room Templates (Mehmonxona, Yotoqxona, Oshxona, Ish xonasi) */}
      <section className="py-14 border-b border-[#E5E0D8]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-[#5A564E] mb-1">
              01. Tayyor arxitektura shablonlari
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#1C1B18]">
              Xona shablonini tanlang
            </h2>
          </div>
          <p className="text-sm text-[#5A564E] max-w-md">
            Har bir shablon Variant A va Variant B tayyor yechimlari bilan ochiladi — ularni
            o‘zgartirish yoki yonma-yon solishtirish mumkin.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {ROOM_TEMPLATES.map((tpl) => (
            <article
              key={tpl.id}
              className="group bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] bg-[#EFECE5] overflow-hidden">
                <img
                  src={tpl.image}
                  alt={tpl.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-xs text-[#5A564E] mb-1">
                    {tpl.subtitle} · {tpl.dimensions.width} × {tpl.dimensions.depth} m
                  </div>
                  <h3 className="text-lg font-semibold text-[#1C1B18]">{tpl.name}</h3>
                  <p className="text-sm text-[#5A564E] mt-1.5 leading-relaxed">
                    {tpl.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectTemplate(tpl.id)}
                  className="w-full py-2.5 px-4 bg-[#EFECE5] text-[#1C1B18] text-xs font-semibold rounded-lg hover:bg-[#2D4A3E] hover:text-white transition-colors cursor-pointer"
                >
                  Studiyada bezash
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Section 3, 4 & 5 Showcase: Catalog, Materials & Lighting */}
      <section className="py-14 border-b border-[#E5E0D8]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <div className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-2">
            <div className="aspect-[4/3] sm:aspect-auto bg-[#EFECE5]">
              <img
                src={STUDIO_IMAGES.sofaLounge}
                alt="Bukle kreslo va yong‘oq stol"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="text-xs text-[#5A564E] mb-1">
                  02. Mebel va materiallar katalogi
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#1C1B18]">
                  {featuredSofa?.name || 'Atelier Bukle Kreslo'}
                </h3>
                <p className="text-sm text-[#5A564E] mt-2 leading-relaxed">
                  Bukle, tabiiy zig‘ir, konyak charm, eman va yong‘oq yog‘ochi kabi realistik
                  fakturalarni tanlangan mebellarga bir bosishda qo‘llang.
                </p>
                {featuredSofa && (
                  <p className="text-sm font-semibold text-[#1C1B18] mt-3 tabular-nums">
                    {formatUZS(featuredSofa.price)}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('catalog')}
                  className="px-4 py-2 bg-[#1C1B18] text-white text-xs font-medium rounded-lg hover:bg-[#33312C] transition-colors cursor-pointer"
                >
                  Mebel katalogi
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('materials')}
                  className="px-4 py-2 bg-[#EFECE5] text-[#1C1B18] text-xs font-medium rounded-lg hover:bg-[#E4DFD4] transition-colors cursor-pointer"
                >
                  Materiallar
                </button>
              </div>
            </div>
          </div>

          <div className="bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-2">
            <div className="aspect-[4/3] sm:aspect-auto bg-[#EFECE5]">
              <img
                src={STUDIO_IMAGES.pendantLamp}
                alt="Alabaster va latun osma chiroq"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="text-xs text-[#5A564E] mb-1">
                  03. Yorug‘lik va dekor elementlari
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#1C1B18]">
                  {featuredLamp?.name || 'Alabaster Osma Chiroq'}
                </h3>
                <p className="text-sm text-[#5A564E] mt-2 leading-relaxed">
                  3D sahnada real yorug‘lik taratuvchi osma chiroqlar, torsherlar, devor bralari,
                  gilamlar va jonli o‘simliklar bilan muhit yarating.
                </p>
                {featuredLamp && (
                  <p className="text-sm font-semibold text-[#1C1B18] mt-3 tabular-nums">
                    {formatUZS(featuredLamp.price)}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('lighting')}
                className="self-start px-4 py-2 bg-[#2D4A3E] text-white text-xs font-medium rounded-lg hover:bg-[#223930] transition-colors cursor-pointer"
              >
                Yorug‘lik va dekorni ko‘rish
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Pillars & Saved Projects Banner */}
      <section className="pt-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl">
            <Box className="w-5 h-5 text-[#2D4A3E] mb-3" />
            <h3 className="text-base font-semibold text-[#1C1B18]">3D va yuqoridan reja</h3>
            <p className="text-sm text-[#5A564E] mt-1.5 leading-relaxed">
              Obyektlarni erkin ko‘chiring, aylantiring, o‘lchamini sozlang va joylashuvni yuqoridan
              aniq reja ko‘rinishida tekshiring.
            </p>
          </div>
          <div className="p-6 bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl">
            <Layers className="w-5 h-5 text-[#2D4A3E] mb-3" />
            <h3 className="text-base font-semibold text-[#1C1B18]">A | B yonma-yon solishtirish</h3>
            <p className="text-sm text-[#5A564E] mt-1.5 leading-relaxed">
              Ikki xil rang, pol va mebel kombinatsiyasini bitta ekranda yonma-yon sinab ko‘ring va
              xarajat farqini darhol ko‘ring.
            </p>
          </div>
          <div className="p-6 bg-[#FAF9F6] border border-[#E5E0D8] rounded-xl flex flex-col justify-between gap-4">
            <div>
              <Sparkles className="w-5 h-5 text-[#2D4A3E] mb-3" />
              <h3 className="text-base font-semibold text-[#1C1B18]">
                Saqlangan loyihalar ({savedCount})
              </h3>
              <p className="text-sm text-[#5A564E] mt-1.5 leading-relaxed">
                Loyihalaringiz localStorage xotirasida saqlanadi, PNG rasm yoki to‘liq loyiha fayli
                sifatida eksport qilinadi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="self-start text-xs font-semibold text-[#2D4A3E] hover:underline cursor-pointer"
            >
              Saqlangan loyihalarga o‘tish
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};
