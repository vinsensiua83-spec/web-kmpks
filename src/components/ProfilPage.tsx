import { useState } from 'react';
import { DIVISI_LIST, type DivisiKey, type OrgProfile, type PublicPengurusItem } from '../types';
import { ResilientImage } from './ResilientImage';

interface ProfilPageProps {
  orgProfile: OrgProfile;
  pengurus: PublicPengurusItem[];
}

export function ProfilPage({ orgProfile, pengurus }: ProfilPageProps) {
  const [selectedDivisi, setSelectedDivisi] = useState<'all' | Exclude<DivisiKey, ''>>('all');

  const visibleSections =
    selectedDivisi === 'all'
      ? DIVISI_LIST
      : DIVISI_LIST.filter((d) => d.key === selectedDivisi);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-16">
      <div className="border-b border-zinc-200 pb-8 mb-8">
        <p className="text-xs font-medium tracking-wider uppercase text-[#9A6B2F] mb-2">
          Profil Kepengurusan
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-900 mb-3">
          {orgProfile.kabinetName}
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 max-w-2xl leading-relaxed">
          Susunan lengkap pengurus harian, dewan pendamping, dan seluruh divisi pelayanan yang
          mengemban amanah organisasi periode berjalan.
        </p>

        {/* Interactive Division Filter Bar */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedDivisi('all')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap min-h-[40px] ${
              selectedDivisi === 'all'
                ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
            }`}
          >
            Semua Struktur
          </button>
          {DIVISI_LIST.map((div) => (
            <button
              key={div.key}
              type="button"
              onClick={() => setSelectedDivisi(div.key)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap min-h-[40px] ${
                selectedDivisi === div.key
                  ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                  : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
              }`}
            >
              {div.key}
            </button>
          ))}
        </div>
      </div>

      {/* Leadership Cabinet Group Photo */}
      {selectedDivisi === 'all' && (
        <div className="mb-12 rounded-xl overflow-hidden border border-zinc-200 bg-white">
          <div className="aspect-[16/9] max-h-[440px] w-full overflow-hidden">
            <ResilientImage
              src={orgProfile.kabinetPhotoUrl}
              alt={orgProfile.kabinetName}
              className="w-full h-full object-cover"
              fallbackLabel={orgProfile.kabinetName}
            />
          </div>
          <div className="px-5 py-3.5 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
            <span>Dokumentasi Resmi {orgProfile.kabinetName}</span>
            <span className="font-mono tabular-nums">{pengurus.length} Pengurus Aktif</span>
          </div>
        </div>
      )}

      {/* Sections by Organizational Hierarchy */}
      <div className="space-y-12">
        {visibleSections.map((section) => {
          const members = pengurus
            .filter((p) => p.divisi === section.key)
            .sort((a, b) => a.urutan - b.urutan);

          return (
            <section key={section.key} className="border-t border-zinc-200 pt-8">
              <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-2 mb-6">
                <div>
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold text-zinc-900">
                    {section.label}
                  </h2>
                  <p className="text-xs text-[#9A6B2F] font-medium mt-1">{section.subtitle}</p>
                </div>
                <p className="text-sm text-zinc-600 max-w-md">{section.description}</p>
              </div>

              {members.length === 0 ? (
                <div className="bg-white border border-zinc-200 rounded-xl p-6 text-sm text-zinc-500">
                  Belum ada data pengurus terdaftar pada bagian {section.label}.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {members.map((member) => (
                    <article
                      key={member.id}
                      className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center gap-4"
                    >
                      <div className="w-20 h-24 rounded-lg overflow-hidden shrink-0 border border-zinc-200 bg-zinc-100">
                        <ResilientImage
                          src={member.fotoUrl}
                          alt={`${member.nama} — ${member.jabatan}`}
                          fallbackLabel={member.nama}
                          isPortrait
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#1E3A8A] mb-1 truncate">
                          {member.jabatan}
                        </p>
                        <h3 className="font-serif text-base font-semibold text-zinc-900 leading-snug mb-1.5">
                          {member.nama}
                        </h3>
                        <p className="text-xs text-zinc-500 truncate">
                          {member.asalParoki || 'Anggota Organisasi'}
                        </p>
                        {member.angkatan && (
                          <p className="text-xs font-mono tabular-nums text-zinc-400 mt-1">
                            Angkatan {member.angkatan}
                          </p>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
