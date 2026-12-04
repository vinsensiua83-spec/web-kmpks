import { FormEvent, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, Search } from 'lucide-react';
import type {
  ActivityItem,
  OrgProfile,
  PublicAlumniItem,
  PublicPengurusItem,
} from '../types';
import type { ActivePage } from './Navbar';
import { ResilientImage } from './ResilientImage';
import { apiClient } from '../utils/apiClient';

interface BerandaPageProps {
  orgProfile: OrgProfile;
  pengurus: PublicPengurusItem[];
  alumni: PublicAlumniItem[];
  activities: ActivityItem[];
  onNavigate: (page: ActivePage, sectionId?: string) => void;
  onRefreshPublic: () => Promise<void>;
}

const DIVISION_CHOICES = [
  'Pengurus Inti (Sekretaris / Bendahara)',
  'Divisi Kerohanian',
  'Divisi PDD (Publikasi dan Dokumentasi)',
  'Divisi USDA (Usaha Dana)',
  'Divisi Minbat (Minat dan Bakat)',
  'Divisi HIE (Hubungan Internal dan Eksternal)',
];

export function BerandaPage({
  orgProfile,
  pengurus,
  alumni,
  activities,
  onNavigate,
}: BerandaPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [angkatanFilter, setAngkatanFilter] = useState('all');

  // Annual registration state
  const [regForm, setRegForm] = useState({
    nama: '',
    tanggalLahir: '',
    jenisKelamin: 'Laki-laki' as 'Laki-laki' | 'Perempuan',
    agama: 'Katolik',
    nio: '',
    noHp: '',
    alamat: '',
    asalParoki: '',
    angkatan: '2025',
    sosialMedia: '',
    statusPekerjaan: 'Mahasiswa',
    pilihanDivisi: DIVISION_CHOICES[1],
    motivasi: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const angkatanOptions = useMemo(() => {
    const unique = Array.from(new Set(alumni.map((a) => a.angkatan).filter(Boolean)));
    return unique.sort((a, b) => b.localeCompare(a));
  }, [alumni]);

  const filteredAlumni = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return alumni.filter((item) => {
      const matchAngkatan = angkatanFilter === 'all' || item.angkatan === angkatanFilter;
      if (!matchAngkatan) return false;
      if (!q) return true;
      return (
        item.nama.toLowerCase().includes(q) ||
        item.angkatan.toLowerCase().includes(q) ||
        item.nio.toLowerCase().includes(q) ||
        item.asalParoki.toLowerCase().includes(q)
      );
    });
  }, [alumni, searchQuery, angkatanFilter]);

  const featuredActivities = useMemo(() => {
    const annual = activities.filter((a) => a.isTahunan);
    return (annual.length > 0 ? annual : activities).slice(0, 3);
  }, [activities]);

  const featuredPI = useMemo(() => {
    return pengurus.filter((p) => p.divisi === 'PI').slice(0, 4);
  }, [pengurus]);

  const handleRegistrationSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);
    setSubmitting(true);
    try {
      await apiClient.submitRegistration(regForm);
      setSubmitSuccess(
        'Pendaftaran Anda telah tercatat. Tim pengurus akan menghubungi Anda melalui WhatsApp atau Instagram.'
      );
      setRegForm({
        nama: '',
        tanggalLahir: '',
        jenisKelamin: 'Laki-laki',
        agama: 'Katolik',
        nio: '',
        noHp: '',
        alamat: '',
        asalParoki: '',
        angkatan: '2025',
        sosialMedia: '',
        statusPekerjaan: 'Mahasiswa',
        pilihanDivisi: DIVISION_CHOICES[1],
        motivasi: '',
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Terjadi gangguan koneksi saat mengirim pendaftaran.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* 1. Hero & Informasi Organisasi */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 md:pt-14 md:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="flex items-center gap-4 mb-5">
              {orgProfile.logoUrl && (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border border-zinc-200 bg-white p-1 shrink-0">
                  <ResilientImage
                    src={orgProfile.logoUrl}
                    alt={`Logo ${orgProfile.name}`}
                    className="w-full h-full object-contain rounded-full"
                    fallbackLabel={orgProfile.name}
                    isPortrait
                  />
                </div>
              )}
              <div>
                <p className="text-xs font-medium tracking-wider uppercase text-[#9A6B2F]">
                  Portal Resmi Organisasi · Yogyakarta
                </p>
                <p className="font-serif text-xl sm:text-2xl font-semibold text-[#1E3A8A]">
                  {orgProfile.name}
                </p>
              </div>
            </div>
            <h1 className="font-serif text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.14] font-semibold tracking-tight text-zinc-900 mb-5">
              {orgProfile.fullName}
            </h1>
            <p className="text-base sm:text-lg text-zinc-600 leading-relaxed max-w-xl mb-8">
              {orgProfile.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="#pendaftaran-tahunan"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#172E6E] transition-colors whitespace-nowrap min-h-[44px]"
              >
                {orgProfile.registrationOpen ? 'Daftar Pengurus Tahunan' : 'Lihat Status Pendaftaran'}
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => onNavigate('profil')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-zinc-300 bg-white text-zinc-800 text-sm font-semibold hover:border-zinc-400 transition-colors whitespace-nowrap min-h-[44px]"
              >
                Profil Kepengurusan
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-64 sm:h-80 lg:h-full min-h-[300px] rounded-xl overflow-hidden border border-zinc-200 bg-zinc-100">
              <ResilientImage
                src={orgProfile.heroPhotoUrl}
                alt={`Kegiatan bersama ${orgProfile.name}`}
                className="w-full h-full object-cover"
                fallbackLabel={orgProfile.name}
              />
            </div>
          </div>
        </div>

        {/* Operational KPI Strip */}
        <div className="mt-10 pt-8 border-t border-zinc-200 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-zinc-500 mb-1">Pengurus Aktif</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-zinc-900">
              {pengurus.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500 mb-1">Alumni Terdata</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-zinc-900">
              {alumni.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500 mb-1">Struktur Divisi</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-zinc-900">9</p>
          </div>
          <div>
            <p className="text-xs text-zinc-500 mb-1">Pendaftaran Tahunan</p>
            <p className="text-base font-semibold text-zinc-900 mt-1">
              {orgProfile.registrationOpen ? 'Sedang Dibuka' : 'Ditutup'}
            </p>
          </div>
        </div>
      </section>

      {/* Latar Belakang, Visi & Misi */}
      <section className="border-t border-zinc-200 bg-white py-14 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-wider uppercase text-zinc-500 mb-2">
              01. Latar Belakang Organisasi
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-zinc-900 mb-5">
              Mengakar dalam Pelayanan, Merangkul Lintas Generasi
            </h2>
            <p className="text-zinc-600 leading-[1.75] text-base max-w-2xl">
              {orgProfile.background}
            </p>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="pb-6 border-b border-zinc-200">
              <h3 className="text-sm font-semibold text-zinc-900 mb-2">Visi Organisasi</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">{orgProfile.vision}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 mb-3">Misi Utama</h3>
              <ul className="space-y-2.5 text-sm text-zinc-600 leading-relaxed">
                {orgProfile.missions.map((misi, idx) => (
                  <li key={idx} className="flex gap-3">
                    <span className="font-mono tabular-nums text-xs text-[#1E3A8A] font-semibold mt-0.5">
                      0{idx + 1}
                    </span>
                    <span>{misi}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Foto Pengurus Terbaru */}
      <section className="border-t border-zinc-200 bg-[#F9F8F5] py-14 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-medium tracking-wider uppercase text-zinc-500 mb-2">
                02. Foto Pengurus Terbaru
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-zinc-900">
                {orgProfile.kabinetName}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profil')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap self-start md:self-auto"
            >
              Lihat Struktur Lengkap <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-xl overflow-hidden border border-zinc-200 bg-white mb-8 aspect-[16/9] max-h-[500px] w-full">
            <ResilientImage
              src={orgProfile.kabinetPhotoUrl}
              alt={orgProfile.kabinetName}
              className="w-full h-full object-cover"
              fallbackLabel={orgProfile.kabinetName}
            />
          </div>

          {featuredPI.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {featuredPI.map((person) => (
                <div
                  key={person.id}
                  className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center gap-3.5"
                >
                  <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-zinc-200">
                    <ResilientImage
                      src={person.fotoUrl}
                      alt={person.nama}
                      fallbackLabel={person.nama}
                      isPortrait
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-[#9A6B2F] font-medium truncate">{person.jabatan}</p>
                    <p className="text-sm font-semibold text-zinc-900 truncate">{person.nama}</p>
                    <p className="text-xs text-zinc-500 truncate">{person.asalParoki}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. Dokumentasi Kegiatan Tahunan */}
      <section className="border-t border-zinc-200 bg-white py-14 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium tracking-wider uppercase text-zinc-500 mb-2">
                03. Dokumentasi Kegiatan Tahunan
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-zinc-900">
                Agenda Unggulan & Jejak Karya
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('kegiatan')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap self-start md:self-auto"
            >
              Semua Dokumentasi Kegiatan <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredActivities.map((act) => (
              <article
                key={act.id}
                onClick={() => onNavigate('kegiatan')}
                className="group cursor-pointer border border-zinc-200 rounded-xl overflow-hidden bg-[#F9F8F5] hover:border-zinc-400 transition-colors flex flex-col"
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
                    <span className="font-medium text-[#1E3A8A]">{act.kategori}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{act.tanggal}</span>
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-zinc-900 mb-2">
                    {act.judul}
                  </h3>
                  <p className="text-sm text-zinc-600 leading-relaxed line-clamp-3 mb-4 flex-1">
                    {act.ringkasan}
                  </p>
                  <p className="text-xs text-zinc-500 truncate">{act.lokasi}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Direktori Alumni (Pencarian Nama / Kode Angkatan) */}
      <section
        id="direktori-alumni"
        className="border-t border-zinc-200 bg-[#F9F8F5] py-14 md:py-20"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-medium tracking-wider uppercase text-zinc-500 mb-2">
                04. Direktori Alumni
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-zinc-900 mb-2">
                Daftar Alumni Lintas Angkatan
              </h2>
              <p className="text-sm text-zinc-600 max-w-2xl">
                Cari alumni berdasarkan nama, NIO (Nomor Induk Organisasi), atau kode angkatan. Data
                ini tersinkronisasi dengan berkas Excel melalui Portal Admin.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 hover:text-[#1E3A8A] whitespace-nowrap self-start md:self-auto"
            >
              <Lock className="w-3.5 h-3.5" />
              Kelola & Sinkron Excel (Admin)
            </button>
          </div>

          {/* Search & Angkatan Filter Bar */}
          <div className="bg-white border border-zinc-200 rounded-xl p-4 mb-6 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama alumni, NIO, asal paroki, atau kode angkatan..."
                className="w-full pl-10 pr-4 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#F9F8F5] focus:bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
              />
            </div>

            <div className="flex items-center gap-3">
              <select
                value={angkatanFilter}
                onChange={(e) => setAngkatanFilter(e.target.value)}
                aria-label="Filter kode angkatan"
                className="px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#F9F8F5] focus:bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
              >
                <option value="all">Semua Angkatan</option>
                {angkatanOptions.map((ang) => (
                  <option key={ang} value={ang}>
                    Angkatan {ang}
                  </option>
                ))}
              </select>

              {(searchQuery || angkatanFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setAngkatanFilter('all');
                  }}
                  className="px-3.5 py-2.5 text-sm font-medium text-zinc-600 hover:text-zinc-900 border border-zinc-200 rounded-lg min-h-[44px] whitespace-nowrap"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 bg-[#F9F8F5] text-xs font-semibold text-zinc-600">
                    <th className="py-3.5 px-5">NIO</th>
                    <th className="py-3.5 px-5">Nama Lengkap</th>
                    <th className="py-3.5 px-5">Angkatan</th>
                    <th className="py-3.5 px-5">Alamat</th>
                    <th className="py-3.5 px-5">Asal Paroki</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 text-sm">
                  {filteredAlumni.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 px-5 text-center text-zinc-500">
                        Tidak ditemukan data alumni yang cocok dengan pencarian Anda.
                      </td>
                    </tr>
                  ) : (
                    filteredAlumni.map((al) => (
                      <tr key={al.id} className="hover:bg-[#F9F8F5]/70 transition-colors">
                        <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-[#1E3A8A] font-medium whitespace-nowrap">
                          {al.nio}
                        </td>
                        <td className="py-3.5 px-5 font-semibold text-zinc-900">{al.nama}</td>
                        <td className="py-3.5 px-5 font-mono tabular-nums text-zinc-600 whitespace-nowrap">
                          {al.angkatan || '-'}
                        </td>
                        <td className="py-3.5 px-5 text-zinc-600">{al.alamat || '-'}</td>
                        <td className="py-3.5 px-5 text-zinc-700">{al.asalParoki || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List View (HP Friendly) */}
          <div className="md:hidden space-y-3">
            {filteredAlumni.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-xl p-6 text-center text-sm text-zinc-500">
                Tidak ditemukan data alumni yang cocok dengan pencarian Anda.
              </div>
            ) : (
              filteredAlumni.map((al) => (
                <div key={al.id} className="bg-white border border-zinc-200 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                    <span className="font-mono tabular-nums font-medium text-[#1E3A8A]">
                      NIO {al.nio}
                    </span>
                    <span className="font-mono tabular-nums">Angkatan {al.angkatan || '-'}</span>
                  </div>
                  <h3 className="font-semibold text-zinc-900 text-base">{al.nama}</h3>
                  <dl className="text-xs text-zinc-600 space-y-1 pt-1 border-t border-zinc-100">
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-500">Asal Paroki</dt>
                      <dd className="text-right font-medium text-zinc-800">{al.asalParoki || '-'}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-zinc-500">Alamat</dt>
                      <dd className="text-right text-zinc-700">{al.alamat || '-'}</dd>
                    </div>
                  </dl>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 5. Pendaftaran Kepengurusan Tahunan */}
      <section
        id="pendaftaran-tahunan"
        className="border-t border-zinc-200 bg-white py-14 md:py-20"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="mb-8">
            <p className="text-xs font-medium tracking-wider uppercase text-zinc-500 mb-2">
              05. Pendaftaran Kepengurusan Tahunan
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-zinc-900 mb-2">
              {orgProfile.registrationTitle}
            </h2>
            <p className="text-sm text-zinc-600">
              Periode: <span className="font-medium text-zinc-900">{orgProfile.registrationPeriod}</span>
              <span aria-hidden="true"> · </span>
              Status:{' '}
              <span
                className={`font-semibold ${
                  orgProfile.registrationOpen ? 'text-emerald-700' : 'text-zinc-700'
                }`}
              >
                {orgProfile.registrationOpen ? 'Dibuka' : 'Ditutup'}
              </span>
            </p>
          </div>

          {!orgProfile.registrationOpen ? (
            <div className="border border-zinc-200 bg-[#F9F8F5] rounded-xl p-8 text-center space-y-3">
              <h3 className="font-serif text-xl font-semibold text-zinc-900">
                Pendaftaran Kepengurusan Saat Ini Ditutup
              </h3>
              <p className="text-sm text-zinc-600 max-w-lg mx-auto leading-relaxed">
                {orgProfile.registrationInfo} Silakan pantau informasi periode pembukaan berikutnya
                atau hubungi sekretariat melalui {orgProfile.email}.
              </p>
            </div>
          ) : (
            <div className="border border-zinc-200 bg-[#F9F8F5] rounded-xl p-6 sm:p-8">
              <p className="text-sm text-zinc-600 mb-6 leading-relaxed">
                {orgProfile.registrationInfo}
              </p>

              {submitSuccess && (
                <div className="mb-6 p-4 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-900 text-sm flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{submitSuccess}</span>
                </div>
              )}

              {submitError && (
                <div className="mb-6 p-4 rounded-lg border border-red-300 bg-red-50 text-red-900 text-sm">
                  {submitError}
                </div>
              )}

              <form onSubmit={handleRegistrationSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Nama Lengkap *
                    </label>
                    <input
                      required
                      type="text"
                      value={regForm.nama}
                      onChange={(e) => setRegForm({ ...regForm, nama: e.target.value })}
                      placeholder="Contoh: Yohanes Adi Pratama"
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Tanggal Lahir
                    </label>
                    <input
                      type="date"
                      value={regForm.tanggalLahir}
                      onChange={(e) => setRegForm({ ...regForm, tanggalLahir: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Jenis Kelamin
                    </label>
                    <select
                      value={regForm.jenisKelamin}
                      onChange={(e) =>
                        setRegForm({
                          ...regForm,
                          jenisKelamin: e.target.value as 'Laki-laki' | 'Perempuan',
                        })
                      }
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                    >
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Agama
                    </label>
                    <input
                      type="text"
                      value={regForm.agama}
                      onChange={(e) => setRegForm({ ...regForm, agama: e.target.value })}
                      placeholder="Katolik"
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      NIO (Opsional jika sudah punya)
                    </label>
                    <input
                      type="text"
                      value={regForm.nio}
                      onChange={(e) => setRegForm({ ...regForm, nio: e.target.value })}
                      placeholder="Contoh: 2025.01.008 atau kosongkan"
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      No HP / WhatsApp *
                    </label>
                    <input
                      required
                      type="tel"
                      value={regForm.noHp}
                      onChange={(e) => setRegForm({ ...regForm, noHp: e.target.value })}
                      placeholder="0812-xxxx-xxxx"
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Asal Paroki *
                    </label>
                    <input
                      required
                      type="text"
                      value={regForm.asalParoki}
                      onChange={(e) => setRegForm({ ...regForm, asalParoki: e.target.value })}
                      placeholder="Contoh: Paroki St. Antonius Kotabaru"
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Kode Angkatan *
                    </label>
                    <input
                      required
                      type="text"
                      value={regForm.angkatan}
                      onChange={(e) => setRegForm({ ...regForm, angkatan: e.target.value })}
                      placeholder="Contoh: 2025"
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Sosial Media (Instagram/LinkedIn)
                    </label>
                    <input
                      type="text"
                      value={regForm.sosialMedia}
                      onChange={(e) => setRegForm({ ...regForm, sosialMedia: e.target.value })}
                      placeholder="@username"
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Status Mahasiswa / Pekerjaan
                    </label>
                    <input
                      type="text"
                      value={regForm.statusPekerjaan}
                      onChange={(e) =>
                        setRegForm({ ...regForm, statusPekerjaan: e.target.value })
                      }
                      placeholder="Contoh: Mahasiswa Teknik Informatika"
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Alamat Domisili
                  </label>
                  <input
                    type="text"
                    value={regForm.alamat}
                    onChange={(e) => setRegForm({ ...regForm, alamat: e.target.value })}
                    placeholder="Alamat kost atau rumah saat ini"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Pilihan Divisi Kepengurusan *
                  </label>
                  <select
                    required
                    value={regForm.pilihanDivisi}
                    onChange={(e) => setRegForm({ ...regForm, pilihanDivisi: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  >
                    {DIVISION_CHOICES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Motivasi & Pengalaman Singkat
                  </label>
                  <textarea
                    rows={3}
                    value={regForm.motivasi}
                    onChange={(e) => setRegForm({ ...regForm, motivasi: e.target.value })}
                    placeholder="Ceritakan singkat motivasi Anda bergabung dalam kepengurusan tahunan..."
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#172E6E] disabled:opacity-60 transition-colors min-h-[44px]"
                  >
                    {submitting ? 'Mengirim Pendaftaran...' : 'Kirim Pendaftaran Pengurus'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
