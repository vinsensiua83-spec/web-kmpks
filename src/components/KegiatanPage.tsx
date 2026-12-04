import { useMemo, useState } from 'react';
import { Calendar, MapPin, Users, X } from 'lucide-react';
import type { ActivityCategory, ActivityItem } from '../types';
import { ResilientImage } from './ResilientImage';

interface KegiatanPageProps {
  activities: ActivityItem[];
}

const CATEGORIES: ('Semua' | ActivityCategory)[] = [
  'Semua',
  'Tahunan',
  'Kerohanian',
  'Sosial',
  'Minat & Bakat',
  'Eksternal',
];

export function KegiatanPage({ activities }: KegiatanPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | ActivityCategory>('Semua');
  const [activeModal, setActiveModal] = useState<ActivityItem | null>(null);

  const filtered = useMemo(() => {
    if (selectedCategory === 'Semua') return activities;
    return activities.filter((a) => a.kategori === selectedCategory);
  }, [activities, selectedCategory]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-16">
      <div className="border-b border-zinc-200 pb-8 mb-8">
        <p className="text-xs font-medium tracking-wider uppercase text-[#9A6B2F] mb-2">
          Dokumentasi & Agenda
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-900 mb-3">
          Kegiatan Organisasi
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 max-w-2xl leading-relaxed">
          Informasi lengkap agenda kerja, pelayanan sosial, pembinaan kerohanian, serta arsip
          dokumentasi kegiatan tahunan organisasi.
        </p>

        {/* Category Filter Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap min-h-[40px] ${
                selectedCategory === cat
                  ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                  : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center text-sm text-zinc-500">
          Belum ada dokumentasi kegiatan untuk kategori ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((act) => (
            <article
              key={act.id}
              onClick={() => setActiveModal(act)}
              className="group cursor-pointer bg-white border border-zinc-200 rounded-xl overflow-hidden hover:border-zinc-400 transition-colors flex flex-col"
            >
              <div className="aspect-[4/3] overflow-hidden bg-zinc-100 border-b border-zinc-200">
                <ResilientImage
                  src={act.fotoUrl}
                  alt={act.judul}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  fallbackLabel={act.judul}
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center gap-2 text-xs text-zinc-500 mb-2">
                  <span className="font-semibold text-[#1E3A8A]">{act.kategori}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{act.tanggal}</span>
                  {act.isTahunan && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#9A6B2F] font-medium">Agenda Tahunan</span>
                    </>
                  )}
                </div>
                <h2 className="font-serif text-lg font-semibold text-zinc-900 mb-2">
                  {act.judul}
                </h2>
                <p className="text-sm text-zinc-600 leading-relaxed mb-4 flex-1">
                  {act.ringkasan}
                </p>
                <div className="pt-3 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-500 gap-2">
                  <span className="truncate">{act.divisiPenanggungJawab}</span>
                  <span className="font-semibold text-[#1E3A8A] shrink-0">Detail</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kegiatan-modal-title"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white rounded-xl border border-zinc-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[16/9] w-full overflow-hidden bg-zinc-100 relative">
              <ResilientImage
                src={activeModal.fotoUrl}
                alt={activeModal.judul}
                className="w-full h-full object-cover"
                fallbackLabel={activeModal.judul}
              />
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Tutup detail kegiatan"
                className="absolute top-3 right-3 w-10 h-10 rounded-lg bg-white/95 text-zinc-900 flex items-center justify-center border border-zinc-200 hover:bg-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 mb-2">
                <span className="font-semibold text-[#1E3A8A]">{activeModal.kategori}</span>
                <span aria-hidden="true">·</span>
                <span>{activeModal.divisiPenanggungJawab}</span>
                {activeModal.isTahunan && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#9A6B2F]">Agenda Tahunan</span>
                  </>
                )}
              </div>
              <h2
                id="kegiatan-modal-title"
                className="font-serif text-2xl font-semibold text-zinc-900 mb-4"
              >
                {activeModal.judul}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-4 border-y border-zinc-200 mb-5 text-xs text-zinc-600">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#1E3A8A] shrink-0" />
                  <span className="font-mono tabular-nums">{activeModal.tanggal}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#1E3A8A] shrink-0" />
                  <span>{activeModal.lokasi}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#1E3A8A] shrink-0" />
                  <span>{activeModal.peserta || 'Anggota & Umum'}</span>
                </div>
              </div>

              <p className="text-sm sm:text-base text-zinc-700 leading-[1.75] whitespace-pre-line">
                {activeModal.deskripsi || activeModal.ringkasan}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
