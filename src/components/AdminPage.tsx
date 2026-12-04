import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import {
  DIVISI_LIST,
  type ActivityCategory,
  type ActivityItem,
  type AdminDashboardPayload,
  type AuthStatusPayload,
  type DivisiKey,
  type MemberRecord,
  type OrgProfile,
  type RegistrationSubmission,
} from '../types';
import {
  downloadExcelTemplate,
  exportMembersToExcel,
  parseExcelMembersFile,
  type ParsedExcelMemberRow,
} from '../utils/excel';
import { resizeImageToDataUrl } from '../utils/imageUpload';
import { ResilientImage } from './ResilientImage';

interface AdminPageProps {
  authToken: string | null;
  authStatus: AuthStatusPayload;
  onAuthSuccess: (token: string) => void;
  onLogout: () => void;
  onPublicDataChanged: () => Promise<void>;
}

type AdminTab = 'members' | 'kepengurusan' | 'kegiatan' | 'pendaftaran';

const JABATAN_PRESETS = [
  'Moderator',
  'Dewan Konsultasi 1',
  'Dewan Konsultasi 2',
  'Ketua BPK',
  'Anggota BPK',
  'Ketua',
  'Wakil Ketua 1',
  'Wakil Ketua 2',
  'Sekretaris 1',
  'Sekretaris 2',
  'Bendahara 1',
  'Bendahara 2',
  'Koordinator',
  'Anggota 1',
  'Anggota 2',
];

const EMPTY_MEMBER_FORM: Omit<MemberRecord, 'id' | 'updatedAt'> = {
  nio: '',
  nama: '',
  alamat: '',
  asalParoki: '',
  angkatan: '2025',
  divisi: '',
  jabatan: '',
  fotoUrl: '',
  urutan: 10,
  tanggalLahir: '',
  jenisKelamin: 'Laki-laki',
  agama: 'Katolik',
  noHp: '',
  sosialMedia: '',
  statusPekerjaan: 'Mahasiswa',
  statusKeaktifan: 'Alumni',
};

const EMPTY_ACTIVITY_FORM: Omit<ActivityItem, 'id'> = {
  judul: '',
  kategori: 'Tahunan',
  tanggal: new Date().toISOString().slice(0, 10),
  lokasi: '',
  divisiPenanggungJawab: '',
  ringkasan: '',
  deskripsi: '',
  fotoUrl: '',
  isTahunan: true,
  peserta: '',
};

