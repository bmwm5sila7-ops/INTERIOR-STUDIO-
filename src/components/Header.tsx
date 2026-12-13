import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppSection } from '../types/studio';

interface HeaderProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
}

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'home', label: 'Bosh sahifa' },
  { id: 'catalog', label: 'Katalog' },
  { id: 'materials', label: 'Materiallar' },
  { id: 'lighting', label: 'Yorug‘lik va dekor' },
  { id: 'projects', label: 'Loyihalar' },
];

export const Header: React.FC<HeaderProps> = ({ activeSection, onNavigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: AppSection) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6] border-b border-[#E5E0D8]">
      <div className="max-w-[1440px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-xl md:text-2xl font-semibold tracking-tight text-[#1C1B18] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2D4A3E]"
        >
          INTERIOR STUDIO
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Asosiy menyu"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#5A564E]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
                  isActive
                    ? 'text-[#1C1B18] border-[#2D4A3E] font-semibold'
                    : 'border-transparent hover:text-[#1C1B18] hover:border-[#D5CFC4]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('studio')}
            className={`px-4 py-2 text-xs md:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSection === 'studio'
                ? 'bg-[#1C1B18] text-white'
                : 'bg-[#2D4A3E] text-white hover:bg-[#223930]'
            }`}
          >
            3D Studiya
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Menyuni yopish' : 'Menyuni ochish'}
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg text-[#1C1B18] hover:bg-[#EFECE5] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E5E0D8] bg-[#FAF9F6] px-5 py-4 space-y-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activeSection === item.id
                  ? 'bg-[#EFECE5] text-[#1C1B18] font-semibold'
                  : 'text-[#5A564E] hover:bg-[#EFECE5]/60'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
};
