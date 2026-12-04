import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { ResilientImage } from './ResilientImage';

export type ActivePage = 'beranda' | 'profil' | 'kegiatan' | 'admin';

interface NavbarProps {
  orgName: string;
  logoUrl?: string;
  activePage: ActivePage;
  isAdminAuthenticated: boolean;
  onNavigate: (page: ActivePage, sectionId?: string) => void;
}

export function Navbar({
  orgName,
  logoUrl,
  activePage,
  isAdminAuthenticated,
  onNavigate,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (page: ActivePage, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(page, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F9F8F5]/95 backdrop-blur-sm border-b border-zinc-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark + Logo */}
        <button
          type="button"
          onClick={() => handleNav('beranda')}
          className="inline-flex items-center gap-2.5 font-serif text-lg sm:text-xl font-semibold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 text-left hover:text-[#1E3A8A] transition-colors"
        >
          {logoUrl && (
            <span className="w-9 h-9 rounded-full overflow-hidden border border-zinc-200 bg-white shrink-0">
              <ResilientImage
                src={logoUrl}
                alt={`Logo ${orgName}`}
                className="w-full h-full object-cover"
                fallbackLabel={orgName}
                isPortrait
              />
            </span>
          )}
          <span>{orgName}</span>
        </button>

        {/* Zone 2: Clean Single-Line Nav Links (Desktop) */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600" aria-label="Navigasi utama">
          <button
            type="button"
            onClick={() => handleNav('beranda')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activePage === 'beranda'
                ? 'border-[#1E3A8A] text-zinc-900 font-semibold'
                : 'border-transparent hover:text-zinc-900'
            }`}
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => handleNav('profil')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activePage === 'profil'
                ? 'border-[#1E3A8A] text-zinc-900 font-semibold'
                : 'border-transparent hover:text-zinc-900'
            }`}
          >
            Profil Pengurus
          </button>
          <button
            type="button"
            onClick={() => handleNav('kegiatan')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activePage === 'kegiatan'
                ? 'border-[#1E3A8A] text-zinc-900 font-semibold'
                : 'border-transparent hover:text-zinc-900'
            }`}
          >
            Kegiatan
          </button>
          <button
            type="button"
            onClick={() => handleNav('beranda', 'direktori-alumni')}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-zinc-900 transition-colors"
          >
            Alumni
          </button>
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activePage === 'admin'
                ? 'bg-[#1E3A8A] text-white'
                : 'bg-zinc-900 text-white hover:bg-[#1E3A8A]'
            }`}
          >
            {isAdminAuthenticated ? 'Dashboard Admin' : 'Portal Admin'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-zinc-700 hover:bg-zinc-200/60 transition-colors"
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-zinc-200 bg-[#F9F8F5] px-4 py-4 space-y-1">
          <button
            type="button"
            onClick={() => handleNav('beranda')}
            className={`w-full text-left px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] ${
              activePage === 'beranda' ? 'bg-white text-[#1E3A8A] font-semibold border border-zinc-200' : 'text-zinc-700'
            }`}
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => handleNav('profil')}
            className={`w-full text-left px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] ${
              activePage === 'profil' ? 'bg-white text-[#1E3A8A] font-semibold border border-zinc-200' : 'text-zinc-700'
            }`}
          >
            Profil Pengurus
          </button>
          <button
            type="button"
            onClick={() => handleNav('kegiatan')}
            className={`w-full text-left px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] ${
              activePage === 'kegiatan' ? 'bg-white text-[#1E3A8A] font-semibold border border-zinc-200' : 'text-zinc-700'
            }`}
          >
            Kegiatan
          </button>
          <button
            type="button"
            onClick={() => handleNav('beranda', 'direktori-alumni')}
            className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] text-zinc-700"
          >
            Direktori Alumni
          </button>
          <button
            type="button"
            onClick={() => handleNav('beranda', 'pendaftaran-tahunan')}
            className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] text-zinc-700"
          >
            Pendaftaran Tahunan
          </button>
          <div className="pt-2 border-t border-zinc-200 mt-2">
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="w-full px-4 py-3 rounded-lg text-sm font-semibold bg-zinc-900 text-white min-h-[44px]"
            >
              {isAdminAuthenticated ? 'Dashboard Admin' : 'Login Portal Admin'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