export function AdminPage({
  authToken,
  authStatus,
  onAuthSuccess,
  onLogout,
  onPublicDataChanged,
}: AdminPageProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('members');
  const [adminData, setAdminData] = useState<AdminDashboardPayload | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Member & Alumni Filters
  const [memberSearch, setMemberSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Alumni' | 'Aktif'>('all');
  const [divisiFilter, setDivisiFilter] = useState<string>('all');

  // Member Modal
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [memberForm, setMemberForm] = useState(EMPTY_MEMBER_FORM);
  const [savingMember, setSavingMember] = useState(false);

  // Excel Import Preview Modal
  const [excelPreviewRows, setExcelPreviewRows] = useState<ParsedExcelMemberRow[] | null>(null);
  const [importingExcel, setImportingExcel] = useState(false);

  // Activity Modal
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [activityForm, setActivityForm] = useState(EMPTY_ACTIVITY_FORM);
  const [savingActivity, setSavingActivity] = useState(false);

  // Profile Form State
  const [profileForm, setProfileForm] = useState<OrgProfile | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const notify = (type: 'ok' | 'err', text: string) => {
    setBannerMsg({ type, text });
    window.setTimeout(() => {
      setBannerMsg((cur) => (cur?.text === text ? null : cur));
    }, 5000);
  };

  const fetchAdminData = async (token: string) => {
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/data', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (!res.ok) throw new Error('Gagal memuat data admin.');
      const payload = (await res.json()) as AdminDashboardPayload;
      setAdminData(payload);
      setProfileForm(payload.orgProfile);
    } catch {
      notify('err', 'Gagal mengambil data panel admin.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (authToken) {
      fetchAdminData(authToken);
    } else {
      setAdminData(null);
    }
  }, [authToken]);

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (password.length < 6) {
      setAuthError('Kata sandi minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Gagal menyimpan kata sandi admin.');
        return;
      }
      setPassword('');
      setConfirmPassword('');
      onAuthSuccess(data.token);
    } catch {
      setAuthError('Gagal menghubungi server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Login gagal.');
        return;
      }
      setPassword('');
      onAuthSuccess(data.token);
    } catch {
      setAuthError('Gagal menghubungi server.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Filtered Members for Tab 1 (Data Alumni & Anggota)
  const filteredMembers = useMemo(() => {
    if (!adminData) return [];
    const q = memberSearch.trim().toLowerCase();
    return adminData.members.filter((m) => {
      if (statusFilter !== 'all' && m.statusKeaktifan !== statusFilter) return false;
      if (!q) return true;
      return (
        m.nama.toLowerCase().includes(q) ||
        m.nio.toLowerCase().includes(q) ||
        m.angkatan.toLowerCase().includes(q) ||
        m.asalParoki.toLowerCase().includes(q) ||
        m.statusPekerjaan.toLowerCase().includes(q)
      );
    });
  }, [adminData, memberSearch, statusFilter]);

  // Filtered Pengurus for Tab 2
  const filteredPengurus = useMemo(() => {
    if (!adminData) return [];
    return adminData.members
      .filter((m) => Boolean(m.divisi && m.jabatan))
      .filter((m) => divisiFilter === 'all' || m.divisi === divisiFilter)
      .sort((a, b) => a.urutan - b.urutan);
  }, [adminData, divisiFilter]);

  const openNewMemberModal = (presetPengurus = false) => {
    setEditingMemberId(null);
    setMemberForm({
      ...EMPTY_MEMBER_FORM,
      statusKeaktifan: presetPengurus ? 'Aktif' : 'Alumni',
      divisi: presetPengurus ? 'PI' : '',
      jabatan: presetPengurus ? 'Anggota 1' : '',
    });
    setMemberModalOpen(true);
  };

  const openEditMemberModal = (m: MemberRecord) => {
    setEditingMemberId(m.id);
    setMemberForm({
      nio: m.nio,
      nama: m.nama,
      alamat: m.alamat,
      asalParoki: m.asalParoki,
      angkatan: m.angkatan,
      divisi: m.divisi,
      jabatan: m.jabatan,
      fotoUrl: m.fotoUrl,
      urutan: m.urutan,
      tanggalLahir: m.tanggalLahir,
      jenisKelamin: m.jenisKelamin || 'Laki-laki',
      agama: m.agama || 'Katolik',
      noHp: m.noHp,
      sosialMedia: m.sosialMedia,
      statusPekerjaan: m.statusPekerjaan,
      statusKeaktifan: m.statusKeaktifan,
    });
    setMemberModalOpen(true);
  };

  const handleSaveMember = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSavingMember(true);
    try {
      const url = editingMemberId
        ? `/api/admin/members/${editingMemberId}`
        : '/api/admin/members';
      const method = editingMemberId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(memberForm),
      });
      const data = await res.json();
      if (!res.ok) {
        notify('err', data.error || 'Gagal menyimpan data anggota.');
        return;
      }
      setMemberModalOpen(false);
      await fetchAdminData(authToken);
      await onPublicDataChanged();
      notify('ok', editingMemberId ? 'Data berhasil diperbarui.' : 'Data baru berhasil ditambahkan.');
    } catch {
      notify('err', 'Terjadi kesalahan saat menyimpan data.');
    } finally {
      setSavingMember(false);
    }
  };

  const handleDeleteMember = async (id: string, nama: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/admin/members/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) throw new Error();
      await fetchAdminData(authToken);
      await onPublicDataChanged();
      notify('ok', `Data "${nama}" telah dihapus.`);
    } catch {
      notify('err', 'Gagal menghapus data.');
    }
  };

  const handleMemberPhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file, 640);
      setMemberForm((prev) => ({ ...prev, fotoUrl: dataUrl }));
    } catch {
      notify('err', 'Gagal memproses foto yang diunggah.');
    }
  };

  const handleExcelFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const rows = await parseExcelMembersFile(file);
      if (rows.length === 0) {
        notify(
          'err',
          'Tidak ditemukan baris valid. Pastikan file Excel memiliki kolom minimal "NIO" dan "Nama".'
        );
        return;
      }
      setExcelPreviewRows(rows);
    } catch {
      notify('err', 'Gagal membaca berkas Excel. Pastikan format .xlsx, .xls, atau .csv.');
    }
  };

  const handleConfirmExcelImport = async () => {
    if (!authToken || !excelPreviewRows) return;
    setImportingExcel(true);
    try {
      const res = await fetch('/api/admin/members/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ rows: excelPreviewRows }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify('err', data.error || 'Gagal mengimpor data Excel.');
        return;
      }
      setExcelPreviewRows(null);
      await fetchAdminData(authToken);
      await onPublicDataChanged();
      notify(
        'ok',
        `Sinkronisasi Excel berhasil: ${data.inserted} data ditambahkan, ${data.updated} data diperbarui.`
      );
    } catch {
      notify('err', 'Terjadi kesalahan saat mengimpor Excel.');
    } finally {
      setImportingExcel(false);
    }
  };

  const handleServerExcelDownload = async () => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/admin/export/excel', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'data-organisasi-lengkap.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('ok', 'Berkas Excel lengkap berhasil diunduh.');
    } catch {
      if (adminData) {
        exportMembersToExcel(adminData.members);
      }
    }
  };

  // Activity handlers
  const openNewActivityModal = () => {
    setEditingActivityId(null);
    setActivityForm(EMPTY_ACTIVITY_FORM);
    setActivityModalOpen(true);
  };

  const openEditActivityModal = (act: ActivityItem) => {
    setEditingActivityId(act.id);
    setActivityForm({
      judul: act.judul,
      kategori: act.kategori,
      tanggal: act.tanggal,
      lokasi: act.lokasi,
      divisiPenanggungJawab: act.divisiPenanggungJawab,
      ringkasan: act.ringkasan,
      deskripsi: act.deskripsi,
      fotoUrl: act.fotoUrl,
      isTahunan: act.isTahunan,
      peserta: act.peserta,
    });
    setActivityModalOpen(true);
  };

  const handleActivityPhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file, 1080);
      setActivityForm((prev) => ({ ...prev, fotoUrl: dataUrl }));
    } catch {
      notify('err', 'Gagal memproses foto kegiatan.');
    }
  };

  const handleSaveActivity = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSavingActivity(true);
    try {
      const url = editingActivityId
        ? `/api/admin/activities/${editingActivityId}`
        : '/api/admin/activities';
      const method = editingActivityId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(activityForm),
      });
      const data = await res.json();
      if (!res.ok) {
        notify('err', data.error || 'Gagal menyimpan kegiatan.');
        return;
      }
      setActivityModalOpen(false);
      await fetchAdminData(authToken);
      await onPublicDataChanged();
      notify('ok', editingActivityId ? 'Kegiatan diperbarui.' : 'Kegiatan baru ditambahkan.');
    } catch {
      notify('err', 'Gagal menyimpan kegiatan.');
    } finally {
      setSavingActivity(false);
    }
  };

  const handleDeleteActivity = async (id: string, judul: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/admin/activities/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) throw new Error();
      await fetchAdminData(authToken);
      await onPublicDataChanged();
      notify('ok', `Kegiatan "${judul}" telah dihapus.`);
    } catch {
      notify('err', 'Gagal menghapus kegiatan.');
    }
  };

  // Profile & Registration Toggle Handlers
  const handleSaveProfile = async (nextProfile: OrgProfile) => {
    if (!authToken) return;
    setSavingProfile(true);
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(nextProfile),
      });
      if (!res.ok) throw new Error();
      await fetchAdminData(authToken);
      await onPublicDataChanged();
      notify('ok', 'Pengaturan organisasi & pendaftaran berhasil disimpan.');
    } catch {
      notify('err', 'Gagal menyimpan pengaturan.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleRegistration = async () => {
    if (!profileForm) return;
    const updated = { ...profileForm, registrationOpen: !profileForm.registrationOpen };
    setProfileForm(updated);
    await handleSaveProfile(updated);
  };

  const handleUpdateRegStatus = async (
    id: string,
    statusSeleksi: RegistrationSubmission['statusSeleksi']
  ) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/admin/registrations/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ statusSeleksi }),
      });
      if (!res.ok) throw new Error();
      await fetchAdminData(authToken);
      notify('ok', `Status pendaftar diubah menjadi ${statusSeleksi}.`);
    } catch {
      notify('err', 'Gagal memperbarui status pendaftar.');
    }
  };

  const handlePromoteApplicant = async (reg: RegistrationSubmission) => {
    if (!authToken) return;
    const mappedDivisi = DIVISI_LIST.find((d) =>
      reg.pilihanDivisi.toLowerCase().includes(d.key.toLowerCase())
    )?.key || 'Kerohanian';
    try {
      const res = await fetch(`/api/admin/registrations/${reg.id}/promote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ divisi: mappedDivisi, jabatan: 'Anggota 1' }),
      });
      if (!res.ok) throw new Error();
      await fetchAdminData(authToken);
      await onPublicDataChanged();
      notify('ok', `${reg.nama} diterima dan masuk ke daftar Pengurus Aktif (${mappedDivisi}).`);
    } catch {
      notify('err', 'Gagal memproses penerimaan pendaftar.');
    }
  };

  // RENDER LOGIN / FIRST-RUN SETUP GATE IF UNAUTHENTICATED
  if (!authToken) {
    return (
      <div className="max-w-md mx-auto px-4 py-14 md:py-24">
        <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8">
          <div className="w-11 h-11 rounded-lg bg-[#EEF2F9] text-[#1E3A8A] flex items-center justify-center mb-5">
            <Lock className="w-5 h-5" />
          </div>

          {authStatus.needsSetup ? (
            <>
              <h1 className="font-serif text-2xl font-semibold text-zinc-900 mb-2">
                Aktivasi Portal Admin
              </h1>
              <p className="text-sm text-zinc-600 leading-relaxed mb-6">
                Buat kata sandi admin pertama kali untuk mengamankan pengelolaan data alumni,
                pengurus, kegiatan, dan sinkronisasi Excel.
              </p>

              {authError && (
                <div className="mb-4 p-3 rounded-lg border border-red-300 bg-red-50 text-red-800 text-xs font-medium">
                  {authError}
                </div>
              )}

              <form onSubmit={handleSetupSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Kata Sandi Admin Baru
                  </label>
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Ulangi Kata Sandi
                  </label>
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#172E6E] disabled:opacity-60 transition-colors min-h-[44px]"
                >
                  {authLoading ? 'Menyimpan...' : 'Simpan & Masuk Dashboard'}
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 className="font-serif text-2xl font-semibold text-zinc-900 mb-2">
                Login Portal Admin
              </h1>
              <p className="text-sm text-zinc-600 leading-relaxed mb-6">
                Masuk untuk melihat data pribadi anggota/alumni secara lengkap, mengedit
                kepengurusan, menghubungkan Excel, dan mengatur pendaftaran tahunan.
              </p>

              {authError && (
                <div className="mb-4 p-3 rounded-lg border border-red-300 bg-red-50 text-red-800 text-xs font-medium">
                  {authError}
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Kata Sandi Admin
                  </label>
                  <input
                    required
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi admin"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:border-[#1E3A8A] focus:outline-none min-h-[44px]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#172E6E] disabled:opacity-60 transition-colors min-h-[44px]"
                >
                  {authLoading ? 'Memverifikasi...' : 'Masuk Portal Admin'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 pb-6 mb-6">
        <div>
          <p className="text-xs font-medium tracking-wider uppercase text-[#9A6B2F] mb-1">
            Panel Kendali Khusus Admin
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-zinc-900">
            Dashboard Pengelolaan Organisasi
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleServerExcelDownload}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-zinc-800 hover:border-zinc-400 min-h-[40px] whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#1E3A8A]" />
            Export Excel Lengkap
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-zinc-700 hover:text-red-700 hover:border-red-300 min-h-[40px] whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </div>

      {bannerMsg && (
        <div
          className={`mb-6 p-4 rounded-xl border text-sm flex items-center justify-between gap-3 ${
            bannerMsg.type === 'ok'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{bannerMsg.text}</span>
          </div>
          <button type="button" onClick={() => setBannerMsg(null)} aria-label="Tutup pesan">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Admin Navigation Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        <button
          type="button"
          onClick={() => setActiveTab('members')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap min-h-[40px] ${
            activeTab === 'members'
              ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
              : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
          }`}
        >
          Data Alumni & Anggota ({adminData?.members.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('kepengurusan')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap min-h-[40px] ${
            activeTab === 'kepengurusan'
              ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
              : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
          }`}
        >
          Data Kepengurusan
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('kegiatan')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap min-h-[40px] ${
            activeTab === 'kegiatan'
              ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
              : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
          }`}
        >
          Kegiatan ({adminData?.activities.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pendaftaran')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap min-h-[40px] ${
            activeTab === 'pendaftaran'
              ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
              : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
          }`}
        >
          Pendaftaran & Pengaturan ({adminData?.registrations.length ?? 0})
        </button>
      </div>

      {loadingData && !adminData ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center text-sm text-zinc-500">
          Memuat data dashboard admin...
        </div>
      ) : null}

      {/* TAB 1: DATA ALUMNI & ANGGOTA LENGKAP + KONEKSI EXCEL */}
      {adminData && activeTab === 'members' && (
        <div className="space-y-6">
          {/* Excel Sync Toolbar */}
          <div className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#EEF2F9] text-[#1E3A8A] flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-zinc-900">
                  Integrasi Berkas Excel (.xlsx / .csv)
                </h2>
                <p className="text-xs text-zinc-600 mt-0.5">
                  Tambah atau perbarui data alumni & anggota sekaligus dari Excel, atau unduh seluruh
                  database lengkap ke spreadsheet.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={downloadExcelTemplate}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-300 bg-[#F9F8F5] text-zinc-800 hover:bg-zinc-100 whitespace-nowrap min-h-[40px]"
              >
                Template Excel
              </button>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#1E3A8A] text-[#1E3A8A] bg-white hover:bg-[#EEF2F9] cursor-pointer whitespace-nowrap min-h-[40px]">
                <Upload className="w-3.5 h-3.5" />
                Import Excel
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleExcelFileChange}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={() => exportMembersToExcel(filteredMembers)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-300 bg-white text-zinc-800 hover:border-zinc-400 whitespace-nowrap min-h-[40px]"
              >
                <Download className="w-3.5 h-3.5" />
                Export Tabel Ini
              </button>
              <button
                type="button"
                onClick={() => openNewMemberModal(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] whitespace-nowrap min-h-[40px]"
              >
                <Plus className="w-4 h-4" />
                Tambah Data
              </button>
            </div>
          </div>

          {/* Search & Status Filter */}
          <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Cari nama, NIO, angkatan, paroki, pekerjaan..."
                className="w-full pl-10 pr-4 py-2 text-sm border border-zinc-200 rounded-lg bg-[#F9F8F5] focus:bg-white focus:border-[#1E3A8A] focus:outline-none min-h-[42px]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'Alumni' | 'Aktif')}
              className="px-3.5 py-2 text-sm border border-zinc-200 rounded-lg bg-[#F9F8F5] min-h-[42px]"
            >
              <option value="all">Semua Status (Aktif & Alumni)</option>
              <option value="Alumni">Hanya Alumni</option>
              <option value="Aktif">Hanya Pengurus / Aktif</option>
            </select>
          </div>

          {/* Private Admin Table (Desktop) */}
          <div className="hidden lg:block bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 bg-[#F9F8F5] font-semibold text-zinc-600">
                    <th className="py-3 px-4">NIO</th>
                    <th className="py-3 px-4">Nama & JK</th>
                    <th className="py-3 px-4">Tgl Lahir & Agama</th>
                    <th className="py-3 px-4">No HP & Sosmed</th>
                    <th className="py-3 px-4">Asal Paroki & Alamat</th>
                    <th className="py-3 px-4">Pekerjaan / Mahasiswa</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {filteredMembers.map((m) => (
                    <tr key={m.id} className="hover:bg-[#F9F8F5]/70">
                      <td className="py-3 px-4 font-mono tabular-nums text-[#1E3A8A] font-medium whitespace-nowrap">
                        {m.nio}
                        <div className="text-[11px] text-zinc-400">Angk. {m.angkatan || '-'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-zinc-900">{m.nama}</div>
                        <div className="text-zinc-500">{m.jenisKelamin || '-'}</div>
                      </td>
                      <td className="py-3 px-4 text-zinc-600 whitespace-nowrap">
                        <div className="font-mono tabular-nums">{m.tanggalLahir || '-'}</div>
                        <div>{m.agama || '-'}</div>
                      </td>
                      <td className="py-3 px-4 text-zinc-600">
                        <div className="font-mono tabular-nums">{m.noHp || '-'}</div>
                        <div className="text-[#1E3A8A]">{m.sosialMedia || '-'}</div>
                      </td>
                      <td className="py-3 px-4 text-zinc-600 max-w-[200px]">
                        <div className="font-medium text-zinc-800 truncate">{m.asalParoki || '-'}</div>
                        <div className="truncate text-zinc-500">{m.alamat || '-'}</div>
                      </td>
                      <td className="py-3 px-4 text-zinc-700 max-w-[180px]">
                        <div className="truncate">{m.statusPekerjaan || '-'}</div>
                        {m.jabatan && (
                          <div className="text-[11px] text-[#9A6B2F] truncate">
                            {m.divisi} · {m.jabatan}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-semibold">
                        <span
                          className={
                            m.statusKeaktifan === 'Aktif' ? 'text-emerald-700' : 'text-zinc-700'
                          }
                        >
                          {m.statusKeaktifan}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditMemberModal(m)}
                            aria-label={`Edit ${m.nama}`}
                            className="p-2 rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-[#1E3A8A]"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMember(m.id, m.nama)}
                            aria-label={`Hapus ${m.nama}`}
                            className="p-2 rounded-lg text-zinc-600 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile / Tablet Card List */}
          <div className="lg:hidden space-y-3">
            {filteredMembers.map((m) => (
              <div key={m.id} className="bg-white border border-zinc-200 rounded-xl p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono tabular-nums text-[#1E3A8A]">
                      {m.nio} · Angk. {m.angkatan || '-'} · {m.statusKeaktifan}
                    </p>
                    <h3 className="font-semibold text-zinc-900 text-base">{m.nama}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditMemberModal(m)}
                      className="p-2 rounded-lg border border-zinc-200 text-zinc-700 min-w-[40px] min-h-[40px] flex items-center justify-center"
                      aria-label={`Edit ${m.nama}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMember(m.id, m.nama)}
                      className="p-2 rounded-lg border border-zinc-200 text-red-700 min-w-[40px] min-h-[40px] flex items-center justify-center"
                      aria-label={`Hapus ${m.nama}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs pt-2 border-t border-zinc-100">
                  <div>
                    <dt className="text-zinc-400">No HP</dt>
                    <dd className="font-mono tabular-nums text-zinc-800">{m.noHp || '-'}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">Sosial Media</dt>
                    <dd className="text-zinc-800 truncate">{m.sosialMedia || '-'}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">Tgl Lahir / JK</dt>
                    <dd className="text-zinc-800">
                      {m.tanggalLahir || '-'} · {m.jenisKelamin || '-'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">Agama</dt>
                    <dd className="text-zinc-800">{m.agama || '-'}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-zinc-400">Status Pekerjaan / Mahasiswa</dt>
                    <dd className="text-zinc-800">{m.statusPekerjaan || '-'}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-zinc-400">Paroki & Alamat</dt>
                    <dd className="text-zinc-700">
                      {m.asalParoki || '-'} — {m.alamat || '-'}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: DATA KEPENGURUSAN */}
      {adminData && activeTab === 'kepengurusan' && (
        <div className="space-y-6">
          <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <select
              value={divisiFilter}
              onChange={(e) => setDivisiFilter(e.target.value)}
              className="px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#F9F8F5] min-h-[42px]"
            >
              <option value="all">Semua Divisi Kepengurusan</option>
              {DIVISI_LIST.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => openNewMemberModal(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] whitespace-nowrap min-h-[42px]"
            >
              <Plus className="w-4 h-4" />
              Tambah Pengurus Baru
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPengurus.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-16 h-20 rounded-lg overflow-hidden shrink-0 border border-zinc-200">
                    <ResilientImage
                      src={p.fotoUrl}
                      alt={p.nama}
                      fallbackLabel={p.nama}
                      isPortrait
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#1E3A8A] truncate">
                      {p.divisi} · {p.jabatan}
                    </p>
                    <h3 className="font-serif text-base font-semibold text-zinc-900 truncate">
                      {p.nama}
                    </h3>
                    <p className="text-xs font-mono tabular-nums text-zinc-500 mt-0.5">
                      NIO {p.nio}
                    </p>
                    <p className="text-xs text-zinc-600 mt-1 truncate">{p.statusPekerjaan}</p>
                    <p className="text-xs text-zinc-500 truncate">
                      {p.noHp} · {p.sosialMedia || '-'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-zinc-100 text-xs">
                  <span className="text-zinc-500">
                    Status: <strong className="text-zinc-800">{p.statusKeaktifan}</strong>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditMemberModal(p)}
                      className="px-2.5 py-1.5 rounded border border-zinc-200 text-zinc-700 hover:border-zinc-400 font-medium"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMember(p.id, p.nama)}
                      className="px-2.5 py-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50 font-medium"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: KEGIATAN & DOKUMENTASI */}
      {adminData && activeTab === 'kegiatan' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-600">
              Kelola informasi kegiatan tahunan, divisi, dan dokumentasi foto.
            </p>
            <button
              type="button"
              onClick={openNewActivityModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] whitespace-nowrap min-h-[42px]"
            >
              <Plus className="w-4 h-4" />
              Tambah Kegiatan
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {adminData.activities.map((act) => (
              <div
                key={act.id}
                className="bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col sm:flex-row"
              >
                <div className="sm:w-44 h-44 sm:h-auto shrink-0 bg-zinc-100">
                  <ResilientImage
                    src={act.fotoUrl}
                    alt={act.judul}
                    className="w-full h-full object-cover"
                    fallbackLabel={act.judul}
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-zinc-500 mb-1">
                      <span className="font-semibold text-[#1E3A8A]">{act.kategori}</span> ·{' '}
                      <span className="font-mono tabular-nums">{act.tanggal}</span>
                    </p>
                    <h3 className="font-serif text-base font-semibold text-zinc-900 mb-1">
                      {act.judul}
                    </h3>
                    <p className="text-xs text-zinc-600 line-clamp-2">{act.ringkasan}</p>
                  </div>
                  <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-zinc-100 text-xs">
                    <button
                      type="button"
                      onClick={() => openEditActivityModal(act)}
                      className="px-3 py-1.5 rounded border border-zinc-200 font-medium text-zinc-700 hover:border-zinc-400"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteActivity(act.id, act.judul)}
                      className="px-3 py-1.5 rounded border border-red-200 font-medium text-red-700 hover:bg-red-50"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: PENDAFTARAN TAHUNAN & PENGATURAN ORGANISASI */}
      {adminData && profileForm && activeTab === 'pendaftaran' && (
        <div className="space-y-8">
          {/* Buka/Tutup Pendaftaran Switch */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-zinc-900">
                Status Pendaftaran Kepengurusan Tahunan
              </h2>
              <p className="text-sm text-zinc-600 mt-1">
                Aktifkan saat masa open recruitment dimulai dan tutup kembali ketika periode selesai.
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleRegistration}
              disabled={savingProfile}
              className={`px-5 py-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap min-h-[44px] ${
                profileForm.registrationOpen
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                  : 'bg-zinc-800 text-white hover:bg-zinc-900'
              }`}
            >
              {profileForm.registrationOpen
                ? 'Pendaftaran DIBUKA (Klik untuk Tutup)'
                : 'Pendaftaran DITUTUP (Klik untuk Buka)'}
            </button>
          </div>

          {/* Daftar Pendaftar Masuk */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6">
            <h2 className="font-serif text-xl font-semibold text-zinc-900 mb-4">
              Pendaftar Kepengurusan Masuk ({adminData.registrations.length})
            </h2>
            {adminData.registrations.length === 0 ? (
              <p className="text-sm text-zinc-500">
                Belum ada pendaftar masuk untuk periode ini.
              </p>
            ) : (
              <div className="space-y-4">
                {adminData.registrations.map((reg) => (
                  <div
                    key={reg.id}
                    className="border border-zinc-200 rounded-xl p-4 bg-[#F9F8F5] space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono tabular-nums text-zinc-500">
                          {reg.createdAt.slice(0, 10)} · Angkatan {reg.angkatan} ·{' '}
                          {reg.pilihanDivisi}
                        </p>
                        <h3 className="font-semibold text-zinc-900 text-base">{reg.nama}</h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={reg.statusSeleksi}
                          onChange={(e) =>
                            handleUpdateRegStatus(
                              reg.id,
                              e.target.value as RegistrationSubmission['statusSeleksi']
                            )
                          }
                          className="px-3 py-1.5 text-xs font-semibold border border-zinc-300 rounded-lg bg-white"
                        >
                          <option value="Menunggu">Menunggu</option>
                          <option value="Cadangan">Cadangan</option>
                          <option value="Diterima">Diterima</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handlePromoteApplicant(reg)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E]"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          Jadikan Pengurus Aktif
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-zinc-600 pt-2 border-t border-zinc-200">
                      <div>No HP: {reg.noHp}</div>
                      <div>Paroki: {reg.asalParoki}</div>
                      <div>Sosmed: {reg.sosialMedia || '-'}</div>
                      <div>Status: {reg.statusPekerjaan}</div>
                      <div>
                        JK / Agama: {reg.jenisKelamin} · {reg.agama}
                      </div>
                      <div>Tgl Lahir: {reg.tanggalLahir || '-'}</div>
                    </div>
                    {reg.motivasi && (
                      <p className="text-xs text-zinc-700 bg-white p-3 rounded-lg border border-zinc-200">
                        Motivasi: {reg.motivasi}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pengaturan Profil Organisasi & Jadwal Pendaftaran */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveProfile(profileForm);
            }}
            className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="font-serif text-xl font-semibold text-zinc-900 mb-2">
              Pengaturan Informasi Organisasi & Pendaftaran
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Nama Singkat Organisasi
                </label>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Nama Lengkap Organisasi
                </label>
                <input
                  type="text"
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Judul Pendaftaran Tahunan
                </label>
                <input
                  type="text"
                  value={profileForm.registrationTitle}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, registrationTitle: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Periode Pendaftaran
                </label>
                <input
                  type="text"
                  value={profileForm.registrationPeriod}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, registrationPeriod: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Keterangan Pendaftaran
                </label>
                <textarea
                  rows={2}
                  value={profileForm.registrationInfo}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, registrationInfo: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Latar Belakang Organisasi
                </label>
                <textarea
                  rows={3}
                  value={profileForm.background}
                  onChange={(e) => setProfileForm({ ...profileForm, background: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
            </div>
            <div className="pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 rounded-lg bg-[#1E3A8A] text-white text-xs font-semibold hover:bg-[#172E6E] disabled:opacity-60 min-h-[42px]"
              >
                {savingProfile ? 'Menyimpan...' : 'Simpan Pengaturan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: TAMBAH / EDIT ANGGOTA & ALUMNI (DENGAN FIELD KHUSUS ADMIN) */}
      {memberModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl border border-zinc-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-200 mb-5">
              <h2 className="font-serif text-xl font-semibold text-zinc-900">
                {editingMemberId ? 'Edit Data Anggota / Alumni' : 'Tambah Data Anggota / Alumni'}
              </h2>
              <button
                type="button"
                onClick={() => setMemberModalOpen(false)}
                aria-label="Tutup form"
                className="p-2 rounded-lg hover:bg-zinc-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    NIO (Nomor Induk Organisasi) *
                  </label>
                  <input
                    required
                    type="text"
                    value={memberForm.nio}
                    onChange={(e) => setMemberForm({ ...memberForm, nio: e.target.value })}
                    placeholder="Contoh: 2023.01.001"
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Nama Lengkap *
                  </label>
                  <input
                    required
                    type="text"
                    value={memberForm.nama}
                    onChange={(e) => setMemberForm({ ...memberForm, nama: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Tanggal Lahir (Privat Admin)
                  </label>
                  <input
                    type="date"
                    value={memberForm.tanggalLahir}
                    onChange={(e) => setMemberForm({ ...memberForm, tanggalLahir: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Jenis Kelamin (Privat Admin)
                  </label>
                  <select
                    value={memberForm.jenisKelamin}
                    onChange={(e) =>
                      setMemberForm({
                        ...memberForm,
                        jenisKelamin: e.target.value as 'Laki-laki' | 'Perempuan' | '',
                      })
                    }
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Agama (Privat Admin)
                  </label>
                  <input
                    type="text"
                    value={memberForm.agama}
                    onChange={(e) => setMemberForm({ ...memberForm, agama: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    No HP / WhatsApp (Privat Admin)
                  </label>
                  <input
                    type="text"
                    value={memberForm.noHp}
                    onChange={(e) => setMemberForm({ ...memberForm, noHp: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Sosial Media (Privat Admin)
                  </label>
                  <input
                    type="text"
                    value={memberForm.sosialMedia}
                    onChange={(e) => setMemberForm({ ...memberForm, sosialMedia: e.target.value })}
                    placeholder="@instagram"
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Status Pekerjaan / Mahasiswa (Privat Admin)
                  </label>
                  <input
                    type="text"
                    value={memberForm.statusPekerjaan}
                    onChange={(e) =>
                      setMemberForm({ ...memberForm, statusPekerjaan: e.target.value })
                    }
                    placeholder="Contoh: Mahasiswa Teknik / Software Engineer"
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Status Keaktifan (Privat Admin)
                  </label>
                  <select
                    value={memberForm.statusKeaktifan}
                    onChange={(e) =>
                      setMemberForm({
                        ...memberForm,
                        statusKeaktifan: e.target.value as 'Aktif' | 'Alumni',
                      })
                    }
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  >
                    <option value="Alumni">Alumni</option>
                    <option value="Aktif">Aktif</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Kode Angkatan
                  </label>
                  <input
                    type="text"
                    value={memberForm.angkatan}
                    onChange={(e) => setMemberForm({ ...memberForm, angkatan: e.target.value })}
                    placeholder="2023"
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Asal Paroki
                  </label>
                  <input
                    type="text"
                    value={memberForm.asalParoki}
                    onChange={(e) => setMemberForm({ ...memberForm, asalParoki: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Alamat</label>
                  <input
                    type="text"
                    value={memberForm.alamat}
                    onChange={(e) => setMemberForm({ ...memberForm, alamat: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  />
                </div>

                {/* Kepengurusan Assignment */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Divisi Kepengurusan (Kosongkan jika bukan pengurus)
                  </label>
                  <select
                    value={memberForm.divisi}
                    onChange={(e) =>
                      setMemberForm({ ...memberForm, divisi: e.target.value as DivisiKey })
                    }
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  >
                    <option value="">Bukan Pengurus (Alumni / Anggota)</option>
                    {DIVISI_LIST.map((d) => (
                      <option key={d.key} value={d.key}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Jabatan Kepengurusan
                  </label>
                  <input
                    list="jabatan-presets"
                    type="text"
                    value={memberForm.jabatan}
                    onChange={(e) => setMemberForm({ ...memberForm, jabatan: e.target.value })}
                    placeholder="Contoh: Ketua / Koordinator / Anggota 1"
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  />
                  <datalist id="jabatan-presets">
                    {JABATAN_PRESETS.map((j) => (
                      <option key={j} value={j} />
                    ))}
                  </datalist>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Foto Profil Pengurus (Upload atau URL)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={memberForm.fotoUrl}
                      onChange={(e) => setMemberForm({ ...memberForm, fotoUrl: e.target.value })}
                      placeholder="https://... atau unggah foto dari perangkat"
                      className="flex-1 px-3 py-2 border border-zinc-300 rounded-lg"
                    />
                    <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 border border-zinc-300 rounded-lg text-xs font-semibold cursor-pointer hover:bg-zinc-50 whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      Unggah Foto
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleMemberPhotoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => setMemberModalOpen(false)}
                  className="px-4 py-2.5 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingMember}
                  className="px-5 py-2.5 rounded-lg bg-[#1E3A8A] text-white text-xs font-semibold hover:bg-[#172E6E] disabled:opacity-60"
                >
                  {savingMember ? 'Menyimpan...' : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PREVIEW IMPORT EXCEL */}
      {excelPreviewRows && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl border border-zinc-200 max-w-3xl w-full max-h-[85vh] flex flex-col p-6">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-200 mb-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-zinc-900">
                  Pratinjau Import Excel ({excelPreviewRows.length} Baris)
                </h2>
                <p className="text-xs text-zinc-600 mt-0.5">
                  Data dengan NIO yang sudah ada akan diperbarui otomatis; NIO baru akan
                  ditambahkan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExcelPreviewRows(null)}
                className="p-2 rounded-lg hover:bg-zinc-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-auto flex-1 border border-zinc-200 rounded-lg mb-4">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#F9F8F5] border-b border-zinc-200 sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3">NIO</th>
                    <th className="py-2.5 px-3">Nama</th>
                    <th className="py-2.5 px-3">Angkatan</th>
                    <th className="py-2.5 px-3">Paroki</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {excelPreviewRows.slice(0, 50).map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-3 font-mono">{row.nio}</td>
                      <td className="py-2 px-3 font-semibold">{row.nama}</td>
                      <td className="py-2 px-3">{row.angkatan || '-'}</td>
                      <td className="py-2 px-3">{row.asalParoki || '-'}</td>
                      <td className="py-2 px-3">{row.statusKeaktifan}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setExcelPreviewRows(null)}
                className="px-4 py-2.5 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmExcelImport}
                disabled={importingExcel}
                className="px-5 py-2.5 rounded-lg bg-[#1E3A8A] text-white text-xs font-semibold hover:bg-[#172E6E] disabled:opacity-60"
              >
                {importingExcel ? 'Mengimpor...' : 'Simpan & Sinkronkan ke Database'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH / EDIT KEGIATAN */}
      {activityModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl border border-zinc-200 max-w-xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-200 mb-5">
              <h2 className="font-serif text-xl font-semibold text-zinc-900">
                {editingActivityId ? 'Edit Kegiatan' : 'Tambah Kegiatan Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setActivityModalOpen(false)}
                className="p-2 rounded-lg hover:bg-zinc-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveActivity} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Judul Kegiatan *
                </label>
                <input
                  required
                  type="text"
                  value={activityForm.judul}
                  onChange={(e) => setActivityForm({ ...activityForm, judul: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Kategori</label>
                  <select
                    value={activityForm.kategori}
                    onChange={(e) =>
                      setActivityForm({
                        ...activityForm,
                        kategori: e.target.value as ActivityCategory,
                      })
                    }
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  >
                    <option value="Tahunan">Tahunan</option>
                    <option value="Kerohanian">Kerohanian</option>
                    <option value="Sosial">Sosial</option>
                    <option value="Minat & Bakat">Minat & Bakat</option>
                    <option value="Eksternal">Eksternal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Tanggal</label>
                  <input
                    type="date"
                    value={activityForm.tanggal}
                    onChange={(e) => setActivityForm({ ...activityForm, tanggal: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Lokasi</label>
                  <input
                    type="text"
                    value={activityForm.lokasi}
                    onChange={(e) => setActivityForm({ ...activityForm, lokasi: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Divisi Penanggung Jawab
                  </label>
                  <input
                    type="text"
                    value={activityForm.divisiPenanggungJawab}
                    onChange={(e) =>
                      setActivityForm({ ...activityForm, divisiPenanggungJawab: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Ringkasan Singkat
                </label>
                <input
                  type="text"
                  value={activityForm.ringkasan}
                  onChange={(e) => setActivityForm({ ...activityForm, ringkasan: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Deskripsi Lengkap
                </label>
                <textarea
                  rows={3}
                  value={activityForm.deskripsi}
                  onChange={(e) => setActivityForm({ ...activityForm, deskripsi: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Foto Dokumentasi (Upload atau URL)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={activityForm.fotoUrl}
                    onChange={(e) => setActivityForm({ ...activityForm, fotoUrl: e.target.value })}
                    placeholder="https://... atau unggah foto"
                    className="flex-1 px-3 py-2 border border-zinc-300 rounded-lg"
                  />
                  <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 border border-zinc-300 rounded-lg text-xs font-semibold cursor-pointer hover:bg-zinc-50 whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    Unggah Foto
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleActivityPhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-zinc-700">
                <input
                  type="checkbox"
                  checked={activityForm.isTahunan}
                  onChange={(e) =>
                    setActivityForm({ ...activityForm, isTahunan: e.target.checked })
                  }
                />
                Tampilkan sebagai sorotan Kegiatan Tahunan di Beranda
              </label>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
                <button
                  type="button"
                  onClick={() => setActivityModalOpen(false)}
                  className="px-4 py-2.5 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingActivity}
                  className="px-5 py-2.5 rounded-lg bg-[#1E3A8A] text-white text-xs font-semibold hover:bg-[#172E6E] disabled:opacity-60"
                >
                  {savingActivity ? 'Menyimpan...' : 'Simpan Kegiatan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
